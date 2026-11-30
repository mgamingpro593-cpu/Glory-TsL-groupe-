// Vérification RÉELLE qu'un site répond en HTTPS (utilisée avant tout statut « Site livré »).
import dns from "node:dns/promises";
import net from "node:net";

export function hostnameProblem(hostname) {
  const h = String(hostname || "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || h.endsWith(".localhost")) return "hôte interdit";
  if (net.isIP(h)) return "les adresses IP ne sont pas acceptées";
  if (!h.includes(".")) return "nom d'hôte incomplet";
  return "";
}

function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const x = ip.toLowerCase();
  return x === "::1" || x === "::" || x.startsWith("fc") || x.startsWith("fd") || x.startsWith("fe80") || x.startsWith("::ffff:127.") || x.startsWith("::ffff:10.") || x.startsWith("::ffff:192.168.");
}

const stripWww = h => h.replace(/^www\./, "");

export async function checkLive(rawUrl, { timeoutMs = 9000, resolver = dns.lookup } = {}) {
  let u;
  try { u = new URL(String(rawUrl)); } catch (e) { return { ok: false, error: "URL invalide" }; }
  if (u.protocol !== "https:") return { ok: false, error: "Le lien doit commencer par https://" };
  const problem = hostnameProblem(u.hostname);
  if (problem) return { ok: false, error: problem };
  try {
    const addrs = await resolver(u.hostname, { all: true });
    if (!addrs.length) return { ok: false, error: "Le nom de domaine ne pointe vers aucune adresse (DNS non propagé ?)" };
    if (addrs.some(a => privateIp(a.address))) return { ok: false, error: "Adresse interne refusée" };
  } catch (e) {
    return { ok: false, error: "Le nom de domaine ne se résout pas (DNS non configuré ou pas encore propagé)" };
  }
  try {
    const r = await fetch(u.href, { redirect: "follow", signal: AbortSignal.timeout(timeoutMs), headers: { "User-Agent": "GloryTSL-DeliveryCheck/1.0" } });
    const finalHost = new URL(r.url || u.href).hostname;
    if (stripWww(finalHost) !== stripWww(u.hostname)) return { ok: false, status: r.status, error: "Le lien redirige vers un autre domaine (" + finalHost + ")" };
    if (r.status < 200 || r.status >= 400) return { ok: false, status: r.status, error: "Le site répond avec le code HTTP " + r.status };
    return { ok: true, status: r.status, finalUrl: r.url || u.href };
  } catch (e) {
    return { ok: false, error: "Le site ne répond pas en HTTPS (" + (e && e.name === "TimeoutError" ? "délai dépassé" : "certificat ou connexion en échec") + ")" };
  }
}
