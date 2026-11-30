// POST /api/generate : génère (ou régénère) la page d'un membre connecté
import { getAdmin, ADMIN_EMAIL, DAILY_LIMIT, MAX_SITES, RESERVED, KINDS, validSlug, buildSystem, sanitizeHtml } from "./_lib.js";

export const config = { maxDuration: 60 };

function fail(res, status, error) { return res.status(status).json({ error }); }

export default async function handler(req, res) {
  if (req.method !== "POST") return fail(res, 405, "Méthode non autorisée.");

  let admin, db, decoded;
  try {
    admin = getAdmin();
    db = admin.firestore();
  } catch (e) {
    return fail(res, 503, "Le service de génération n'est pas encore configuré (clé Firebase du serveur manquante ou invalide).");
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return fail(res, 503, "Le service de génération n'est pas encore configuré (clé API de l'IA manquante).");
  }
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    decoded = await admin.auth().verifyIdToken(token);
  } catch (e) {
    return fail(res, 401, "Connexion requise. Reconnectez-vous puis réessayez.");
  }

  const uid = decoded.uid;
  const isAdmin = (decoded.email || "").toLowerCase() === ADMIN_EMAIL && decoded.email_verified === true;

  const body = req.body || {};
  const slug = String(body.slug || "").trim().toLowerCase();
  const service = String(body.service || "");
  const prompt = String(body.prompt || "").trim();
  const lang = ["fr", "en", "ln", "sw"].includes(body.lang) ? body.lang : "fr";

  if (!KINDS[service]) return fail(res, 400, "Service inconnu.");
  if (prompt.length < 15 || prompt.length > 1200) return fail(res, 400, "Décrivez votre projet en 15 à 1200 caractères.");
  if (!validSlug(slug)) return fail(res, 400, "Adresse invalide : 3 à 30 caractères, lettres minuscules, chiffres et tirets.");
  if (RESERVED.has(slug)) return fail(res, 400, "Ce nom est réservé. Choisissez-en un autre.");

  const ref = db.collection("sites").doc(slug);
  const existing = await ref.get();
  if (existing.exists && existing.data().uid !== uid && !isAdmin) return fail(res, 409, "Cette adresse est déjà prise.");

  if (!existing.exists && !isAdmin) {
    const mine = await db.collection("sites").where("uid", "==", uid).count().get();
    if (mine.data().count >= MAX_SITES) return fail(res, 403, "Limite atteinte : " + MAX_SITES + " pages par compte. Supprimez-en une pour continuer.");
  }

  // Quota journalier (remboursé si la génération échoue)
  const day = new Date().toISOString().slice(0, 10);
  const qref = db.collection("quotas").doc(uid + "_" + day);
  let counted = false;
  if (!isAdmin) {
    try {
      await db.runTransaction(async tx => {
        const q = await tx.get(qref);
        const n = q.exists ? q.data().count : 0;
        if (n >= DAILY_LIMIT) throw new Error("QUOTA");
        tx.set(qref, { uid, day, count: n + 1 });
      });
      counted = true;
    } catch (e) {
      if (e.message === "QUOTA") return fail(res, 429, "Limite de " + DAILY_LIMIT + " générations par jour atteinte. Réessayez demain.");
      return fail(res, 500, "Service momentanément indisponible.");
    }
  }
  const refund = async () => {
    if (counted) { try { await qref.set({ uid, day, count: admin.firestore.FieldValue.increment(-1) }, { merge: true }); } catch (e) {} }
  };

  let text = "";
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY || "",
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: 8000,
        system: buildSystem(service, lang),
        messages: [{ role: "user", content: "Demande de l'utilisateur :\n\n" + prompt }]
      })
    });
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || "api");
    if (j.stop_reason === "max_tokens") { await refund(); return fail(res, 422, "La page est trop longue. Simplifiez votre demande."); }
    text = (j.content || []).map(c => c.text || "").join("");
  } catch (e) {
    await refund();
    return fail(res, 502, "La génération a échoué. Réessayez dans un instant.");
  }

  if (/^\s*REFUS\s*:/i.test(text)) {
    await refund();
    return fail(res, 422, "Demande refusée : " + text.replace(/^\s*REFUS\s*:\s*/i, "").slice(0, 200));
  }

  const html = sanitizeHtml(text, slug);
  if (!html || html.length > 400000) {
    await refund();
    return fail(res, 502, "Le résultat est invalide. Réessayez.");
  }

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, slug])[1].replace(/\s+/g, " ").trim().slice(0, 100);
  const now = admin.firestore.FieldValue.serverTimestamp();
  await ref.set({
    uid, email: decoded.email || "", slug, service, lang, title,
    prompt, html, status: "publié",
    createdAt: existing.exists ? existing.data().createdAt : now,
    updatedAt: now
  });

  return res.status(200).json({ slug, title, html });
}
