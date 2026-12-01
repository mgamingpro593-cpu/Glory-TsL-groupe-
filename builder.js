// GLORY TSL GROUP - Page « Créer mon site » : formulaire, création immédiate de la page (sans serveur), liste « Mes sites »
import { getFirebase, setStatus, toast, closeModals } from "./auth.js";
import { SERVICES } from "./services-config.js";

const $ = id => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const SITE_DOMAIN = "glorytsl.app"; // adresse finale voulue : nom.glorytsl.app (après achat et branchement du domaine)
const MAX_SITES = 5;
const THEMES = { violet: "#7052e8", bleu: "#2563eb", vert: "#16a34a", orange: "#ea580c", rose: "#db2777", noir: "#111827" };

const siteUrl = slug => location.origin + "/site.html?s=" + slug;
const siteDomain = slug => slug + "." + SITE_DOMAIN;

// Type de page, intitulés et exemple pour chaque service
const KINDS = {
  "sites-web": {
    kind: "glory", title: "Nom de votre activité (ex. Boost Gamers)", tagline: "Slogan court (affiché dans l'accueil)", about: "Présentez votre activité (texte principal de la page)",
    items: "Vos services ou produits : une ligne chacun, « Titre — description »",
    steps: "Votre méthode en étapes : une ligne chacune, « Titre — description »",
    faq: "Questions fréquentes : une par ligne, « Question ? Réponse »",
    lines: "Vos valeurs ou points forts (3 conseillés) : une ligne chacun",
    examples: [
      { title: "Boost Gamers", tagline: "Progressez dans vos jeux préférés", about: "Boost Gamers accompagne les joueurs de Kinshasa qui veulent progresser : coaching personnalisé, entraînement en équipe et conseils pour améliorer son niveau.", items: "Coaching personnalisé — séances individuelles avec un joueur expérimenté\nEntraînement en équipe — sessions de groupe pour apprendre la stratégie\nAnalyse de parties — conseils après chaque match", steps: "Vous nous contactez — vous nous dites votre jeu et votre objectif\nNous planifions — choix du créneau et du format\nSéance — coaching en direct\nSuivi — conseils pour continuer à progresser", faq: "Quels jeux couvrez-vous ? Les jeux populaires, dites-nous le vôtre.\nComment réserver ? Par WhatsApp.", lines: "Pédagogie\nRespect des règles des jeux\nHoraires flexibles", slug: "boostgamers" },
      { title: "Salon Kin Beauté", tagline: "Coiffure et soins à Kinshasa", about: "Salon de coiffure pour femmes et hommes. Accueil chaleureux, produits de qualité et rendez-vous possible par WhatsApp.", items: "Coiffure femme — tresses, brushing, coloration\nCoiffure homme — coupe et soins\nSoins du visage — nettoyage et hydratation", steps: "Rendez-vous — par WhatsApp\nAccueil — conseil sur votre coiffure\nRéalisation — soin et coiffure\nSuivi — conseils d'entretien", lines: "Accueil chaleureux\nProduits de qualité\nRendez-vous facile", slug: "kinsalon" }
    ]
  },
  "creation-graphique": {
    kind: "affiche", title: "Titre de l'affiche", tagline: "Sous-titre", about: "Court texte (facultatif)",
    items: null, faq: null,
    lines: "Informations pratiques (date, lieu, prix…) : une ligne chacune",
    example: { title: "Grande ouverture", tagline: "Boutique Mama Style", about: "Venez découvrir notre nouvelle collection.", lines: "Samedi 12 décembre\nAvenue de la Paix, Kinshasa\nEntrée libre", slug: "ouverture-mama" }
  },
  "marketing-digital": {
    kind: "campagne", title: "Nom de l'offre ou de la marque", tagline: "Accroche", about: "Décrivez votre offre et votre public",
    items: "Avantages de votre offre : une ligne chacun, « Titre — description »",
    lines: "Idées de publications ou hashtags : une ligne chacune",
    example: { title: "Cosmétiques Naturels", tagline: "Prenez soin de votre peau au naturel", about: "Boutique de soins pour la peau fabriqués à partir d'ingrédients naturels. Livraison à Kinshasa.", items: "Ingrédients naturels — formules simples\nLivraison — à Kinshasa et environs", lines: "Conseil peau de la semaine\nAvant / après client (avec accord)", slug: "cosmetiques-nat" }
  },
  "services-informatiques": {
    kind: "glory", title: "Nom de votre service", tagline: "Slogan court", about: "Présentez votre service d'assistance informatique",
    items: "Vos services : une ligne chacun, « Titre — description »",
    steps: "Étapes d'intervention : une ligne chacune, « Titre — description »",
    faq: "Questions fréquentes : une par ligne, « Question ? Réponse »",
    lines: "Points forts ou zones d'intervention (3 conseillés) : une ligne chacun",
    example: { title: "Dépannage Info Kin", tagline: "Ordinateurs, Wi-Fi et smartphones", about: "Assistance technique à domicile et à distance pour particuliers et petites entreprises.", items: "Dépannage PC — lenteurs, virus, installation\nRéseau Wi-Fi — configuration et sécurisation", faq: "Intervenez-vous à domicile ? Oui, sur rendez-vous.\nLes tarifs sont-ils fixes ? Un devis est donné avant toute intervention.", lines: "Kinshasa\nSur rendez-vous", slug: "depannage-kin" }
  },
  "documents-pro": {
    kind: "cv", title: "Nom complet", tagline: "Poste visé", about: "Profil : quelques lignes sur vous",
    items: "Expériences : une ligne chacune, « Poste — entreprise, dates, missions »",
    faq: "Formations : une ligne chacune, « Diplôme — établissement, année »",
    lines: "Compétences : une ligne chacune",
    example: { title: "Prénom Nom", tagline: "Assistant administratif", about: "Assistant administratif rigoureux, à l'aise en gestion du courrier et en organisation d'agenda.", items: "Secrétaire — [Entreprise], [dates], accueil et classement", faq: "Licence en gestion — [Établissement], [année]", lines: "Word et Excel\nFrançais et anglais\nSens de l'organisation", slug: "prenom-nom" }
  },
  "conseils-numeriques": {
    kind: "guide", title: "Titre du guide", tagline: "Introduction", about: "Contexte ou objectif (facultatif)",
    items: "Étapes ou conseils : une ligne chacun, « Titre — explication »",
    lines: "Liste de contrôle : une ligne chacune",
    example: { title: "Lancer la présence en ligne de mon atelier", tagline: "Un plan simple, étape par étape", about: "Ce guide m'aide à rendre mon atelier de couture plus visible sur internet.", items: "Créer une page de présentation — nom, services, contact\nPublier régulièrement — photos de réalisations", lines: "Numéro WhatsApp affiché\nPhotos de qualité\nHoraires indiqués", slug: "guide-atelier" }
  }
};

const form = $("builderForm");
const gate = $("builderGate");
const serviceSel = $("bService");
const hint = $("bServiceHint");
const promptEl = $("bPrompt");
const count = $("bCount");
const slugEl = $("bSlug");
const slugHint = $("bSlugHint");
const langSel = $("bLang");
const status = $("bStatus");
const genBtn = $("bGenerate");
const result = $("bResult");
const preview = $("bPreview");
const sitesList = $("bSites");
const themeBox = $("bTheme");

let user = null;
let sites = [];
let theme = "violet";

// ---------------------------------------------------------------- couleurs
Object.keys(THEMES).forEach(name => {
  const b = el("button", "swatch");
  b.type = "button";
  b.style.background = THEMES[name];
  b.dataset.theme = name;
  b.setAttribute("aria-label", name);
  b.setAttribute("data-no-i18n", "");
  b.addEventListener("click", () => setTheme(name));
  themeBox.appendChild(b);
});
function setTheme(name) {
  theme = THEMES[name] ? name : "violet";
  themeBox.querySelectorAll(".swatch").forEach(b => b.classList.toggle("on", b.dataset.theme === theme));
}

// ---------------------------------------------------------------- formulaire
SERVICES.forEach(s => {
  const o = el("option", "", s.name);
  o.value = s.id;
  serviceSel.appendChild(o);
});

function cfg() { return KINDS[serviceSel.value] || KINDS["sites-web"]; }

function refreshService() {
  const s = SERVICES.find(x => x.id === serviceSel.value) || SERVICES[0];
  const c = cfg();
  hint.textContent = s.description;
  $("bTitleLabel").textContent = c.title;
  $("bTaglineLabel").textContent = c.tagline;
  $("bAboutLabel").textContent = c.about;
  [["bItems", c.items], ["bSteps", c.steps], ["bFaq", c.faq], ["bLines", c.lines]].forEach(([id, label]) => {
    $(id + "Box").hidden = !label;
    if (label) $(id + "Label").textContent = label;
  });
  const box = $("bExamples");
  box.textContent = "";
  (c.examples || [c.example]).forEach(ex => {
    const chip = el("button", "chip", ex.title + " — " + ex.tagline);
    chip.type = "button";
    chip.setAttribute("data-no-i18n", "");
    chip.addEventListener("click", () => fillForm(Object.assign({ title: "", tagline: "", about: "", items: "", steps: "", faq: "", lines: "", slug: "" }, ex)));
    box.appendChild(chip);
  });
}

function fillForm(v) {
  $("bTitle").value = v.title || "";
  $("bTagline").value = v.tagline || "";
  promptEl.value = v.about || "";
  $("bItems").value = v.items || "";
  $("bSteps").value = v.steps || "";
  $("bFaq").value = v.faq || "";
  $("bLines").value = v.lines || "";
  if (v.slug) slugEl.value = v.slug;
  updateCount(); updateSlugHint();
}

function updateCount() { count.textContent = promptEl.value.length + " / 800"; }

function updateSlugHint() {
  slugEl.value = slugEl.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
  const name = slugEl.value || "mon-projet";
  slugHint.textContent = "→ " + siteUrl(name).replace(/^https?:\/\//, "") + "   (adresse prévue plus tard : " + siteDomain(name) + ")";
}

serviceSel.addEventListener("change", refreshService);
promptEl.addEventListener("input", updateCount);
slugEl.addEventListener("input", updateSlugHint);

const preset = new URLSearchParams(location.search).get("service");
if (preset && SERVICES.some(s => s.id === preset)) serviceSel.value = preset;
langSel.value = (window.gloryI18n && window.gloryI18n.lang()) || "fr";
setTheme("violet");
refreshService();
updateCount();
updateSlugHint();

// ---------------------------------------------------------------- lecture du formulaire
const lines = id => $(id).value.split("\n").map(x => x.trim()).filter(Boolean);

function parseItems(id) {
  return lines(id).slice(0, 8).map(l => {
    const m = l.match(/^(.*?)\s+[—–-]\s+(.*)$/);
    return { t: (m ? m[1] : l).slice(0, 80), d: (m ? m[2] : "").slice(0, 240) };
  });
}
function parseFaq(id) {
  return lines(id).slice(0, 6).map(l => {
    const m = l.match(/^(.*?\?)\s*(.*)$/) || l.match(/^(.*?)\s+[—–-]\s+(.*)$/);
    return { q: (m ? m[1] : l).slice(0, 160), a: (m ? m[2] : "").slice(0, 300) };
  });
}
const itemsText = a => (a || []).map(i => i.d ? i.t + " — " + i.d : i.t).join("\n");
const faqText = a => (a || []).map(i => i.a ? i.q + " " + i.a : i.q).join("\n");

// ---------------------------------------------------------------- publication
function showResult(slug) {
  const url = siteUrl(slug);
  $("bResultUrl").textContent = url;
  $("bResultUrl").href = url;
  let note = $("bResultNote");
  if (!note) {
    note = el("small");
    note.id = "bResultNote";
    note.setAttribute("data-no-i18n", "");
    $("bResultUrl").parentNode.appendChild(note);
  }
  note.textContent = "Adresse prévue plus tard : " + siteDomain(slug) + " (après achat et branchement du domaine)";
  $("bOpen").href = url;
  $("bCopy").dataset.url = url;
  preview.src = url + "&t=" + Date.now();
  result.hidden = false;
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (!user) return;
  const c = cfg();

  const slug = slugEl.value.trim();
  if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(slug) || slug.includes("--")) {
    setStatus(status, "Adresse invalide : 3 à 30 caractères, lettres minuscules, chiffres et tirets.", "error");
    slugEl.focus(); return;
  }
  const title = $("bTitle").value.trim();
  const about = promptEl.value.trim();
  if (title.length < 2) { setStatus(status, "Indiquez un nom ou un titre.", "error"); $("bTitle").focus(); return; }
  if (about.length < 10) { setStatus(status, "Décrivez votre projet en quelques phrases (10 caractères minimum).", "error"); promptEl.focus(); return; }

  const phoneOk = v => !v || /^\+?[0-9 ()-]{6,20}$/.test(v);
  const whatsapp = $("bWhatsapp").value.trim(), phone = $("bPhone").value.trim(), mail = $("bMail").value.trim();
  if (!phoneOk(whatsapp) || !phoneOk(phone)) { setStatus(status, "Numéro de téléphone invalide (chiffres, espaces et + uniquement).", "error"); return; }
  if (mail && !/^[^\s@]{1,64}@[^\s@]{1,200}\.[^\s@]{2,}$/.test(mail)) { setStatus(status, "Adresse e-mail invalide.", "error"); return; }

  genBtn.disabled = true;
  setStatus(status, "Création de votre page…", "");

  try {
    const { db, fb } = getFirebase();
    const ref = fb.doc(db, "sites", slug);

    let existing = null;
    try {
      const snap = await fb.getDoc(ref);
      if (snap.exists()) existing = snap.data();
    } catch (err) {
      setStatus(status, "Cette adresse est déjà prise. Choisissez-en une autre.", "error"); return;
    }
    if (existing && existing.uid !== user.uid) { setStatus(status, "Cette adresse est déjà prise. Choisissez-en une autre.", "error"); return; }
    if (!existing && !user.isAdmin && sites.length >= MAX_SITES) {
      setStatus(status, "Limite atteinte : " + MAX_SITES + " pages par compte. Supprimez-en une pour continuer.", "error"); return;
    }

    const data = {
      uid: user.uid, email: user.email || "", slug, service: serviceSel.value, kind: c.kind,
      title: title.slice(0, 80), tagline: $("bTagline").value.trim().slice(0, 120), about: about.slice(0, 800),
      theme, lang: langSel.value, whatsapp, phone, mail,
      address: $("bAddress").value.trim().slice(0, 120),
      items: c.items ? parseItems("bItems") : [],
      steps: c.steps ? parseItems("bSteps").slice(0, 6) : [],
      faq: c.faq ? parseFaq("bFaq") : [],
      lines: c.lines ? lines("bLines").slice(0, 10).map(x => x.slice(0, 100)) : [],
      status: existing ? existing.status : "publie",
      createdAt: existing ? existing.createdAt : fb.serverTimestamp(),
      updatedAt: fb.serverTimestamp()
    };
    await fb.setDoc(ref, data);

    setStatus(status, "", "");
    showResult(slug);
    toast("Page publiée", siteUrl(slug).replace(/^https?:\/\//, ""), "success");
    loadSites();
  } catch (err) {
    setStatus(status, "Publication impossible. Vérifiez que les règles Firestore sont publiées, puis réessayez.", "error");
  } finally {
    genBtn.disabled = false;
  }
});

$("bCopy").addEventListener("click", async () => {
  const url = $("bCopy").dataset.url;
  try { await navigator.clipboard.writeText(url); toast("Lien copié", url, "success"); }
  catch (e) { window.prompt("Copiez ce lien :", url); }
});

// ---------------------------------------------------------------- mes sites
function formatDate(value) {
  const d = value && value.toDate ? value.toDate() : new Date();
  const l = (window.gloryI18n && window.gloryI18n.lang()) || "fr";
  return d.toLocaleDateString(l === "en" ? "en-GB" : l === "sw" ? "sw" : "fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

function renderSites() {
  sitesList.textContent = "";
  if (!sites.length) { sitesList.appendChild(el("li", "inbox-empty", "Aucune page pour le moment.")); return; }
  sites.forEach(x => {
    const item = el("li", "admin-row");
    item.appendChild(el("strong", "", x.title || x.slug));
    const link = el("a", "site-link", siteUrl(x.slug).replace(/^https?:\/\//, ""));
    link.href = siteUrl(x.slug); link.target = "_blank"; link.rel = "noopener noreferrer";
    link.setAttribute("data-no-i18n", "");
    item.appendChild(link);
    item.appendChild(el("small", "", (x.status === "suspendu" ? "Suspendue · " : "") + formatDate(x.updatedAt)));

    const actions = el("div", "admin-actions");
    const view = el("button", "mini-btn", "Voir");
    view.type = "button";
    view.addEventListener("click", () => showResult(x.slug));
    const edit = el("button", "mini-btn", "Modifier");
    edit.type = "button";
    edit.addEventListener("click", () => {
      serviceSel.value = x.service || SERVICES[0].id;
      refreshService();
      fillForm({ title: x.title, tagline: x.tagline, about: x.about, items: itemsText(x.items), steps: itemsText(x.steps), faq: faqText(x.faq), lines: (x.lines || []).join("\n"), slug: x.slug });
      $("bWhatsapp").value = x.whatsapp || ""; $("bPhone").value = x.phone || "";
      $("bMail").value = x.mail || ""; $("bAddress").value = x.address || "";
      langSel.value = x.lang || "fr";
      setTheme(x.theme);
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const del = el("button", "mini-btn danger", "Supprimer");
    del.type = "button";
    del.addEventListener("click", async () => {
      if (!confirm("Supprimer définitivement cette page ?")) return;
      try {
        const { db, fb } = getFirebase();
        await fb.deleteDoc(fb.doc(db, "sites", x.slug));
        loadSites();
      } catch (e) { toast("Suppression impossible", "Réessayez plus tard."); }
    });
    actions.append(view, edit, del);
    item.appendChild(actions);
    sitesList.appendChild(item);
  });
}

async function loadSites() {
  if (!user) return;
  const { db, fb } = getFirebase();
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(db, "sites"), fb.where("uid", "==", user.uid)));
    sites = snap.docs.map(d => ({ slug: d.id, ...d.data() }));
    sites.sort((a, b) => (b.updatedAt ? b.updatedAt.toMillis() : 0) - (a.updatedAt ? a.updatedAt.toMillis() : 0));
  } catch (e) { sites = []; }
  renderSites();
}

// ---------------------------------------------------------------- connexion
function updateGate() {
  gate.hidden = !!user || !window.gloryAuthReady;
  if (!user && !window.gloryAuthReady) setStatus(status, "Vérification de votre connexion…", "");
  else if (user && status.textContent === "Vérification de votre connexion…") setStatus(status, "", "");
}
window.addEventListener("glory-auth-ready", updateGate);

function applyUser(next) {
  const changed = !user || !next || user.uid !== next.uid;
  user = next;
  updateGate();
  Array.from(form.elements).forEach(f => { f.disabled = !user; });
  if (changed) { if (user) loadSites(); else { sites = []; renderSites(); } }
}

document.querySelectorAll('a[href$="#mes-sites"]').forEach(a => a.addEventListener("click", () => closeModals()));
window.addEventListener("glory-auth", e => applyUser(e.detail));
applyUser(window.gloryUser || null);
