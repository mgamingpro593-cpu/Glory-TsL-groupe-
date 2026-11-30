// Utilitaires HTTP communs aux fonctions serverless.
export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export async function readJson(req, maxBytes = 120000) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  let raw = "";
  if (typeof req.body === "string") raw = req.body;
  else if (Buffer.isBuffer(req.body)) raw = req.body.toString("utf8");
  else {
    let size = 0;
    const chunks = [];
    for await (const c of req) {
      size += c.length;
      if (size > maxBytes) throw Object.assign(new Error("payload_too_large"), { status: 413 });
      chunks.push(c);
    }
    raw = Buffer.concat(chunks).toString("utf8");
  }
  if (raw.length > maxBytes) throw Object.assign(new Error("payload_too_large"), { status: 413 });
  try { return raw ? JSON.parse(raw) : {}; }
  catch (e) { throw Object.assign(new Error("invalid_json"), { status: 400 }); }
}

export function bearer(req) {
  const h = req.headers && (req.headers.authorization || req.headers.Authorization) || "";
  const m = /^Bearer\s+(\S+)$/i.exec(h);
  return m ? m[1] : "";
}

export function clientIp(req) {
  const fwd = String((req.headers && req.headers["x-forwarded-for"]) || "").split(",")[0].trim();
  return fwd || (req.socket && req.socket.remoteAddress) || "unknown";
}

// Limiteur en mémoire (par instance serverless : protection de base, pas une garantie globale).
const buckets = new Map();
export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now > b.reset) { b = { count: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.count++;
  if (buckets.size > 5000) for (const [k, v] of buckets) if (now > v.reset) buckets.delete(k);
  return b.count <= max;
}
export function resetRateLimits() { buckets.clear(); }

export function escapeHtml(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function oneLine(v, max = 120) {
  return String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

// Enveloppe commune : gère méthode, erreurs et réponses JSON.
export function route(methods, fn) {
  return async function handler(req, res) {
    try {
      if (!methods.includes(req.method)) {
        res.setHeader("Allow", methods.join(", "));
        return send(res, 405, { error: "method_not_allowed" });
      }
      await fn(req, res);
    } catch (e) {
      const status = e && e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
      if (status === 500) console.error("[api] erreur", e && e.stack || e);
      if (!res.headersSent) send(res, status, { error: (e && e.code) || (status === 500 ? "server_error" : e.message) });
      else try { res.end(); } catch (_) {}
    }
  };
}
