// Gestion des domaines via l'API Vercel (nécessite VERCEL_TOKEN et VERCEL_PROJECT_ID).
import { cfg } from "./config.js";

export function vercelConfigured() { const c = cfg(); return !!(c.vercelToken && c.vercelProject); }

function url(path, extra = {}) {
  const c = cfg();
  const u = new URL("https://api.vercel.com" + path);
  if (c.vercelTeam) u.searchParams.set("teamId", c.vercelTeam);
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
  return u.href;
}
async function api(method, path, body) {
  const c = cfg();
  const r = await fetch(url(path), {
    method,
    headers: { Authorization: "Bearer " + c.vercelToken, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, body: j };
}

// Ajoute le domaine au projet (idempotent). Retourne l'état réel renvoyé par Vercel.
export async function attachDomain(domain, projectId) {
  const c = cfg();
  const pid = projectId || c.vercelProject;
  let res = await api("POST", "/v10/projects/" + encodeURIComponent(pid) + "/domains", { name: domain });
  let already = false;
  if (!res.ok) {
    const code = res.body && res.body.error && res.body.error.code;
    if (res.status === 409 || code === "domain_already_in_use" || code === "domain_already_exists") {
      already = true;
      res = await api("GET", "/v9/projects/" + encodeURIComponent(pid) + "/domains/" + encodeURIComponent(domain));
    }
    if (!res.ok) {
      return { ok: false, error: (res.body && res.body.error && res.body.error.message) || ("Vercel a répondu " + res.status), status: res.status };
    }
  }
  return { ok: true, already, verified: res.body.verified === true, verification: res.body.verification || [], name: res.body.name || domain };
}

export async function domainConfig(domain) {
  const res = await api("GET", "/v6/domains/" + encodeURIComponent(domain) + "/config");
  if (!res.ok) return { ok: false, error: (res.body && res.body.error && res.body.error.message) || ("Vercel a répondu " + res.status) };
  return { ok: true, misconfigured: res.body.misconfigured === true, configuredBy: res.body.configuredBy || null };
}

export async function projectDomain(domain, projectId) {
  const c = cfg();
  const res = await api("GET", "/v9/projects/" + encodeURIComponent(projectId || c.vercelProject) + "/domains/" + encodeURIComponent(domain));
  if (res.status === 404) return { ok: true, attached: false };
  if (!res.ok) return { ok: false, error: (res.body && res.body.error && res.body.error.message) || ("Vercel a répondu " + res.status) };
  return { ok: true, attached: true, verified: res.body.verified === true, verification: res.body.verification || [] };
}
