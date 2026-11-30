// GET /api/ping : vérifie que les fonctions serveur sont déployées et configurées (aucun secret affiché)
export default function handler(req, res) {
  let firebaseKeyValid = false;
  try { firebaseKeyValid = !!JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "").private_key; } catch (e) { /* invalide */ }
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ok: true,
    cleFirebaseServeur: firebaseKeyValid ? "valide" : (process.env.FIREBASE_SERVICE_ACCOUNT ? "présente mais invalide" : "manquante"),
    cleIA: process.env.ANTHROPIC_API_KEY ? "présente" : "manquante",
    node: process.version
  });
}
