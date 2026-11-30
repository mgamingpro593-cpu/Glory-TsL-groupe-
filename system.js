// État réel des intégrations (administrateur uniquement) + e-mail de test.
import { route, send, readJson, rateLimit } from "./_lib/http.js";
import { firestoreConfigured, projectId } from "./_lib/firebase.js";
import { mailProvider, sendMail } from "./_lib/mail.js";
import { vercelConfigured } from "./_lib/vercel.js";
import { cfg } from "./_lib/config.js";
import { requireAdmin } from "./_lib/admin.js";

export default route(["GET", "POST"], async (req, res) => {
  const admin = await requireAdmin(req);
  const c = cfg();
  if (req.method === "POST") {
    if (!rateLimit("sys:" + admin.uid, 5, 10 * 60 * 1000)) return send(res, 429, { error: "too_many_requests" });
    const body = await readJson(req);
    if (body.action !== "test-mail") return send(res, 400, { error: "unknown_action" });
    if (!mailProvider()) return send(res, 200, { ok: false, message: "Aucun fournisseur d'e-mail configuré." });
    try {
      const r = await sendMail({
        to: c.adminEmail, subject: "[Glory TSL] E-mail de test",
        text: "Ce message confirme que l'envoi d'e-mails fonctionne (" + mailProvider() + ").",
        html: "<p>Ce message confirme que l'envoi d'e-mails fonctionne (<b>" + mailProvider() + "</b>).</p>"
      });
      return send(res, 200, { ok: true, provider: r.provider });
    } catch (e) { return send(res, 200, { ok: false, message: "Échec de l'envoi : " + (e.code || e.message), detail: e.detail || "" }); }
  }
  return send(res, 200, {
    firestore: firestoreConfigured(), projectId: projectId() || null,
    mail: mailProvider(), ai: !!c.anthropicKey, model: c.model,
    domains: vercelConfigured(), baseDomain: c.baseDomain, adminEmail: c.adminEmail, siteUrl: c.siteUrl
  });
});
