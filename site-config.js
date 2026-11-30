// GLORY TSL GROUP - Configuration partagée du système de commande de sites web.
// Ce fichier est importé par le navigateur (wizard.js, tracking.js, admin.js) ET par le
// backend (dossier api/). Il ne doit contenir aucun secret et aucune dépendance au DOM.

export const ORDER_STATUSES = [
  "Nouvelle demande",
  "En attente de validation",
  "Devis envoyé",
  "Paiement confirmé",
  "En développement",
  "En test",
  "Site livré"
];

export const DELAY_MESSAGE =
  "Votre site web sera livré sous 48 heures après validation de votre commande et confirmation de tous les éléments nécessaires. " +
  "Certains projets complexes peuvent nécessiter un délai supplémentaire communiqué au client.";

export const DEFAULT_BASE_DOMAIN = "glory-tsl-groupe.com";

export const CURRENCIES = ["USD", "CDF", "EUR"];
export const PAY_METHODS = ["M-Pesa", "Orange Money", "Airtel Money", "Virement bancaire", "Espèces", "Autre"];

export const PROFILES = ["Particulier", "Entrepreneur", "Entreprise", "Association", "Travailleur indépendant", "Autre"];

export const GOALS = [
  "Présenter une entreprise",
  "Vendre des produits",
  "Proposer des services",
  "Créer un portfolio",
  "Créer un blog",
  "Créer une plateforme",
  "Autre"
];

export const THEMES = ["Clair", "Sombre", "Clair et sombre (bascule)"];
export const STYLES = ["Moderne", "Professionnel", "Minimaliste", "Luxueux"];

export const FEATURES = [
  "Boutique en ligne",
  "Paiement en ligne",
  "Formulaire de contact",
  "Espace client",
  "Inscription et connexion",
  "Tableau de bord",
  "Catalogue de produits",
  "Blog",
  "Réservation"
];

export const CUSTOM_LEVELS = [
  "Standard (modèle adapté à votre identité)",
  "Avancé (design personnalisé)",
  "Sur mesure (conception complète)"
];

export const STEP_TITLES = [
  "Informations personnelles",
  "Profil",
  "Objectif du site",
  "Personnalisation",
  "Fonctionnalités",
  "Budget et délai",
  "Récapitulatif"
];

// Sous-domaines interdits (réservés à l'infrastructure ou prêtant à confusion).
export const RESERVED_SUBDOMAINS = [
  "www", "admin", "administrator", "api", "app", "mail", "email", "smtp", "imap", "ftp", "ns1", "ns2",
  "dashboard", "assistant", "glory", "gloryassistant", "tsl", "support", "help", "billing", "payment",
  "paiement", "pay", "secure", "login", "auth", "static", "assets", "cdn", "dev", "test", "staging",
  "demo", "root", "mpesa", "orange", "airtel", "bank", "banque", "client", "clients", "blog", "shop"
];

// Champs de la commande : sert au récapitulatif, au suivi, à l'administration et aux e-mails.
export const ORDER_FIELDS = [
  { section: "Informations personnelles", key: "contactName", label: "Nom complet" },
  { section: "Informations personnelles", key: "contactEmail", label: "E-mail de contact" },
  { section: "Informations personnelles", key: "whatsapp", label: "WhatsApp" },
  { section: "Informations personnelles", key: "country", label: "Pays" },
  { section: "Informations personnelles", key: "city", label: "Ville" },
  { section: "Profil", key: "profile", label: "Profil" },
  { section: "Profil", key: "profileOther", label: "Précision du profil" },
  { section: "Objectif du site", key: "goal", label: "Objectif" },
  { section: "Objectif du site", key: "goalOther", label: "Précision de l'objectif" },
  { section: "Objectif du site", key: "projectDescription", label: "Description du projet" },
  { section: "Personnalisation", key: "siteName", label: "Nom du futur site" },
  { section: "Personnalisation", key: "subdomain", label: "Sous-domaine souhaité" },
  { section: "Personnalisation", key: "customDomain", label: "Domaine personnel" },
  { section: "Personnalisation", key: "colorPrimary", label: "Couleur principale" },
  { section: "Personnalisation", key: "colorSecondary", label: "Couleur secondaire" },
  { section: "Personnalisation", key: "theme", label: "Thème" },
  { section: "Personnalisation", key: "style", label: "Style de design" },
  { section: "Personnalisation", key: "logoLink", label: "Lien vers le logo" },
  { section: "Personnalisation", key: "imagesLink", label: "Lien vers les images" },
  { section: "Personnalisation", key: "references", label: "Sites de référence" },
  { section: "Fonctionnalités", key: "features", label: "Fonctionnalités" },
  { section: "Fonctionnalités", key: "featuresOther", label: "Autres fonctionnalités" },
  { section: "Budget et délai", key: "budget", label: "Budget disponible" },
  { section: "Budget et délai", key: "customization", label: "Niveau de personnalisation" },
  { section: "Budget et délai", key: "deadline", label: "Date de livraison souhaitée" }
];

export const LIMITS = {
  name: 80, email: 120, phone: 20, place: 60, text: 1500, short: 80, refs: 600,
  link: 300, budget: 60, logoData: 90000
};

// ---------------------------------------------------------------- utilitaires purs
export const PHONE_RE = /^\+?[0-9 ()-]{6,20}$/;
export const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
export const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
export const ORDER_ID_RE = /^GTS-[0-9]{6}-[A-Z0-9]{6}$/;

export function slugify(text) {
  return String(text || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");
}

// Retourne "" si valide, sinon le message d'erreur.
export function subdomainError(name) {
  const s = String(name || "");
  if (s.length < 3 || s.length > 30) return "Le sous-domaine doit contenir entre 3 et 30 caractères.";
  if (!/^[a-z0-9-]+$/.test(s)) return "Utilisez uniquement des lettres minuscules, des chiffres et des tirets.";
  if (s.startsWith("-") || s.endsWith("-")) return "Le sous-domaine ne peut pas commencer ou finir par un tiret.";
  if (s.includes("--")) return "Deux tirets consécutifs ne sont pas autorisés.";
  if (RESERVED_SUBDOMAINS.includes(s)) return "Ce nom est réservé. Choisissez-en un autre.";
  return "";
}

export function domainError(domain) {
  const d = String(domain || "").trim().toLowerCase();
  if (!d) return "";
  if (d.length > 120 || !/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,24}$/.test(d)) return "Nom de domaine invalide (exemple : monsite.com).";
  return "";
}

const ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Identifiant unique : GTS-AAMMJJ-XXXXXX (6 caractères aléatoires, 32^6 ≈ 1 milliard de combinaisons par jour).
export function newOrderId(now = new Date(), getRandom) {
  const rnd = getRandom || (n => {
    const a = new Uint8Array(n);
    (globalThis.crypto || {}).getRandomValues(a);
    return a;
  });
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const bytes = rnd(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  return "GTS-" + yy + mm + dd + "-" + suffix;
}

export function todayIso(now = new Date()) {
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
}

// Validation d'une étape (0..5). Retourne un objet { champ: message }.
export function validateStep(step, d, now = new Date()) {
  const e = {};
  const t = k => String(d[k] == null ? "" : d[k]).trim();

  if (step === 0) {
    if (t("contactName").length < 2 || t("contactName").length > LIMITS.name) e.contactName = "Indiquez votre nom complet (2 à 80 caractères).";
    if (!EMAIL_RE.test(t("contactEmail")) || t("contactEmail").length > LIMITS.email) e.contactEmail = "Adresse e-mail invalide.";
    if (!PHONE_RE.test(t("whatsapp"))) e.whatsapp = "Numéro WhatsApp invalide (chiffres, espaces et + uniquement, ex. +243 …).";
    if (t("country").length < 2 || t("country").length > LIMITS.place) e.country = "Indiquez votre pays.";
    if (t("city").length < 2 || t("city").length > LIMITS.place) e.city = "Indiquez votre ville.";
  }
  if (step === 1) {
    if (!PROFILES.includes(d.profile)) e.profile = "Choisissez votre profil.";
    if (d.profile === "Autre" && (t("profileOther").length < 2 || t("profileOther").length > LIMITS.short)) e.profileOther = "Précisez votre profil.";
  }
  if (step === 2) {
    if (!GOALS.includes(d.goal)) e.goal = "Choisissez l'objectif du site.";
    if (d.goal === "Autre" && (t("goalOther").length < 2 || t("goalOther").length > LIMITS.short)) e.goalOther = "Précisez l'objectif.";
    if (t("projectDescription").length < 20 || t("projectDescription").length > LIMITS.text) e.projectDescription = "Expliquez votre projet en 20 à 1500 caractères.";
  }
  if (step === 3) {
    if (t("siteName").length < 2 || t("siteName").length > LIMITS.short) e.siteName = "Indiquez le nom du futur site.";
    const sub = t("subdomain");
    if (sub) { const m = subdomainError(sub); if (m) e.subdomain = m; }
    else e.subdomain = "Choisissez un sous-domaine (il est proposé à partir du nom du site).";
    const dom = t("customDomain");
    if (dom && domainError(dom)) e.customDomain = domainError(dom);
    if (!COLOR_RE.test(t("colorPrimary"))) e.colorPrimary = "Couleur invalide.";
    if (!COLOR_RE.test(t("colorSecondary"))) e.colorSecondary = "Couleur invalide.";
    if (!THEMES.includes(d.theme)) e.theme = "Choisissez un thème.";
    if (!STYLES.includes(d.style)) e.style = "Choisissez un style.";
    ["logoLink", "imagesLink"].forEach(k => {
      const v = t(k);
      if (v && (v.length > LIMITS.link || !/^https?:\/\/\S+$/i.test(v))) e[k] = "Lien invalide (il doit commencer par http:// ou https://).";
    });
    if (t("references").length > LIMITS.refs) e.references = "600 caractères maximum.";
  }
  if (step === 4) {
    if (!Array.isArray(d.features)) e.features = "Sélection invalide.";
    else if (d.features.some(f => !FEATURES.includes(f))) e.features = "Fonctionnalité inconnue.";
    if (t("featuresOther").length > 500) e.featuresOther = "500 caractères maximum.";
  }
  if (step === 5) {
    if (t("budget").length < 1 || t("budget").length > LIMITS.budget) e.budget = "Indiquez votre budget (ou « à discuter »).";
    if (!CUSTOM_LEVELS.includes(d.customization)) e.customization = "Choisissez un niveau de personnalisation.";
    const dl = t("deadline");
    if (dl) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dl) || isNaN(Date.parse(dl))) e.deadline = "Date invalide.";
      else if (dl < todayIso(now)) e.deadline = "La date de livraison ne peut pas être dans le passé.";
    }
  }
  return e;
}

export function validateAll(d, now = new Date()) {
  for (let s = 0; s <= 5; s++) {
    const errs = validateStep(s, d, now);
    if (Object.keys(errs).length) return { step: s, errors: errs };
  }
  return null;
}

export function formatValue(key, value) {
  if (Array.isArray(value)) return value.join(", ");
  if (value == null) return "";
  return String(value);
}

export function emptyDraft() {
  return {
    contactName: "", contactEmail: "", whatsapp: "", country: "", city: "",
    profile: "", profileOther: "",
    goal: "", goalOther: "", projectDescription: "",
    siteName: "", subdomain: "", customDomain: "",
    colorPrimary: "#7052e8", colorSecondary: "#987bff", theme: "Clair", style: "Moderne",
    logoLink: "", imagesLink: "", references: "",
    features: [], featuresOther: "",
    budget: "", customization: CUSTOM_LEVELS[0], deadline: ""
  };
}
