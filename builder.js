// GLORY TSL GROUP - Page « Créer mon site » : demande, génération, aperçu et liste des pages du membre
import { getFirebase, setStatus, toast, closeModals } from "./auth.js";
import { SERVICES } from "./services-config.js";
import { siteUrl, siteHost, siteDomain, SUBDOMAINS_ENABLED } from "./sites-config.js";

const $ = id => document.getElementById(id);
const t = s => (window.gloryI18n ? window.gloryI18n.t(s) : s);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const EXAMPLES = {
  "sites-web": [
    "Site vitrine pour mon salon de coiffure à Kinshasa : accueil, services, horaires et contact WhatsApp.",
    "Page communautaire non officielle pour organiser des tournois de jeux vidéo entre amis, avec règlement et inscription par e-mail.",
    "Portfolio de photographe avec une présentation, mes services et un bouton pour me contacter."
  ],
  "creation-graphique": [
    "Affiche A4 pour l'inauguration de ma boutique de vêtements, couleurs vives, date [à préciser].",
    "Logo simple et moderne pour une entreprise de livraison, bleu et orange.",
    "Bannière pour une promotion de fin d'année dans un restaurant."
  ],
  "marketing-digital": [
    "Plan de contenu sur 4 semaines pour ma boutique de cosmétiques sur Instagram et Facebook.",
    "Idées de publications et textes publicitaires pour mon restaurant."
  ],
  "services-informatiques": [
    "Page de présentation de mon service de dépannage d'ordinateurs et de réseaux Wi-Fi.",
    "Service de configuration de smartphones et d'assistance à domicile."
  ],
  "documents-pro": [
    "CV pour un poste d'assistant administratif : études en gestion, 2 ans d'expérience en secrétariat, français et anglais.",
    "Lettre de motivation pour un poste de vendeur dans un supermarché."
  ],
  "conseils-numeriques": [
    "Guide pour lancer la présence en ligne de mon atelier de couture.",
    "Plan sur 30 jours pour que mon petit commerce soit mieux visible sur internet."
  ]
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

let user = null;
let sites = [];

// ---------------------------------------------------------------- formulaire
SERVICES.forEach(s => {
  const o = el("option", "", s.name);
  o.value = s.id;
  serviceSel.appendChild(o);
});

function currentService() { return SERVICES.find(s => s.id === serviceSel.value) || SERVICES[0]; }

function refreshService() {
  const s = currentService();
  hint.textContent = s.description;
  const box = $("bExamples");
  box.textContent = "";
  (EXAMPLES[s.id] || []).forEach(text => {
    const chip = el("button", "chip", text);
    chip.type = "button";
    chip.setAttribute("data-no-i18n", "");
    chip.addEventListener("click", () => { promptEl.value = text; updateCount(); promptEl.focus(); });
    box.appendChild(chip);
  });
}

function updateCount() { count.textContent = promptEl.value.length + " / 1200"; }

function updateSlugHint() {
  slugEl.value = slugEl.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
  const name = slugEl.value || "mon-projet";
  slugHint.textContent = "→ " + siteDomain(name) +
    (SUBDOMAINS_ENABLED ? "" : "   (lien provisoire : " + siteHost(name) + ")");
}

serviceSel.addEventListener("change", refreshService);
promptEl.addEventListener("input", updateCount);
slugEl.addEventListener("input", updateSlugHint);

const preset = new URLSearchParams(location.search).get("service");
if (preset && SERVICES.some(s => s.id === preset)) serviceSel.value = preset;
langSel.value = (window.gloryI18n && window.gloryI18n.lang()) || "fr";
refreshService();
updateCount();
updateSlugHint();

// ---------------------------------------------------------------- génération
function showResult(slug, html) {
  const url = siteUrl(slug);
  $("bResultUrl").textContent = url;
  $("bResultUrl").href = url;
  let note = $("bResultNote");
  if (!note) {
    note = document.createElement("small");
    note.id = "bResultNote";
    note.setAttribute("data-no-i18n", "");
    $("bResultUrl").parentNode.appendChild(note);
  }
  note.textContent = SUBDOMAINS_ENABLED ? "" : "Adresse prévue : " + siteDomain(slug) + " (active dès que le domaine est branché)";
  $("bOpen").href = url;
  $("bCopy").dataset.url = url;
  preview.srcdoc = html;
  result.hidden = false;
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (!user) return;

  const slug = slugEl.value.trim();
  if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(slug) || slug.includes("--")) {
    setStatus(status, "Adresse invalide : 3 à 30 caractères, lettres minuscules, chiffres et tirets.", "error");
    slugEl.focus();
    return;
  }
  if (promptEl.value.trim().length < 15) {
    setStatus(status, "Décrivez votre projet en quelques phrases (15 caractères minimum).", "error");
    promptEl.focus();
    return;
  }

  genBtn.disabled = true;
  setStatus(status, "Génération en cours… cela peut prendre jusqu'à une minute.", "");

  try {
    const { auth } = getFirebase();
    const token = await auth.currentUser.getIdToken();
    const r = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + token },
      body: JSON.stringify({ slug, service: serviceSel.value, prompt: promptEl.value.trim(), lang: langSel.value })
    });

    let data = {};
    try { data = await r.json(); } catch (err) { /* réponse non JSON */ }

    if (!r.ok) {
      const msg = data.error || (r.status === 404
        ? "Le service de génération n'est pas encore activé sur ce site (dossier api absent du déploiement : ouvrez /api/ping pour vérifier)."
        : "La génération a échoué. Réessayez dans un instant.");
      setStatus(status, msg, "error");
      return;
    }

    setStatus(status, "", "");
    showResult(data.slug, data.html);
    toast("Page publiée", siteHost(data.slug), "success");
    loadSites();
  } catch (err) {
    setStatus(status, "Connexion impossible. Vérifiez votre réseau et réessayez.", "error");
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
  if (!sites.length) {
    sitesList.appendChild(el("li", "inbox-empty", "Aucune page pour le moment."));
    return;
  }
  sites.forEach(x => {
    const item = el("li", "admin-row");
    item.appendChild(el("strong", "", x.title || x.slug));
    const link = el("a", "site-link", SUBDOMAINS_ENABLED ? siteDomain(x.slug) : siteDomain(x.slug) + "  ·  " + siteHost(x.slug));
    link.href = siteUrl(x.slug); link.target = "_blank"; link.rel = "noopener noreferrer";
    link.setAttribute("data-no-i18n", "");
    item.appendChild(link);
    item.appendChild(el("small", "", (x.status === "suspendu" ? "Suspendue · " : "") + formatDate(x.updatedAt)));

    const actions = el("div", "admin-actions");
    const view = el("button", "mini-btn", "Voir");
    view.type = "button";
    view.addEventListener("click", () => showResult(x.slug, x.html));
    const redo = el("button", "mini-btn", "Régénérer");
    redo.type = "button";
    redo.addEventListener("click", () => {
      serviceSel.value = x.service || SERVICES[0].id;
      refreshService();
      promptEl.value = x.prompt || "";
      slugEl.value = x.slug;
      langSel.value = x.lang || "fr";
      updateCount(); updateSlugHint();
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    const del = el("button", "mini-btn danger", "Supprimer");
    del.type = "button";
    del.addEventListener("click", async () => {
      if (!confirm("Supprimer définitivement " + siteHost(x.slug) + " ?")) return;
      try {
        const { db, fb } = getFirebase();
        await fb.deleteDoc(fb.doc(db, "sites", x.slug));
        loadSites();
      } catch (e) { toast("Suppression impossible", "Réessayez plus tard."); }
    });
    actions.append(view, redo, del);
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
// Le message « Connectez-vous » n'apparaît qu'une fois la connexion vérifiée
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

document.querySelectorAll('a[href$="#mes-sites"]').forEach(a =>
  a.addEventListener("click", () => closeModals()));

window.addEventListener("glory-auth", e => applyUser(e.detail));
applyUser(window.gloryUser || null);
