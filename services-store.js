// GLORY TSL GROUP - Lecture publique des offres et tarifs modifiés depuis le tableau de bord.
// Utilise l'API REST de Firestore (règle : lecture publique de la collection « services ») :
// fonctionne sur toutes les pages, sans charger le SDK ni se connecter.
import { firebaseConfig } from "./firebase-config.js";

function val(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  return null;
}

// Retourne la liste des offres actives triées, ou null si indisponible (le site utilise alors services-config.js).
export async function fetchServices() {
  const pid = firebaseConfig && firebaseConfig.projectId;
  if (!pid) return null;
  try {
    const r = await fetch("https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(pid) + "/databases/(default)/documents/services?pageSize=100", { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    const list = (j.documents || []).map(d => {
      const f = d.fields || {};
      return {
        id: String(d.name || "").split("/").pop(),
        icon: val(f.icon) || "🌐",
        name: val(f.name) || "",
        description: val(f.description) || "",
        price: val(f.price) || "",
        from: val(f.from) !== false,
        delay: val(f.delay) || "",
        order: val(f.order) || 0,
        active: val(f.active) !== false
      };
    }).filter(s => s.active && s.name);
    list.sort((a, b) => a.order - b.order);
    return list.length ? list : null;
  } catch (e) {
    return null;
  }
}
