// Accès serveur à Firebase sans dépendance :
//  - vérification des jetons d'identité (signature RS256 contrôlée avec les certificats Google) ;
//  - lecture/écriture Firestore via l'API REST avec un compte de service (variable FIREBASE_SERVICE_ACCOUNT).
import crypto from "node:crypto";

const CERT_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function fromB64url(s) {
  return Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

let saCache = null;
export function serviceAccount() {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT || "").trim();
  if (!raw) return null;
  if (saCache && saCache.raw === raw) return saCache.value;
  let text = raw;
  if (!raw.startsWith("{")) { try { text = Buffer.from(raw, "base64").toString("utf8"); } catch (e) { return null; } }
  try {
    const v = JSON.parse(text);
    if (!v.client_email || !v.private_key || !v.project_id) return null;
    v.private_key = String(v.private_key).replace(/\\n/g, "\n");
    saCache = { raw, value: v };
    return v;
  } catch (e) { return null; }
}

export function projectId() {
  const sa = serviceAccount();
  return (process.env.FIREBASE_PROJECT_ID || (sa && sa.project_id) || "").trim();
}

export function firestoreConfigured() { return !!serviceAccount(); }

// ------------------------------------------------------------ jeton d'identité utilisateur
let certCache = { certs: null, exp: 0 };
async function googleCerts() {
  const now = Date.now();
  if (certCache.certs && now < certCache.exp) return certCache.certs;
  const r = await fetch(CERT_URL);
  if (!r.ok) throw Object.assign(new Error("certs_unavailable"), { status: 503, code: "certs_unavailable" });
  const certs = await r.json();
  const m = /max-age=(\d+)/.exec(r.headers.get("cache-control") || "");
  certCache = { certs, exp: now + (m ? Number(m[1]) : 3600) * 1000 };
  return certs;
}
export function resetCertCache() { certCache = { certs: null, exp: 0 }; }

export async function verifyIdToken(token) {
  const bad = () => Object.assign(new Error("unauthorized"), { status: 401, code: "unauthorized" });
  const pid = projectId();
  if (!pid) throw Object.assign(new Error("not_configured"), { status: 503, code: "not_configured" });
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw bad();
  let header, payload;
  try {
    header = JSON.parse(fromB64url(parts[0]).toString("utf8"));
    payload = JSON.parse(fromB64url(parts[1]).toString("utf8"));
  } catch (e) { throw bad(); }
  if (header.alg !== "RS256" || !header.kid) throw bad();

  const certs = await googleCerts();
  const cert = certs[header.kid];
  if (!cert) throw bad();
  const ok = crypto.createVerify("RSA-SHA256").update(parts[0] + "." + parts[1]).verify(cert, fromB64url(parts[2]));
  if (!ok) throw bad();

  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== pid || payload.iss !== "https://securetoken.google.com/" + pid) throw bad();
  if (!payload.sub || typeof payload.sub !== "string") throw bad();
  if (typeof payload.exp !== "number" || payload.exp <= now) throw bad();
  if (typeof payload.iat === "number" && payload.iat > now + 300) throw bad();
  return {
    uid: payload.sub,
    email: (payload.email || "").toLowerCase(),
    emailVerified: payload.email_verified === true
  };
}

// ------------------------------------------------------------ jeton du compte de service
let tokenCache = { token: "", exp: 0 };
async function accessToken() {
  const sa = serviceAccount();
  if (!sa) throw Object.assign(new Error("not_configured"), { status: 503, code: "not_configured" });
  const now = Math.floor(Date.now() / 1000);
  if (tokenCache.token && tokenCache.exp - 60 > now) return tokenCache.token;
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    iat: now, exp: now + 3600
  }));
  const sig = crypto.createSign("RSA-SHA256").update(head + "." + claim).sign(sa.private_key);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + claim + "." + b64url(sig) })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw Object.assign(new Error("service_account_rejected"), { status: 503, code: "service_account_rejected" });
  tokenCache = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return tokenCache.token;
}
export function resetTokenCache() { tokenCache = { token: "", exp: 0 }; }

// ------------------------------------------------------------ Firestore REST
export function encode(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  const fields = {};
  for (const [k, x] of Object.entries(v)) if (x !== undefined) fields[k] = encode(x);
  return { mapValue: { fields } };
}

export function decode(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return new Date(v.timestampValue);
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decode);
  if ("mapValue" in v) return decodeFields(v.mapValue.fields || {});
  return null;
}
export function decodeFields(fields) {
  const o = {};
  for (const [k, x] of Object.entries(fields || {})) o[k] = decode(x);
  return o;
}
function decodeDoc(d) {
  const o = decodeFields(d.fields);
  o.__id = String(d.name || "").split("/").pop();
  return o;
}

function base() { return "https://firestore.googleapis.com/v1/projects/" + projectId() + "/databases/(default)/documents"; }

async function call(method, url, body) {
  const token = await accessToken();
  const r = await fetch(url, {
    method,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await r.text();
  let j = {};
  try { j = text ? JSON.parse(text) : {}; } catch (e) { /* ignoré */ }
  if (!r.ok) {
    const err = new Error("firestore_" + r.status);
    err.status = r.status === 409 ? 409 : 502;
    err.firestoreStatus = r.status;
    err.code = r.status === 409 ? "already_exists" : "firestore_error";
    err.detail = j && j.error && j.error.message;
    throw err;
  }
  return j;
}

export async function getDoc(path) {
  const token = await accessToken();
  const r = await fetch(base() + "/" + path, { headers: { Authorization: "Bearer " + token } });
  if (r.status === 404) return null;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error("firestore_" + r.status), { status: 502, code: "firestore_error" });
  return decodeDoc(j);
}

// Création avec identifiant imposé (échoue en 409 si le document existe) ou automatique (id = null).
export async function createDoc(collectionPath, id, data) {
  const url = base() + "/" + collectionPath + (id ? "?documentId=" + encodeURIComponent(id) : "");
  const j = await call("POST", url, { fields: encode(data).mapValue.fields });
  return decodeDoc(j);
}

// Met à jour uniquement les champs fournis (les autres sont conservés).
export async function patchDoc(path, data) {
  const keys = Object.keys(data).filter(k => data[k] !== undefined);
  const mask = keys.map(k => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  const j = await call("PATCH", base() + "/" + path + "?" + mask, { fields: encode(Object.fromEntries(keys.map(k => [k, data[k]]))).mapValue.fields });
  return decodeDoc(j);
}

export async function listDocs(collectionPath, pageSize = 100) {
  const j = await call("GET", base() + "/" + collectionPath + "?pageSize=" + pageSize);
  return (j.documents || []).map(decodeDoc);
}

// Documents dont le champ `field` vaut `value` (égalité simple : aucun index composite requis).
export async function queryEq(collectionId, field, value, limit = 100) {
  const j = await call("POST", base() + ":runQuery", {
    structuredQuery: {
      from: [{ collectionId }],
      where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: encode(value) } },
      limit
    }
  });
  return (Array.isArray(j) ? j : []).filter(x => x.document).map(x => decodeDoc(x.document));
}

export async function deleteDoc(path) {
  const token = await accessToken();
  const r = await fetch(base() + "/" + path, { method: "DELETE", headers: { Authorization: "Bearer " + token } });
  if (!r.ok && r.status !== 404) throw Object.assign(new Error("firestore_" + r.status), { status: 502, code: "firestore_error" });
}

export async function requireUser(req, bearerFn) {
  const tok = bearerFn(req);
  if (!tok) throw Object.assign(new Error("unauthorized"), { status: 401, code: "unauthorized" });
  return verifyIdToken(tok);
}
