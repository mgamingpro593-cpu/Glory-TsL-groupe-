// Sous-domaines et domaines : vérification de disponibilité (public), rattachement et contrôle de déploiement (admin).
import { route, send, readJson, rateLimit, clientIp } from "./_lib/http.js";
import { firestoreConfigured, getDoc, patchDoc } from "./_lib/firebase.js";
import { cfg } from "./_lib/config.js";
import { vercelConfigured, attachDomain, domainConfig, projectDomain } from "./_lib/vercel.js";
import { checkLive } from "./_lib/live.js";
import { addEvent } from "./_lib/orders.js";
import { requireAdmin } from "./_lib/admin.js";
import { subdomainError, domainError, ORDER_ID_RE } from "../site-config.js";

const DNS_HINT = "Chez votre registrar, créez l'enregistrement DNS demandé par Vercel (en général un CNAME vers cname.vercel-dns.com pour un sous-domaine, ou un enregistrement A pour un domaine nu). Confirmez les valeurs exactes dans le tableau de bord Vercel du projet.";

export default route(["POST"], async (req, res) => {
  const body = await readJson(req);
  const action = String(body.action || "");
  const c = cfg();

  // ------------------------------------------------------------ disponibilité (public)
  if (action === "check") {
    if (!rateLimit("dc:" + clientIp(req), 40, 10 * 60 * 1000)) return send(res, 429, { error: "too_many_requests" });
    const name = String(body.name || "").trim().toLowerCase();
    const problem = subdomainError(name);
    if (problem) return send(res, 200, { available: false, reason: "invalid", message: problem });
    if (!firestoreConfigured()) return send(res, 503, { error: "not_configured" });
    const taken = await getDoc("subdomains/" + name);
    const domain = name + "." + c.baseDomain;
    if (taken) return send(res, 200, { available: false, reason: "taken", message: "Ce nom est déjà utilisé. Essayez une variante.", domain });
    return send(res, 200, { available: true, domain, message: "Disponible pour l'instant. Il sera réservé à la validation de votre commande." });
  }

  // ------------------------------------------------------------ actions administrateur
  if (action !== "attach" && action !== "status") return send(res, 400, { error: "unknown_action" });
  if (!firestoreConfigured()) return send(res, 503, { error: "not_configured" });
  const admin = await requireAdmin(req);
  if (!rateLimit("da:" + admin.uid, 60, 60 * 1000)) return send(res, 429, { error: "too_many_requests" });

  const orderId = String(body.orderId || "");
  if (!ORDER_ID_RE.test(orderId)) return send(res, 400, { error: "invalid_order_id" });
  const order = await getDoc("siteOrders/" + orderId);
  if (!order) return send(res, 404, { error: "order_not_found" });

  const kind = body.kind === "custom" ? "custom" : "subdomain";
  let domain = "";
  if (kind === "custom") {
    domain = String(order.customDomain || "").trim().toLowerCase();
    if (!domain || domainError(domain)) return send(res, 409, { error: "no_custom_domain", detail: "Aucun domaine personnel valide n'est enregistré sur cette commande." });
  } else {
    if (!order.subdomain) return send(res, 409, { error: "no_subdomain" });
    if (order.subdomainStatus !== "reserved") return send(res, 409, { error: "subdomain_not_reserved", detail: "Le sous-domaine n'est pas réservé pour cette commande (statut : " + (order.subdomainStatus || "inconnu") + ")." });
    domain = order.subdomain + "." + c.baseDomain;
  }

  if (!vercelConfigured()) {
    return send(res, 200, {
      ok: false, configured: false, domain,
      message: "Le déploiement automatique n'est pas configuré (variables VERCEL_TOKEN et VERCEL_PROJECT_ID absentes). Aucun domaine n'a été créé et rien n'est publié."
    });
  }

  const projectId = String(body.projectId || "").trim().slice(0, 100) || undefined;
  const now = new Date();
  let vercel;

  if (action === "attach") {
    const att = await attachDomain(domain, projectId);
    if (!att.ok) return send(res, 200, { ok: false, configured: true, domain, message: "Vercel a refusé : " + att.error });
    const conf = await domainConfig(domain);
    vercel = { verified: att.verified, verification: att.verification, misconfigured: conf.ok ? conf.misconfigured : null, already: att.already };
    await addEvent(orderId, { kind: "domain", status: order.status, note: "Domaine rattaché au déploiement : " + domain, by: admin.email });
  } else {
    const pd = await projectDomain(domain, projectId);
    if (!pd.ok) return send(res, 200, { ok: false, configured: true, domain, message: "Vercel : " + pd.error });
    if (!pd.attached) return send(res, 200, { ok: false, configured: true, domain, attached: false, message: "Ce domaine n'est pas encore rattaché au projet. Utilisez « Rattacher »." });
    const conf = await domainConfig(domain);
    vercel = { verified: pd.verified, verification: pd.verification, misconfigured: conf.ok ? conf.misconfigured : null };
  }

  const live = await checkLive("https://" + domain);
  const site = {
    domain, kind, projectId: projectId || c.vercelProject,
    verified: vercel.verified, misconfigured: vercel.misconfigured,
    httpsOk: live.ok, httpStatus: live.status || null, lastError: live.ok ? "" : (live.error || ""),
    attachedAt: (order.site && order.site.attachedAt) || now, lastCheckAt: now
  };
  await patchDoc("siteOrders/" + orderId, { site });

  return send(res, 200, {
    ok: true, configured: true, domain,
    verified: vercel.verified, misconfigured: vercel.misconfigured, verification: vercel.verification,
    httpsOk: live.ok, httpStatus: live.status || null, liveError: live.ok ? "" : live.error,
    dnsHint: vercel.misconfigured || !live.ok ? DNS_HINT : ""
  });
});
