// GLORY TSL GROUP - Formulaire de commande de site web en 7 étapes (« Créer mon site web »).
// La commande est écrite dans Firestore (collection siteOrders, règles : voir firestore.rules),
// puis l'API /api/order-created envoie les e-mails et réserve le sous-domaine. Rien n'est simulé :
// l'écran final reflète exactement ce que le serveur a répondu.
import { getFirebase, openModal, closeModals, setStatus, toast } from "./auth.js";
import * as C from "./site-config.js";

const $ = id => document.getElementById(id);
const t = s => (window.gloryI18n ? window.gloryI18n.t(s) : s);
const DRAFT_KEY = "glory-wizard-draft-v1";
const LAST_KEY = "glory-wizard-last-submit";
const COUNTRIES = ["République démocratique du Congo", "Congo-Brazzaville", "Angola", "Burundi", "Rwanda", "Ouganda", "Kenya", "Tanzanie", "Zambie", "Afrique du Sud",
  "Cameroun", "Côte d'Ivoire", "Sénégal", "Bénin", "Togo", "Gabon", "Nigéria", "Ghana", "Maroc", "France", "Belgique", "Canada", "États-Unis", "Royaume-Uni"];

const modal = $("siteWizardModal");
if (!modal) { /* page sans formulaire */ }

let user = null;
let data = C.emptyDraft();
let step = 0;
let subTouched = false;
let sub = { name: "", state: "idle", msg: "", domain: "" };
let busy = false;
let autoOpen = false;
let pending = false;

// ------------------------------------------------------------------ outils DOM
function h(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "value") n.value = v;
    else if (k === "checked") n.checked = true;
    else n.setAttribute(k, v === true ? "" : v);
  }
  kids.flat().forEach(c => { if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return n;
}

function saveDraft() {
  try {
    const copy = { ...data }; delete copy.logoData;
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ d: copy, step, subTouched }));
  } catch (e) { /* stockage indisponible */ }
}
function loadDraft() {
  data = C.emptyDraft(); step = 0; subTouched = false;
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (raw && raw.d) {
      for (const k of Object.keys(data)) if (raw.d[k] !== undefined && typeof raw.d[k] === typeof data[k]) data[k] = raw.d[k];
      step = Math.min(Math.max(Number(raw.step) || 0, 0), 5);
      subTouched = !!raw.subTouched;
    }
  } catch (e) { /* brouillon illisible : on repart de zéro */ }
  if (!data.contactName && user) data.contactName = user.name || "";
  if (!data.contactEmail && user) data.contactEmail = user.email || "";
  sub = { name: "", state: "idle", msg: "", domain: "" };
}
function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) {} }

function clearErr(key) {
  const e = modal.querySelector('[data-err="' + key + '"]'); if (e) e.textContent = "";
  const i = modal.querySelector('[data-key="' + key + '"]'); if (i) i.removeAttribute("aria-invalid");
}
function showErrors(errs) {
  Object.entries(errs).forEach(([k, msg]) => {
    const e = modal.querySelector('[data-err="' + k + '"]'); if (e) e.textContent = t(msg);
    const i = modal.querySelector('[data-key="' + k + '"]'); if (i) i.setAttribute("aria-invalid", "true");
  });
  const first = modal.querySelector('[aria-invalid="true"]');
  if (first && first.focus) first.focus();
}

function field(label, control, key, hint) {
  return h("label", { class: "field" }, h("span", { text: label }), control,
    hint ? h("small", { class: "wz-hint", text: hint }) : null,
    h("small", { class: "wz-err", "data-err": key, role: "alert" }));
}
function textInput(key, attrs = {}, onInput) {
  const i = h("input", { type: "text", maxlength: 120, "data-key": key, value: data[key], ...attrs });
  i.addEventListener("input", () => { data[key] = i.value; clearErr(key); saveDraft(); if (onInput) onInput(i); });
  return i;
}
function areaInput(key, attrs = {}) {
  const a = h("textarea", { "data-key": key, rows: 4, ...attrs });
  a.value = data[key];
  a.addEventListener("input", () => { data[key] = a.value; clearErr(key); saveDraft(); });
  return a;
}
function choices(key, options, onChange) {
  const box = h("div", { class: "wz-choices", role: "radiogroup", "data-key": key });
  options.forEach(opt => {
    const r = h("input", { type: "radio", name: "wz-" + key, value: opt });
    if (data[key] === opt) r.checked = true;
    r.addEventListener("change", () => { data[key] = opt; clearErr(key); saveDraft(); if (onChange) onChange(opt); });
    box.append(h("label", { class: "wz-choice" }, r, h("span", { text: opt })));
  });
  return box;
}

// ------------------------------------------------------------------ étapes
function stepPersonal() {
  const countries = h("datalist", { id: "wzCountries" }, COUNTRIES.map(c => h("option", { value: c })));
  return [
    field("Nom complet", textInput("contactName", { autocomplete: "name", maxlength: C.LIMITS.name }), "contactName"),
    field("Adresse Gmail ou autre e-mail", textInput("contactEmail", { type: "email", autocomplete: "email", inputmode: "email" }), "contactEmail", "Les e-mails de suivi seront envoyés à cette adresse."),
    field("Numéro WhatsApp", textInput("whatsapp", { type: "tel", autocomplete: "tel", placeholder: "+243 …", maxlength: C.LIMITS.phone }), "whatsapp"),
    h("div", { class: "field-row" },
      field("Pays", textInput("country", { list: "wzCountries", autocomplete: "country-name", maxlength: C.LIMITS.place }), "country"),
      field("Ville", textInput("city", { autocomplete: "address-level2", maxlength: C.LIMITS.place }), "city")),
    countries
  ];
}

function stepProfile() {
  const other = field("Précisez votre profil", textInput("profileOther", { maxlength: C.LIMITS.short }), "profileOther");
  other.hidden = data.profile !== "Autre";
  return [
    h("p", { class: "wz-q", text: "Vous êtes…" }),
    choices("profile", C.PROFILES, v => { other.hidden = v !== "Autre"; }),
    h("small", { class: "wz-err", "data-err": "profile", role: "alert" }),
    other
  ];
}

function stepGoal() {
  const other = field("Précisez l'objectif", textInput("goalOther", { maxlength: C.LIMITS.short }), "goalOther");
  other.hidden = data.goal !== "Autre";
  return [
    h("p", { class: "wz-q", text: "Que doit faire votre site ?" }),
    choices("goal", C.GOALS, v => { other.hidden = v !== "Autre"; }),
    h("small", { class: "wz-err", "data-err": "goal", role: "alert" }),
    other,
    field("Expliquez votre projet", areaInput("projectDescription", { rows: 6, maxlength: C.LIMITS.text, placeholder: "Activité, public visé, pages souhaitées, ce qui compte le plus pour vous…" }), "projectDescription", "20 caractères minimum."),
  ];
}

function setSubState(state, msg, domain) {
  sub.state = state; sub.msg = msg || ""; sub.name = data.subdomain; if (domain) sub.domain = domain;
  const st = $("wzSubStatus"), pv = $("wzSubPreview");
  if (st) { st.textContent = t(sub.msg); st.className = "wz-substatus " + state; }
  if (pv) pv.textContent = (data.subdomain || "nom") + "." + (sub.domain || C.DEFAULT_BASE_DOMAIN);
}

async function checkSubdomain() {
  const name = data.subdomain;
  const local = C.subdomainError(name);
  if (local) { setSubState("invalid", local); return; }
  setSubState("checking", "Vérification en cours…");
  try {
    const r = await fetch("/api/domains", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "check", name }) });
    if (name !== data.subdomain) return; // saisie modifiée entre-temps
    const j = await r.json().catch(() => ({}));
    if (r.status === 429) return setSubState("unavailable", "Trop de vérifications. Réessayez dans quelques minutes.");
    if (!r.ok) return setSubState("unavailable", "Vérification indisponible pour le moment : la disponibilité sera confirmée par notre équipe.");
    setSubState(j.available ? "ok" : (j.reason === "taken" ? "taken" : "invalid"), j.message, j.domain && j.domain.slice(name.length + 1));
  } catch (e) {
    if (name === data.subdomain) setSubState("unavailable", "Vérification indisponible pour le moment : la disponibilité sera confirmée par notre équipe.");
  }
}

function stepCustom() {
  const subInput = h("input", { type: "text", "data-key": "subdomain", maxlength: 30, autocomplete: "off", autocapitalize: "none", spellcheck: "false", value: data.subdomain });
  subInput.addEventListener("input", () => {
    subInput.value = subInput.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    data.subdomain = subInput.value; subTouched = true; clearErr("subdomain"); saveDraft(); setSubState("idle", "");
  });
  const nameInput = textInput("siteName", { maxlength: C.LIMITS.short }, () => {
    if (!subTouched) { data.subdomain = C.slugify(data.siteName); subInput.value = data.subdomain; clearErr("subdomain"); setSubState("idle", ""); }
  });
  const logoPreview = h("div", { class: "wz-logo" });
  const paintLogo = () => {
    logoPreview.textContent = "";
    if (data.logoData) {
      logoPreview.append(h("img", { src: data.logoData, alt: "Logo", width: 64, height: 64 }),
        h("button", { type: "button", class: "mini-btn", text: "Retirer", onclick: () => { data.logoData = ""; paintLogo(); } }));
    }
  };
  const logoFile = h("input", { type: "file", accept: "image/*", "data-key": "logoData" });
  logoFile.addEventListener("change", async () => {
    const f = logoFile.files[0]; if (!f) return;
    clearErr("logoData");
    try { data.logoData = await shrinkLogo(f); paintLogo(); }
    catch (e) { const el = modal.querySelector('[data-err="logoData"]'); if (el) el.textContent = t(e.message === "size" ? "Image trop détaillée : utilisez un lien (champ suivant) ou une image plus simple." : "Impossible de lire cette image."); logoFile.value = ""; }
  });
  paintLogo();

  const colorRow = h("div", { class: "field-row" },
    field("Couleur principale", h("input", { type: "color", "data-key": "colorPrimary", value: data.colorPrimary, oninput: e => { data.colorPrimary = e.target.value; saveDraft(); } }), "colorPrimary"),
    field("Couleur secondaire", h("input", { type: "color", "data-key": "colorSecondary", value: data.colorSecondary, oninput: e => { data.colorSecondary = e.target.value; saveDraft(); } }), "colorSecondary"));

  const checkBtn = h("button", { type: "button", class: "ghost-btn", text: "Vérifier la disponibilité", onclick: checkSubdomain });
  const subBox = h("div", { class: "field wz-sub" },
    h("span", { text: "Adresse du site (sous-domaine)" }),
    h("div", { class: "wz-subrow" }, subInput, checkBtn),
    h("small", { class: "wz-hint" }, "Adresse prévue : ", h("b", { id: "wzSubPreview", "data-no-i18n": "" }, (data.subdomain || "nom") + "." + (sub.domain || C.DEFAULT_BASE_DOMAIN))),
    h("small", { id: "wzSubStatus", class: "wz-substatus " + sub.state, role: "status" }),
    h("small", { class: "wz-hint", text: "Cette adresse ne sera en ligne qu'après le déploiement réel de votre site." }),
    h("small", { class: "wz-err", "data-err": "subdomain", role: "alert" }));

  return [
    field("Nom du futur site", nameInput, "siteName"),
    subBox,
    field("Domaine personnel (facultatif)", textInput("customDomain", { placeholder: "monentreprise.com", autocapitalize: "none", maxlength: 120 }), "customDomain", "Si vous possédez déjà un nom de domaine, nous pourrons le connecter."),
    colorRow,
    h("p", { class: "wz-q", text: "Thème" }), choices("theme", C.THEMES),
    h("p", { class: "wz-q", text: "Style de design" }), choices("style", C.STYLES),
    h("div", { class: "field" }, h("span", { text: "Logo (image, facultatif)" }), logoFile, logoPreview, h("small", { class: "wz-err", "data-err": "logoData", role: "alert" })),
    field("…ou lien vers votre logo", textInput("logoLink", { type: "url", placeholder: "https://", maxlength: C.LIMITS.link }), "logoLink"),
    field("Lien vers vos images (Drive, Dropbox…)", textInput("imagesLink", { type: "url", placeholder: "https://", maxlength: C.LIMITS.link }), "imagesLink", "Vous pourrez aussi nous envoyer vos fichiers par WhatsApp ou e-mail après la commande."),
    field("Sites que vous appréciez (références)", areaInput("references", { rows: 3, maxlength: C.LIMITS.refs, placeholder: "Adresses de sites et ce qui vous plaît" }), "references")
  ];
}

function stepFeatures() {
  const box = h("div", { class: "wz-choices wz-multi" });
  C.FEATURES.forEach(f => {
    const c = h("input", { type: "checkbox", value: f });
    if (data.features.includes(f)) c.checked = true;
    c.addEventListener("change", () => {
      data.features = C.FEATURES.filter(x => (x === f ? c.checked : data.features.includes(x)));
      saveDraft();
    });
    box.append(h("label", { class: "wz-choice" }, c, h("span", { text: f })));
  });
  return [
    h("p", { class: "wz-q", text: "Cochez les fonctionnalités souhaitées" }), box,
    h("small", { class: "wz-err", "data-err": "features", role: "alert" }),
    field("Autres fonctionnalités", areaInput("featuresOther", { rows: 3, maxlength: 500 }), "featuresOther"),
    h("p", { class: "modal-sub", text: "Chaque fonctionnalité est étudiée et chiffrée sur le devis : cocher une case n'engage à aucun paiement." })
  ];
}

function stepBudget() {
  return [
    field("Budget disponible", textInput("budget", { maxlength: C.LIMITS.budget, placeholder: "Ex. 300 USD, ou « à discuter »" }), "budget"),
    h("p", { class: "wz-q", text: "Niveau de personnalisation souhaité" }), choices("customization", C.CUSTOM_LEVELS),
    h("small", { class: "wz-err", "data-err": "customization", role: "alert" }),
    field("Date de livraison souhaitée (facultatif)", textInput("deadline", { type: "date", min: C.todayIso(), maxlength: 10 }), "deadline"),
    h("div", { class: "delay-note" }, h("strong", { text: "Délai de livraison" }), h("p", { text: C.DELAY_MESSAGE }))
  ];
}

let consent = { terms: false, rights: false };
function stepRecap() {
  const out = [h("p", { class: "modal-sub", text: "Vérifiez vos réponses. Vous pouvez modifier chaque section avant de valider définitivement." })];
  C.STEP_TITLES.slice(0, 6).forEach((title, idx) => {
    const rows = C.ORDER_FIELDS.filter(f => f.section === title).map(f => ({ f, v: C.formatValue(f.key, data[f.key]) })).filter(r => r.v);
    const dl = h("dl", { class: "wz-recap" });
    rows.forEach(r => {
      const val = h("dd", { "data-no-i18n": "" });
      if (/^colorP|^colorS/.test(r.f.key)) val.append(h("span", { class: "wz-swatch", style: "background:" + r.v }), " " + r.v); else val.textContent = r.v;
      dl.append(h("dt", { text: r.f.label }), val);
    });
    if (title === "Personnalisation" && data.logoData) dl.append(h("dt", { text: "Logo" }), h("dd", {}, h("img", { src: data.logoData, alt: "Logo", width: 48, height: 48 })));
    out.push(h("section", { class: "wz-recap-sec" },
      h("div", { class: "wz-recap-head" }, h("h4", { text: title }), h("button", { type: "button", class: "mini-btn", text: "Modifier", onclick: () => goTo(idx) })), dl));
  });
  out.push(h("div", { class: "delay-note" }, h("strong", { text: "Délai de livraison" }), h("p", { text: C.DELAY_MESSAGE })));
  const c1 = h("input", { type: "checkbox", id: "wzConsentTerms" }); c1.checked = consent.terms; c1.addEventListener("change", () => { consent.terms = c1.checked; clearErr("consent"); });
  const c2 = h("input", { type: "checkbox", id: "wzConsentRights" }); c2.checked = consent.rights; c2.addEventListener("change", () => { consent.rights = c2.checked; clearErr("consent"); });
  out.push(
    h("label", { class: "check-row" }, c1, h("span", {}, "J'ai lu et j'accepte les ", h("a", { href: "cgp.html", target: "_blank", rel: "noopener" }, "conditions de prestation"), " (dont la ",
      h("a", { href: "cgp.html#remboursements", target: "_blank", rel: "noopener" }, "politique de remboursement"), ") et la ", h("a", { href: "confidentialite.html", target: "_blank", rel: "noopener" }, "politique de confidentialité"), ".")),
    h("label", { class: "check-row" }, c2, h("span", { text: "Je certifie disposer des droits sur les contenus fournis (logo, images, textes)." })),
    h("small", { class: "wz-err", "data-err": "consent", role: "alert" }),
    h("p", { class: "modal-sub", text: "Valider cette commande n'engage aucun paiement : un devis écrit vous sera envoyé, et vous ne payez qu'après l'avoir accepté, uniquement sur les numéros officiels." })
  );
  return out;
}

const RENDERERS = [stepPersonal, stepProfile, stepGoal, stepCustom, stepFeatures, stepBudget, stepRecap];

// ------------------------------------------------------------------ logo
function shrinkLogo(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) return reject(new Error("read"));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("read"));
      img.onload = () => {
        const scale = Math.min(1, 320 / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale)), hgt = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = hgt;
        const ctx = canvas.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, hgt); ctx.drawImage(img, 0, 0, w, hgt);
        for (const q of [0.85, 0.7, 0.55, 0.4]) {
          const url = canvas.toDataURL("image/jpeg", q);
          if (url.length <= C.LIMITS.logoData - 2000) return resolve(url);
        }
        reject(new Error("size"));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ------------------------------------------------------------------ navigation
function paint() {
  const body = $("wzBody"); body.textContent = "";
  RENDERERS[step]().forEach(n => body.append(n));
  const total = C.STEP_TITLES.length;
  $("wzBar").style.width = Math.round(((step + 1) / total) * 100) + "%";
  $("wzBar").parentElement.setAttribute("aria-valuenow", String(step + 1));
  $("wzStepName").textContent = t("Étape") + " " + (step + 1) + " " + t("sur") + " " + total + " — " + t(C.STEP_TITLES[step]);
  const dots = $("wzDots"); dots.textContent = "";
  C.STEP_TITLES.forEach((title, i) => {
    dots.append(h("button", { type: "button", class: "wz-dot" + (i === step ? " current" : i < step ? " done" : ""), "aria-label": t(title), disabled: i > step || busy, text: i < step ? "✓" : String(i + 1),
      onclick: () => goTo(i) }));
  });
  $("wzBack").hidden = step === 0;
  $("wzNext").textContent = t(step === total - 1 ? "Valider ma commande" : "Continuer");
  setStatus($("wzStatus"), "");
  if (step === 3 && sub.state !== "idle") setSubState(sub.state, sub.msg);
  $("wzScroll").scrollTop = 0;
}

function goTo(i) { step = i; saveDraft(); paint(); }

function stepErrors() {
  const errs = C.validateStep(step, data);
  if (step === 3 && !errs.subdomain && sub.state === "taken" && sub.name === data.subdomain) errs.subdomain = "Ce sous-domaine est déjà utilisé. Choisissez-en un autre.";
  return errs;
}

function next() {
  if (busy) return;
  if (step === C.STEP_TITLES.length - 1) return submit();
  const errs = stepErrors();
  if (Object.keys(errs).length) { showErrors(errs); setStatus($("wzStatus"), "Veuillez corriger les champs indiqués.", "error"); return; }
  goTo(step + 1);
}

// ------------------------------------------------------------------ envoi
function friendlyWriteError(e) {
  const code = e && e.code || "";
  if (code === "permission-denied") return "Commande refusée par la base de données. Vérifiez que votre adresse e-mail est vérifiée et que les règles Firestore à jour sont publiées.";
  if (code === "unavailable" || code === "failed-precondition") return "Service momentanément indisponible. Réessayez dans un instant (votre brouillon est conservé).";
  return "Envoi impossible pour le moment. Votre brouillon est conservé : réessayez plus tard.";
}

async function submit() {
  const status = $("wzStatus");
  if (!user) { toast("Connexion requise", t("Connectez-vous pour envoyer votre demande.")); return; }
  const hp = modal.querySelector('input[name="website"]');
  if (hp && hp.value) { setStatus(status, "Envoi impossible.", "error"); return; }

  const bad = C.validateAll(data);
  if (bad) { goTo(bad.step); showErrors(bad.errors); setStatus($("wzStatus"), "Une réponse doit être corrigée avant de valider.", "error"); return; }
  if (!consent.terms || !consent.rights) { showErrors({ consent: "Veuillez cocher les deux cases pour valider." }); setStatus(status, "Veuillez accepter les conditions pour continuer.", "error"); return; }

  let last = 0; try { last = Number(localStorage.getItem(LAST_KEY) || 0); } catch (e) {}
  if (Date.now() - last < 60000) { setStatus(status, "Merci de patienter une minute avant une nouvelle commande.", "error"); return; }

  const { auth, db, fb } = getFirebase();
  if (!db || !fb.setDoc || !auth || !auth.currentUser) { setStatus(status, "Le service de commande n'est pas encore configuré (Firebase). Réessayez plus tard ou contactez-nous.", "error"); return; }

  busy = true; $("wzNext").disabled = true; $("wzBack").disabled = true; setStatus(status, "Envoi de votre commande…");
  const s = k => String(data[k] == null ? "" : data[k]).trim();
  const orderId = C.newOrderId();
  const payload = {
    uid: auth.currentUser.uid, orderId, authEmail: auth.currentUser.email || "", lang: ((window.gloryI18n && window.gloryI18n.lang()) || "fr").slice(0, 5),
    status: "Nouvelle demande", consent: true, createdAt: fb.serverTimestamp(),
    contactName: s("contactName"), contactEmail: s("contactEmail"), whatsapp: s("whatsapp"), country: s("country"), city: s("city"),
    profile: data.profile, profileOther: data.profile === "Autre" ? s("profileOther") : "",
    goal: data.goal, goalOther: data.goal === "Autre" ? s("goalOther") : "", projectDescription: s("projectDescription"),
    siteName: s("siteName"), subdomain: s("subdomain"), customDomain: s("customDomain").toLowerCase(),
    colorPrimary: data.colorPrimary, colorSecondary: data.colorSecondary, theme: data.theme, style: data.style,
    logoLink: s("logoLink"), imagesLink: s("imagesLink"), logoData: data.logoData || "", references: s("references"),
    features: data.features.slice(), featuresOther: s("featuresOther"),
    budget: s("budget"), customization: data.customization, deadline: s("deadline")
  };

  try {
    await fb.setDoc(fb.doc(db, "siteOrders", orderId), payload);
  } catch (e) {
    busy = false; $("wzNext").disabled = false; $("wzBack").disabled = false;
    setStatus(status, friendlyWriteError(e), "error");
    return;
  }
  try { localStorage.setItem(LAST_KEY, String(Date.now())); } catch (e) {}

  // Étape serveur : e-mails + réservation du sous-domaine. Son résultat réel est affiché tel quel.
  let api = null;
  try {
    const token = await auth.currentUser.getIdToken();
    const r = await fetch("/api/order-created", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ orderId }) });
    api = r.ok ? await r.json() : null;
  } catch (e) { api = null; }

  clearDraft(); consent = { terms: false, rights: false };
  busy = false; $("wzNext").disabled = false; $("wzBack").disabled = false;
  renderDone(orderId, payload, api);
}

function renderDone(orderId, payload, api) {
  const body = $("wzBody"); body.textContent = "";
  $("wzBar").style.width = "100%"; $("wzStepName").textContent = t("Commande enregistrée");
  $("wzDots").textContent = ""; $("wzBack").hidden = true; setStatus($("wzStatus"), "");
  const lines = [];
  const ce = api && api.email && api.email.client;
  if (ce === "sent") lines.push("Un accusé de réception avec le récapitulatif de vos réponses a été envoyé à " + payload.contactEmail + ".");
  else if (ce === "withheld") lines.push("Votre commande est enregistrée. L'accusé de réception sera envoyé après une vérification de notre équipe.");
  else lines.push("Votre commande est bien enregistrée, mais l'e-mail de confirmation n'a pas pu être envoyé pour le moment. Retrouvez-la dans « Mes sites web » : notre équipe vous contactera.");
  if (api && api.subdomain) {
    if (api.subdomain.status === "reserved") lines.push("Sous-domaine réservé pour votre projet : " + api.subdomain.name + ". Il ne sera en ligne qu'après le déploiement réel de votre site.");
    if (api.subdomain.status === "taken") lines.push("Le sous-domaine « " + api.subdomain.name + " » vient d'être attribué à un autre projet : notre équipe vous proposera une alternative.");
  } else if (payload.subdomain) lines.push("La réservation de votre sous-domaine sera confirmée par notre équipe.");

  body.append(
    h("div", { class: "wz-done" },
      h("div", { class: "wz-done-icon", "aria-hidden": "true", text: "✓" }),
      h("h4", { text: "Merci, votre commande est enregistrée" }),
      h("p", {}, "Référence : ", h("strong", { class: "wz-ref", "data-no-i18n": "", text: orderId })),
      lines.map(l => h("p", { text: l })),
      h("div", { class: "delay-note" }, h("strong", { text: "Délai de livraison" }), h("p", { text: C.DELAY_MESSAGE })),
      h("div", { class: "wz-done-actions" },
        h("button", { type: "button", class: "primary-btn", text: "Suivre ma commande", onclick: () => window.dispatchEvent(new CustomEvent("glory-open-tracking")) }),
        h("button", { type: "button", class: "ghost-btn", text: "Fermer", onclick: closeModals }))));
  $("wzNext").hidden = true;
  toast("Commande enregistrée", "#" + orderId, "success");
}

// ------------------------------------------------------------------ ouverture
function openWizard() {
  if (!modal) return;
  if (!user) {
    pending = true;
    toast("Connexion requise", t("Connectez-vous pour envoyer votre demande."));
    window.dispatchEvent(new CustomEvent("glory-open-auth"));
    return;
  }
  pending = false; autoOpen = false;
  loadDraft();
  $("wzNext").hidden = false; $("wzNext").disabled = false; $("wzBack").disabled = false;
  paint();
  openModal(modal);
}

if (modal) {
  $("wzForm").addEventListener("submit", e => { e.preventDefault(); next(); });
  $("wzNext").addEventListener("click", next);
  $("wzBack").addEventListener("click", () => { if (!busy && step > 0) goTo(step - 1); });
  document.querySelectorAll("[data-open-wizard]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); openWizard(); }));
  window.addEventListener("glory-open-wizard", openWizard);

  window.addEventListener("glory-auth", e => {
    user = e.detail;
    if (user && (pending || autoOpen)) setTimeout(openWizard, 450); // après la fermeture automatique des fenêtres de connexion
  });
  if (window.gloryUser) user = window.gloryUser;

  const params = new URLSearchParams(location.search);
  if (params.get("commande") === "site") {
    autoOpen = true;
    history.replaceState(null, "", location.pathname + location.hash);
    setTimeout(() => { if (autoOpen && !user) openWizard(); else if (autoOpen && user) openWizard(); }, 2200);
  }
}
