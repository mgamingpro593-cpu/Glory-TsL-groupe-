// POST /api/notify : envoie une notification push aux appareils des membres (administrateur uniquement)
import { getAdmin, ADMIN_EMAIL } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée." });

  let admin, db;
  try {
    admin = getAdmin();
    db = admin.firestore();
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const decoded = await admin.auth().verifyIdToken(token);
    const isAdmin = (decoded.email || "").toLowerCase() === ADMIN_EMAIL && decoded.email_verified === true;
    if (!isAdmin) return res.status(403).json({ error: "Réservé à l'administrateur." });
  } catch (e) {
    return res.status(401).json({ error: "Connexion administrateur requise." });
  }

  const body = req.body || {};
  const to = String(body.to || "all");
  const title = String(body.title || "").trim().slice(0, 100);
  const text = String(body.text || "").trim().slice(0, 200);
  if (!title || !text) return res.status(400).json({ error: "Titre et message requis." });

  try {
    const col = db.collection("fcmTokens");
    const snap = to === "all" ? await col.get() : await col.where("uid", "==", to).get();
    const tokens = snap.docs.map(d => d.id);
    if (!tokens.length) return res.status(200).json({ sent: 0, failed: 0, note: "Aucun appareil n'a activé les notifications." });

    let sent = 0, failed = 0;
    for (let i = 0; i < tokens.length; i += 500) {
      const chunk = tokens.slice(i, i + 500);
      const r = await admin.messaging().sendEachForMulticast({
        tokens: chunk,
        data: { title, body: text, url: "/" },
        webpush: { headers: { Urgency: "high", TTL: "86400" } }
      });
      sent += r.successCount;
      failed += r.failureCount;
      // Supprime les appareils qui ne sont plus valides
      await Promise.all(r.responses.map((x, k) => {
        const code = x.error && x.error.code;
        return code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token"
          ? col.doc(chunk[k]).delete().catch(() => {}) : null;
      }));
    }
    return res.status(200).json({ sent, failed });
  } catch (e) {
    return res.status(502).json({ error: "Envoi impossible pour le moment." });
  }
}
