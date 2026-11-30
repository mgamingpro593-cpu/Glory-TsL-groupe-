import { bearer } from "./http.js";
import { requireUser } from "./firebase.js";
import { cfg } from "./config.js";

// Administrateur = adresse ADMIN_EMAIL, vérifiée par Google/Firebase (même règle que firestore.rules).
export async function requireAdmin(req) {
  const u = await requireUser(req, bearer);
  if (!u.emailVerified || u.email !== cfg().adminEmail) throw Object.assign(new Error("forbidden"), { status: 403, code: "forbidden" });
  return u;
}
