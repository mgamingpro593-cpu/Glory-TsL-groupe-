// GLORY TSL GROUP - Tableau de bord administrateur.
// Lecture : SDK Firestore (règles : seul l'administrateur vérifié lit les commandes, paiements et membres).
// Actions sensibles (statut, devis, paiement, domaines, e-mails) : API serveur /api/* qui revérifie le jeton.
// Tout texte venant des clients est affiché avec textContent (jamais innerHTML).
import { firebaseConfig } from "./firebase-config.js";
import * as C from "./site-config.js";
import { SERVICES as DEFAULT_SERVICES, ORDER_STATUSES as LEGACY_STATUSES } from "./services-config.js";

const ADMIN_EMAIL = "luniaiatslgroupe@gmail.com"; // affichage seulement : la vraie vérification est faite par les règles et l'API
const FB = "https://www.gstatic.com/firebasejs/11.0.2/";
const $ = id => document.getElementById(id);

// ------------------------------------------------------------------ outils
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
const toDate = v => (v && typeof v.toDate === "function" ? v.toDate() : v instanceof Date ? v : null);
const fmt = v => { const d = toDate(v); return d ? d.toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : ""; };
const money = (n, c) => Number(n || 0).toLocaleString("fr-FR") + " " + (c || "");
const statusIdx = s => C.ORDER_STATUSES.indexOf(s);
function toast(title, text, type) { window.dispatchEvent(new CustomEvent("glory-toast", { detail: { title, text, type } })); }
window.addEventListener("glory-toast", e => {
  const d = e.detail || {};
  const box = h("div", { class: "toast" + (d.type ? " " + d.type : "") }, h("div", { class: "toast-text" }, h("strong", { text: d.title || "" }), h("p", { text: d.text || "" })));
  $("toastStack").append(box);
  setTimeout(() => box.remove(), 6000);
});

// thème
(function theme() {
  const b = document.body, t = $("themeToggle");
  let saved = null; try { saved = localStorage.getItem("glory-theme"); } catch (e) {}
  if (saved === "dark") b.classList.add("dark");
  t.textContent = b.classList.contains("dark") ? "☀️" : "🌙";
  t.addEventListener("click", () => {
    b.classList.toggle("dark");
    const d = b.classList.contains("dark");
    t.textContent = d ? "☀️" : "🌙";
    try { localStorage.setItem("glory-theme", d ? "dark" : "light"); } catch (e) {}
  });
})();

// ------------------------------------------------------------------ Firebase
let auth = null, db = null, fb = {};
const gateText = $("admGateText"), gateStatus = $("admGateStatus");
function gate(msg, kind) { gateStatus.textContent = msg || ""; gateStatus.className = "modal-status" + (kind ? " " + kind : ""); }

async function loadFirebase() {
  if (!firebaseConfig || !firebaseConfig.apiKey || String(firebaseConfig.apiKey).startsWith("COLLER")) throw new Error("config");
  const [appMod, authMod, fsMod] = await Promise.all([import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js")]);
  const app = appMod.initializeApp(firebaseConfig);
  auth = authMod.getAuth(app);
  db = fsMod.getFirestore(app);
  fb = { ...authMod, ...fsMod };
}

// ------------------------------------------------------------------ API serveur
const ERR = {
  unauthorized: "Session expirée : reconnectez-vous.",
  forbidden: "Accès refusé : compte non administrateur.",
  not_configured: "Le serveur n'est pas configuré (variable FIREBASE_SERVICE_ACCOUNT absente).",
  too_many_requests: "Trop de requêtes : patientez un instant.",
  invalid_status: "Statut invalide.", order_not_found: "Commande introuvable."
};
async function api(path, body, method = "POST") {
  try {
    const token = await auth.currentUser.getIdToken();
    const r = await fetch(path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: method === "POST" ? JSON.stringify(body || {}) : undefined });
    const json = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, json };
  } catch (e) { return { ok: false, status: 0, json: { error: "network" } }; }
}
const explain = res => (res.json && (res.json.detail || res.json.message)) || ERR[res.json && res.json.error] || (res.status === 0 ? "Serveur injoignable." : "Erreur " + res.status + (res.json && res.json.error ? " (" + res.json.error + ")" : ""));
function mailNote(state, err) {
  if (state === "sent") return "E-mail envoyé au client.";
  if (state === "not_configured") return "Aucun e-mail envoyé : fournisseur d'e-mail non configuré (GMAIL_USER / GMAIL_APP_PASSWORD).";
  if (state === "failed") return "L'e-mail n'a PAS pu être envoyé" + (err ? " (" + err + ")" : "") + ".";
  return "";
}
const lastMsgs = new Map(); // le message d'une action survit au rafraîchissement de la fiche
function setMsg(el, text, kind) {
  el.textContent = text || ""; el.className = "adm-msg" + (kind ? " " + kind : "");
  const key = el.dataset && el.dataset.key;
  if (!key) return;
  lastMsgs.set(key, { text: text || "", kind: kind || "" });
  // la fiche a pu être redessinée pendant l'appel : on met aussi à jour l'élément affiché
  document.querySelectorAll("[data-key]").forEach(n => { if (n !== el && n.dataset.key === key) { n.textContent = text || ""; n.className = el.className; } });
}

// ------------------------------------------------------------------ données
let orders = [], payments = [], services = [], legacy = [], users = null, sys = null;
let selectedId = null, detailFp = "", tab = "overview";
let unsubs = [];
const events = new Map();

const TABS = [
  ["overview", "Vue d'ensemble"], ["orders", "Commandes"], ["clients", "Clients"], ["payments", "Paiements"],
  ["sites", "Sites & domaines"], ["services", "Services & tarifs"], ["quotes", "Demandes de devis"]
];
const panels = {};
const baseDomain = () => (sys && sys.baseDomain) || C.DEFAULT_BASE_DOMAIN;

function stopData() { unsubs.forEach(u => { try { u(); } catch (e) {} }); unsubs = []; }
function listen(q, onData, label) {
  unsubs.push(fb.onSnapshot(q, snap => { onData(snap.docs.map(d => ({ id: d.id, ...d.data() }))); renderActive(); },
    err => { console.warn(label, err && err.code); toast("Lecture impossible", label + " : vérifiez les règles Firestore publiées et le compte administrateur."); }));
}
function startData() {
  stopData();
  listen(fb.query(fb.collection(db, "siteOrders"), fb.orderBy("createdAt", "desc"), fb.limit(300)), l => { orders = l; }, "Commandes de sites");
  listen(fb.query(fb.collection(db, "payments"), fb.orderBy("confirmedAt", "desc"), fb.limit(500)), l => { payments = l; }, "Paiements");
  listen(fb.query(fb.collection(db, "services")), l => { services = l.sort((a, b) => (a.order || 0) - (b.order || 0)); }, "Services");
  listen(fb.query(fb.collection(db, "orders"), fb.orderBy("createdAt", "desc"), fb.limit(200)), l => { legacy = l; }, "Demandes de devis");
  api("/api/system", null, "GET").then(r => { if (r.ok) { sys = r.json; renderActive(); } });
}

// ------------------------------------------------------------------ navigation
function buildShell() {
  const nav = $("admTabs"), wrap = $("admPanels");
  nav.textContent = ""; wrap.textContent = "";
  TABS.forEach(([id, label]) => {
    const b = h("button", { type: "button", "data-tab": id, onclick: () => showTab(id) }, label, h("span", { class: "adm-count", "data-badge": id, hidden: true }));
    nav.append(b);
    panels[id] = h("section", { class: "adm-panel", "data-panel": id, hidden: true });
    wrap.append(panels[id]);
  });
  buildOrdersShell();
  showTab(tab);
}
function showTab(id) {
  tab = id;
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === id));
  Object.entries(panels).forEach(([k, p]) => { p.hidden = k !== id; });
  renderActive(true);
}
function badge(id, n) { const b = document.querySelector('[data-badge="' + id + '"]'); if (b) { b.textContent = String(n); b.hidden = !n; } }
function typing(panel) { const a = document.activeElement; return a && panel.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); }

function renderActive(force) {
  updateBadges();
  const p = panels[tab];
  if (!p) return;
  if (!force && typing(p) && tab !== "orders") return;
  ({ overview: renderOverview, orders: renderOrders, clients: renderClients, payments: renderPayments, sites: renderSites, services: renderServices, quotes: renderQuotes })[tab]();
}

function actionCount() {
  return orders.filter(o => o.status === "Nouvelle demande" || o.status === "En attente de validation" ||
    (o.status === "Devis envoyé" && o.quoteAccepted) || (o.paymentRef && statusIdx(o.status) < statusIdx("Paiement confirmé"))).length;
}
function updateBadges() {
  badge("orders", actionCount());
  badge("quotes", legacy.filter(o => (o.status || "nouveau") === "nouveau").length);
}

// ------------------------------------------------------------------ vue d'ensemble
export function computeStats(orderList, paymentList, now = new Date()) {
  const byStatus = Object.fromEntries(C.ORDER_STATUSES.map(s => [s, 0]));
  orderList.forEach(o => { if (byStatus[o.status] != null) byStatus[o.status]++; });
  const revenue = {};
  paymentList.forEach(p => { revenue[p.currency] = (revenue[p.currency] || 0) + Number(p.amount || 0); });
  const months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ key: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), label: d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }), n: 0 }); }
  orderList.forEach(o => { const d = toDate(o.createdAt); if (!d) return; const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); const m = months.find(x => x.key === k); if (m) m.n++; });
  const durations = orderList.map(o => { const a = toDate(o.createdAt), b = toDate(o.liveVerifiedAt); return a && b && o.status === "Site livré" ? (b - a) / 86400000 : null; }).filter(x => x != null);
  const total = orderList.length, delivered = byStatus["Site livré"];
  return {
    total, byStatus, revenue, months, delivered,
    toAct: orderList.filter(o => o.status === "Nouvelle demande" || o.status === "En attente de validation" || (o.status === "Devis envoyé" && o.quoteAccepted) || (o.paymentRef && statusIdx(o.status) < statusIdx("Paiement confirmé"))).length,
    inProgress: byStatus["En développement"] + byStatus["En test"],
    conversion: total ? Math.round((delivered / total) * 100) : 0,
    avgDays: durations.length ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10 : null
  };
}

function bars(rows) {
  const max = Math.max(1, ...rows.map(r => r.n));
  return h("div", { class: "adm-bars" }, rows.map(r => h("div", { class: "adm-bar" }, h("span", { text: r.label }), h("i", {}, h("span", { style: "width:" + Math.round((r.n / max) * 100) + "%" })), h("em", { text: String(r.n) }))));
}
function stat(label, value, cls, small) { return h("div", { class: "adm-card adm-stat" + (cls ? " " + cls : "") }, h("small", { text: label }), h("b", { class: small ? "sm" : "", text: String(value) })); }

function statusLine(label, ok, hint) {
  return h("div", { class: "adm-bar", style: "grid-template-columns:150px 1fr" }, h("span", { text: label }),
    h("span", {}, h("span", { class: ok ? "ok-badge" : "ko-badge", text: ok ? "Actif" : "Non configuré" }), hint && !ok ? h("small", { class: "adm-mono", text: " " + hint }) : null));
}

function renderOverview() {
  const p = panels.overview; p.textContent = "";
  const s = computeStats(orders, payments);
  p.append(h("h2", { text: "Vue d'ensemble" }), h("p", { class: "adm-sub", text: "Statistiques calculées en direct sur les commandes de sites web et les paiements confirmés." }));
  const rev = Object.entries(s.revenue);
  p.append(h("div", { class: "adm-grid" },
    stat("Commandes", s.total), stat("À traiter", s.toAct, s.toAct ? "warn" : ""), stat("En production", s.inProgress),
    stat("Sites livrés", s.delivered), stat("Taux de livraison", s.conversion + " %"),
    stat("Délai moyen de livraison", s.avgDays == null ? "—" : s.avgDays + " j"),
    stat("Paiements confirmés", rev.length ? rev.map(([c, n]) => money(n, c)).join(" · ") : "0", "", true)));
  p.append(h("div", { class: "adm-two" },
    h("div", { class: "adm-card" }, h("h3", { text: "Commandes par statut" }), bars(C.ORDER_STATUSES.map(st => ({ label: st, n: s.byStatus[st] })))),
    h("div", { class: "adm-card" }, h("h3", { text: "Commandes par mois" }), bars(s.months))));

  const integ = h("div", { class: "adm-card" }, h("h3", { text: "État réel des intégrations" }));
  if (!sys) integ.append(h("p", { class: "adm-sub", text: "Lecture de l'état du serveur… (si ce message persiste, la fonction /api/system n'est pas déployée ou le compte n'est pas administrateur.)" }));
  else {
    integ.append(h("div", { class: "adm-bars" },
      statusLine("Base serveur (Firestore)", sys.firestore, "FIREBASE_SERVICE_ACCOUNT"),
      statusLine("E-mails" + (sys.mail ? " (" + sys.mail + ")" : ""), !!sys.mail, "GMAIL_USER + GMAIL_APP_PASSWORD, ou RESEND_API_KEY + MAIL_FROM"),
      statusLine("Glory Assistant (IA)", sys.ai, "ANTHROPIC_API_KEY"),
      statusLine("Déploiement des domaines", sys.domains, "VERCEL_TOKEN + VERCEL_PROJECT_ID")));
    const msg = h("p", { class: "adm-msg" });
    const b = h("button", { type: "button", class: "mini-btn", text: "Envoyer un e-mail de test à " + sys.adminEmail, onclick: async () => {
      b.disabled = true; setMsg(msg, "Envoi…");
      const r = await api("/api/system", { action: "test-mail" });
      b.disabled = false;
      setMsg(msg, r.json.ok ? "E-mail de test envoyé via " + r.json.provider + ". Vérifiez votre boîte de réception." : (r.json.message || explain(r)) + (r.json.detail ? " — " + r.json.detail : ""), r.json.ok ? "ok" : "err");
    } });
    integ.append(h("div", { class: "adm-actions", style: "margin-top:12px" }, b), msg,
      h("p", { class: "adm-sub", style: "margin-top:10px", text: "Domaine de base des sous-domaines : " + sys.baseDomain }));
  }
  p.append(integ);
}

// ------------------------------------------------------------------ commandes
let orderSearch = null, orderFilter = null, orderList = null, orderDetail = null;
function buildOrdersShell() {
  const p = panels.orders;
  orderSearch = h("input", { type: "search", placeholder: "Rechercher : référence, nom, e-mail, site…", "aria-label": "Rechercher une commande", oninput: () => renderOrderList() });
  orderFilter = h("select", { "aria-label": "Filtrer par statut", onchange: () => renderOrderList() }, h("option", { value: "", text: "Tous les statuts" }), h("option", { value: "__act", text: "À traiter" }), C.ORDER_STATUSES.map(s => h("option", { value: s, text: s })));
  orderList = h("div", { class: "adm-list" });
  orderDetail = h("div", { class: "adm-detail" });
  p.append(h("h2", { text: "Commandes de sites web" }), h("p", { class: "adm-sub", text: "Chaque changement de statut envoie un e-mail au client. Les statuts « Devis envoyé », « Paiement confirmé » et « Site livré » ne peuvent être posés que si le devis, le paiement ou le site en ligne existent réellement." }),
    h("div", { class: "adm-toolbar" }, orderSearch, orderFilter),
    h("div", { class: "adm-split" }, orderList, orderDetail));
}
function renderOrders() { renderOrderList(); renderOrderDetail(); }
function visibleOrders() {
  const q = (orderSearch.value || "").trim().toLowerCase(), f = orderFilter.value;
  return orders.filter(o => {
    if (f === "__act") { if (!(o.status === "Nouvelle demande" || o.status === "En attente de validation" || (o.status === "Devis envoyé" && o.quoteAccepted) || (o.paymentRef && statusIdx(o.status) < statusIdx("Paiement confirmé")))) return false; }
    else if (f && o.status !== f) return false;
    if (!q) return true;
    return [o.id, o.contactName, o.contactEmail, o.authEmail, o.siteName, o.subdomain, o.customDomain, o.whatsapp].some(v => String(v || "").toLowerCase().includes(q));
  });
}
function renderOrderList() {
  orderList.textContent = "";
  const l = visibleOrders();
  if (!l.length) { orderList.append(h("div", { class: "adm-empty", text: orders.length ? "Aucune commande ne correspond." : "Aucune commande pour le moment." })); return; }
  l.forEach(o => {
    const flags = [o.flagged ? "⚠ volume inhabituel" : "", o.status === "Devis envoyé" && o.quoteAccepted ? "devis accepté" : "", o.paymentRef && statusIdx(o.status) < statusIdx("Paiement confirmé") ? "référence de paiement reçue" : ""].filter(Boolean).join(" · ");
    orderList.append(h("button", { type: "button", class: "adm-row" + (o.id === selectedId ? " active" : ""), onclick: () => { selectedId = o.id; detailFp = ""; renderOrders(); } },
      h("strong", {}, h("span", { text: o.siteName || "Site web" }), h("span", { class: "status-badge", text: o.status || "" })),
      h("small", { text: o.id + " · " + fmt(o.createdAt) }), h("small", { text: (o.contactName || "") + " · " + (o.contactEmail || "") }),
      flags ? h("small", { class: "adm-flag", text: flags }) : null));
  });
}

function orderFingerprint(o) {
  const pays = payments.filter(p => p.orderId === o.id).length;
  return JSON.stringify([o.id, o.status, o.statusUpdatedAt, o.quote, o.quoteAccepted, o.paymentRef, o.subdomainStatus, o.site, o.emailState, o.liveUrl, o.adminNote, o.flagged, pays]);
}

async function loadEvents(o) {
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(db, "siteOrders", o.id, "events"), fb.orderBy("at", "desc")));
    events.set(o.id, snap.docs.map(d => d.data()));
  } catch (e) { events.set(o.id, null); }
  if (selectedId === o.id && tab === "orders") { const keep = detailFp; detailFp = ""; renderOrderDetail(); detailFp = keep; }
}

function renderOrderDetail() {
  const o = orders.find(x => x.id === selectedId);
  if (!o) { detailFp = ""; orderDetail.textContent = ""; orderDetail.append(h("div", { class: "adm-empty", text: "Sélectionnez une commande pour voir les réponses du client et agir." })); return; }
  const fp = orderFingerprint(o);
  if (fp === detailFp) return;
  detailFp = fp;
  if (!events.has(o.id) || events.get(o.id) === undefined) loadEvents(o);
  else if (!orderDetail.dataset.ev || orderDetail.dataset.ev !== o.id + ":" + fp) { loadEvents(o); }
  orderDetail.dataset.ev = o.id + ":" + fp;
  orderDetail.textContent = "";

  orderDetail.append(h("div", { class: "adm-card" },
    h("div", { class: "adm-detail-head" },
      h("div", {}, h("h3", { text: o.siteName || "Site web" }), h("small", { class: "adm-mono", text: o.id + " · " + fmt(o.createdAt) })),
      h("span", { class: "status-badge", text: o.status || "" })),
    o.flagged ? h("p", { class: "adm-msg warn", text: "⚠ Ce compte a passé de nombreuses commandes en 24 h : vérifiez avant de répondre." }) : null,
    h("p", { class: "adm-sub", style: "margin:10px 0 0" }, (o.contactName || "") + " · ", h("a", { href: "mailto:" + encodeURIComponent(o.contactEmail || ""), text: o.contactEmail || "" }), " · WhatsApp ",
      /^\+?[0-9 ()-]{6,20}$/.test(o.whatsapp || "") ? h("a", { href: "https://wa.me/" + String(o.whatsapp).replace(/\D/g, ""), target: "_blank", rel: "noopener noreferrer", text: o.whatsapp }) : (o.whatsapp || ""))));

  orderDetail.append(statusCard(o), quoteCard(o), paymentCard(o), domainCard(o), mailCard(o), answersCard(o), historyCard(o));
}

function actionButton(label, fn, cls, key) {
  const b = h("button", { type: "button", class: cls || "primary-btn", text: label });
  const msg = h("p", { class: "adm-msg", role: "status" });
  msg.dataset.key = selectedId + "|" + (key || label);
  const prev = lastMsgs.get(msg.dataset.key);
  if (prev && prev.text !== "En cours…") { msg.textContent = prev.text; msg.className = "adm-msg" + (prev.kind ? " " + prev.kind : ""); }
  b.addEventListener("click", async () => { b.disabled = true; setMsg(msg, "En cours…"); try { await fn(msg); } finally { b.disabled = false; } });
  return { b, msg };
}

function statusCard(o) {
  const sel = h("select", {}, C.ORDER_STATUSES.map(s => h("option", { value: s, text: s, selected: s === o.status })));
  const note = h("textarea", { rows: 2, maxlength: 800, placeholder: "Message pour le client (facultatif, inclus dans l'e-mail)" });
  const live = h("input", { type: "url", placeholder: "https://… (adresse du site livré)", value: o.liveUrl || "" });
  const liveWrap = h("label", {}, "Adresse du site livré (vérifiée en HTTPS avant validation)", live);
  const toggle = () => { liveWrap.hidden = sel.value !== "Site livré"; };
  sel.addEventListener("change", toggle); toggle();
  const { b, msg } = actionButton("Changer le statut et prévenir le client", async m => {
    const r = await api("/api/order-admin", { action: "status", orderId: o.id, status: sel.value, note: note.value.trim(), liveUrl: live.value.trim() });
    if (r.ok) { note.value = ""; setMsg(m, "Statut mis à jour. " + mailNote(r.json.email, r.json.emailError), r.json.email === "sent" ? "ok" : "warn"); }
    else setMsg(m, explain(r), "err");
  });
  return h("div", { class: "adm-card" }, h("h3", { text: "Statut" }), h("div", { class: "adm-form" }, h("label", {}, "Nouveau statut", sel), liveWrap, h("label", {}, "Note", note), h("div", { class: "adm-actions" }, b), msg),
    o.adminNote ? h("p", { class: "adm-sub", style: "margin-top:8px", text: "Dernière note : " + o.adminNote }) : null);
}

function quoteCard(o) {
  const amount = h("input", { type: "number", min: "1", step: "0.01", value: o.quote ? o.quote.amount : "" });
  const cur = h("select", {}, C.CURRENCIES.map(c => h("option", { value: c, text: c, selected: o.quote && o.quote.currency === c })));
  const until = h("input", { type: "date", min: C.todayIso(), value: o.quote && o.quote.validUntil || "" });
  const desc = h("textarea", { rows: 4, maxlength: 1500, placeholder: "Contenu du devis : pages, fonctionnalités, hébergement, délai, acompte demandé…" });
  desc.value = o.quote ? o.quote.description || "" : "";
  const note = h("textarea", { rows: 2, maxlength: 800, placeholder: "Message d'accompagnement (facultatif)" });
  const { b, msg } = actionButton(o.quote ? "Envoyer un devis mis à jour" : "Envoyer le devis au client", async m => {
    const r = await api("/api/order-admin", { action: "quote", orderId: o.id, amount: Number(amount.value), currency: cur.value, description: desc.value.trim(), validUntil: until.value, note: note.value.trim() });
    if (r.ok) setMsg(m, "Devis enregistré, statut « Devis envoyé ». " + mailNote(r.json.email, r.json.emailError), r.json.email === "sent" ? "ok" : "warn");
    else setMsg(m, explain(r), "err");
  }, "primary-btn", "quote");
  const cur_ = o.quote ? h("p", { class: "adm-sub", text: "Devis actuel : " + money(o.quote.amount, o.quote.currency) + " — envoyé le " + fmt(o.quote.sentAt) + (o.quoteAccepted ? " — ACCEPTÉ par le client le " + fmt(o.quoteAcceptedAt) : " — pas encore accepté") }) : h("p", { class: "adm-sub", text: "Aucun devis envoyé." });
  return h("div", { class: "adm-card" }, h("h3", { text: "Devis" }), cur_, h("div", { class: "adm-form" }, h("div", { class: "row" }, h("label", {}, "Montant", amount), h("label", {}, "Devise", cur), h("label", {}, "Valable jusqu'au", until)), h("label", {}, "Détail", desc), h("label", {}, "Message", note), h("div", { class: "adm-actions" }, b), msg));
}

function paymentCard(o) {
  const mine = payments.filter(p => p.orderId === o.id);
  const amount = h("input", { type: "number", min: "1", step: "0.01", value: o.quote && !mine.length ? o.quote.amount : "" });
  const cur = h("select", {}, C.CURRENCIES.map(c => h("option", { value: c, text: c, selected: o.quote && o.quote.currency === c })));
  const method = h("select", {}, C.PAY_METHODS.map(m => h("option", { value: m, text: m })));
  const ref = h("input", { type: "text", maxlength: 100, placeholder: "Référence de la transaction", value: o.paymentRef || "" });
  const note = h("input", { type: "text", maxlength: 300, placeholder: "Note interne (facultatif)" });
  const { b, msg } = actionButton("Confirmer ce paiement reçu", async m => {
    if (!confirm("Confirmer que ce paiement a bien été reçu sur votre compte ? Le client sera prévenu par e-mail.")) { setMsg(m, ""); return; }
    const r = await api("/api/order-admin", { action: "payment", orderId: o.id, amount: Number(amount.value), currency: cur.value, method: method.value, reference: ref.value.trim(), note: note.value.trim() });
    if (r.ok) setMsg(m, "Paiement enregistré, statut « Paiement confirmé ». " + mailNote(r.json.email, r.json.emailError), r.json.email === "sent" ? "ok" : "warn");
    else setMsg(m, explain(r), "err");
  });
  return h("div", { class: "adm-card" }, h("h3", { text: "Paiements" }),
    o.paymentRef && !mine.length ? h("p", { class: "adm-msg warn", text: "Référence indiquée par le client : " + o.paymentRef + " — vérifiez la transaction sur votre compte avant de confirmer." }) : null,
    mine.length ? h("div", { class: "adm-table-wrap" }, h("table", { class: "adm-table" }, h("thead", {}, h("tr", {}, ["Date", "Montant", "Moyen", "Référence"].map(x => h("th", { text: x })))),
      h("tbody", {}, mine.map(p => h("tr", {}, h("td", { text: fmt(p.confirmedAt) }), h("td", { text: money(p.amount, p.currency) }), h("td", { text: p.method || "" }), h("td", { class: "adm-mono", text: p.reference || "" })))))) : h("p", { class: "adm-sub", text: "Aucun paiement confirmé." }),
    h("div", { class: "adm-form", style: "margin-top:12px" }, h("div", { class: "row" }, h("label", {}, "Montant reçu", amount), h("label", {}, "Devise", cur), h("label", {}, "Moyen", method)), h("label", {}, "Référence", ref), h("label", {}, "Note", note), h("div", { class: "adm-actions" }, b), msg),
    h("p", { class: "adm-sub", style: "margin-top:8px", text: "Aucun paiement n'est encaissé par ce site : vous confirmez ici un paiement reçu par mobile money ou virement, après vérification." }));
}

function renderVerification(list) {
  if (!Array.isArray(list) || !list.length) return null;
  return h("div", {}, h("p", { class: "adm-msg warn", text: "Vérification de propriété demandée par Vercel :" }), list.map(v => h("p", { class: "adm-mono", text: [v.type, v.domain, v.value].filter(Boolean).join("  ") })));
}

function domainCard(o) {
  const sub = o.subdomain ? o.subdomain + "." + baseDomain() : "";
  const box = h("div", { class: "adm-card" }, h("h3", { text: "Domaines et déploiement" }));
  const kv = h("dl", { class: "adm-kv" });
  kv.append(h("dt", { text: "Sous-domaine demandé" }), h("dd", { class: "adm-mono", text: sub ? sub + " (" + ({ reserved: "réservé", taken: "déjà pris : à remplacer", released: "libéré" }[o.subdomainStatus] || "non réservé") + ")" : "—" }),
    h("dt", { text: "Domaine personnel" }), h("dd", { class: "adm-mono", text: o.customDomain || "—" }),
    h("dt", { text: "Dernier contrôle" }), h("dd", { text: o.site ? (o.site.domain + " — Vercel : " + (o.site.verified ? "vérifié" : "à vérifier") + " — HTTPS : " + (o.site.httpsOk ? "répond (code " + o.site.httpStatus + ")" : "ne répond pas" + (o.site.lastError ? " (" + o.site.lastError + ")" : "")) + " — " + fmt(o.site.lastCheckAt)) : "Jamais vérifié" }),
    h("dt", { text: "Site livré" }), h("dd", { text: o.liveUrl && o.liveVerifiedAt ? o.liveUrl + " (vérifié le " + fmt(o.liveVerifiedAt) + ")" : "Pas encore livré" }));
  box.append(kv);
  const out = h("div", {});
  const run = (action, kind) => async m => {
    const projectId = pid.value.trim();
    const r = await api("/api/domains", { action, orderId: o.id, kind, projectId: projectId || undefined });
    out.textContent = "";
    if (!r.ok) { setMsg(m, explain(r), "err"); return; }
    const j = r.json;
    if (j.ok === false) { setMsg(m, j.message || "Opération impossible.", "warn"); return; }
    setMsg(m, j.domain + " — Vercel : " + (j.verified ? "vérifié" : "NON vérifié") + (j.misconfigured ? " — DNS mal configuré" : "") + " — HTTPS : " + (j.httpsOk ? "le site répond (code " + j.httpStatus + ")" : "le site ne répond pas" + (j.liveError ? " (" + j.liveError + ")" : "")), j.httpsOk ? "ok" : "warn");
    const v = renderVerification(j.verification); if (v) out.append(v);
    if (j.dnsHint) out.append(h("p", { class: "adm-sub", text: j.dnsHint }));
  };
  const pid = h("input", { type: "text", maxlength: 100, placeholder: "ID du projet Vercel du site client (facultatif)" });
  box.append(h("div", { class: "adm-form", style: "margin-top:10px" }, h("label", {}, "Projet Vercel cible (vide = projet par défaut)", pid)));
  const acts = h("div", { class: "adm-actions", style: "margin-top:10px" });
  const msgs = [];
  const add = (label, fn, cls) => { const x = actionButton(label, fn, cls || "mini-btn"); acts.append(x.b); msgs.push(x.msg); };
  if (o.subdomain) { add("Rattacher le sous-domaine", run("attach", "subdomain")); add("Vérifier le sous-domaine", run("status", "subdomain")); }
  if (o.customDomain) { add("Rattacher le domaine personnel", run("attach", "custom")); add("Vérifier le domaine personnel", run("status", "custom")); }
  if (o.subdomain && o.subdomainStatus === "reserved") add("Libérer le sous-domaine", async m => {
    if (!confirm("Libérer « " + o.subdomain + " » ? Le nom redeviendra disponible pour d'autres clients.")) { setMsg(m, ""); return; }
    const r = await api("/api/order-admin", { action: "release-subdomain", orderId: o.id }); setMsg(m, r.ok ? "Sous-domaine libéré." : explain(r), r.ok ? "ok" : "err");
  });
  box.append(acts, ...msgs, out,
    h("p", { class: "adm-sub", style: "margin-top:8px", text: "« Rattacher » ajoute réellement le domaine au projet Vercel (HTTPS géré par Vercel dès que le DNS est correct). Rien n'est annoncé au client avant le passage au statut « Site livré », qui exige un contrôle HTTPS réussi." }));
  return box;
}

function mailCard(o) {
  const st = o.emailState || {};
  const label = { sent: "envoyé", failed: "ÉCHEC", not_configured: "non configuré", skipped: "non envoyé", withheld: "retenu (vérification)" };
  const { b, msg } = actionButton("Renvoyer les e-mails de création", async m => {
    const r = await api("/api/order-admin", { action: "resend", orderId: o.id });
    if (r.ok) setMsg(m, "Administrateur : " + (label[r.json.email.admin] || r.json.email.admin) + " — Client : " + (label[r.json.email.client] || r.json.email.client), r.json.email.admin === "sent" && r.json.email.client === "sent" ? "ok" : "warn");
    else setMsg(m, explain(r), "err");
  }, "mini-btn");
  return h("div", { class: "adm-card" }, h("h3", { text: "Notifications e-mail" }),
    h("p", { class: "adm-sub", text: st.at ? "Dernière tentative (" + fmt(st.at) + ") — administrateur : " + (label[st.admin] || st.admin) + " · client : " + (label[st.client] || st.client) : "Aucune tentative enregistrée pour cette commande." }),
    h("div", { class: "adm-actions" }, b), msg);
}

function answersCard(o) {
  const kv = h("dl", { class: "adm-kv" });
  let section = "";
  C.ORDER_FIELDS.forEach(f => {
    const v = C.formatValue(f.key, o[f.key]);
    if (!v) return;
    if (f.section !== section) { section = f.section; kv.append(h("h4", { text: section })); }
    kv.append(h("dt", { text: f.label }), h("dd", { text: v }));
  });
  if (typeof o.logoData === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(o.logoData)) kv.append(h("dt", { text: "Logo envoyé" }), h("dd", {}, h("img", { class: "adm-logo", src: o.logoData, alt: "Logo du client" })));
  kv.append(h("h4", { text: "Autres" }), h("dt", { text: "Compte" }), h("dd", { text: (o.authEmail || "") + " (uid " + (o.uid || "") + ")" }), h("dt", { text: "Langue" }), h("dd", { text: o.lang || "" }));
  return h("div", { class: "adm-card" }, h("h3", { text: "Réponses complètes du client" }), kv);
}

function historyCard(o) {
  const ev = events.get(o.id);
  const ul = h("ul", { class: "wz-timeline" });
  if (ev === undefined) ul.append(h("li", { text: "Chargement…" }));
  else if (ev === null) ul.append(h("li", { text: "Historique illisible (règles Firestore ?)." }));
  else if (!ev.length) ul.append(h("li", { text: "Aucun changement enregistré." }));
  else ev.forEach(e => ul.append(h("li", {}, h("strong", { text: (e.kind ? e.kind + " · " : "") + (e.status || "") }), " ", h("small", { text: fmt(e.at) + (e.by ? " · " + e.by : "") }), e.note ? h("p", { text: e.note }) : null)));
  return h("div", { class: "adm-card" }, h("h3", { text: "Historique" }), ul);
}

// ------------------------------------------------------------------ clients
let usersLoading = false;
async function loadUsers() {
  if (usersLoading) return;
  usersLoading = true;
  try { const snap = await fb.getDocs(fb.collection(db, "users")); users = snap.docs.map(d => ({ uid: d.id, ...d.data() })); }
  catch (e) { users = []; toast("Lecture impossible", "Liste des membres : vérifiez les règles Firestore."); }
  usersLoading = false;
  if (tab === "clients") renderClients();
}
function renderClients() {
  const p = panels.clients; p.textContent = "";
  if (users === null) { loadUsers(); }
  const map = new Map();
  (users || []).forEach(u => map.set(u.uid, { uid: u.uid, name: u.displayName || "", email: u.email || "", whatsapp: u.whatsapp || "", place: [u.city, u.nationality].filter(Boolean).join(" · "), n: 0, paid: {}, last: null }));
  orders.forEach(o => {
    const c = map.get(o.uid) || { uid: o.uid, name: o.contactName || "", email: o.contactEmail || o.authEmail || "", whatsapp: o.whatsapp || "", place: [o.city, o.country].filter(Boolean).join(", "), n: 0, paid: {}, last: null };
    c.n++; const d = toDate(o.createdAt); if (d && (!c.last || d > c.last)) c.last = d;
    if (o.whatsapp) c.whatsapp = o.whatsapp;
    map.set(o.uid, c);
  });
  payments.forEach(pay => { const c = map.get(pay.uid); if (c) c.paid[pay.currency] = (c.paid[pay.currency] || 0) + Number(pay.amount || 0); });
  const list = [...map.values()].sort((a, b) => b.n - a.n || String(a.name).localeCompare(String(b.name)));
  p.append(h("h2", { text: "Clients" }), h("p", { class: "adm-sub", text: list.length + " membre(s) et clients (profils inscrits + commandes)." }));
  if (!list.length) { p.append(h("div", { class: "adm-empty", text: "Aucun client pour le moment." })); return; }
  p.append(h("div", { class: "adm-table-wrap" }, h("table", { class: "adm-table" }, h("thead", {}, h("tr", {}, ["Client", "Contact", "Lieu", "Commandes", "Payé", ""].map(x => h("th", { text: x })))),
    h("tbody", {}, list.map(c => h("tr", {},
      h("td", {}, h("strong", { text: c.name || "Sans nom" }), h("small", { text: c.email })),
      h("td", {}, /^\+?[0-9 ()-]{6,20}$/.test(c.whatsapp) ? h("a", { href: "https://wa.me/" + c.whatsapp.replace(/\D/g, ""), target: "_blank", rel: "noopener noreferrer", text: c.whatsapp }) : (c.whatsapp || "—")),
      h("td", { text: c.place || "—" }),
      h("td", { text: c.n ? c.n + (c.last ? " (dernière : " + c.last.toLocaleDateString("fr-FR") + ")" : "") : "0" }),
      h("td", { text: Object.keys(c.paid).length ? Object.entries(c.paid).map(([cu, n]) => money(n, cu)).join(" · ") : "—" }),
      h("td", {}, c.n ? h("button", { type: "button", class: "mini-btn", text: "Voir les commandes", onclick: () => { orderSearch.value = c.email; orderFilter.value = ""; showTab("orders"); } }) : null)))))));
}

// ------------------------------------------------------------------ paiements
function renderPayments() {
  const p = panels.payments; p.textContent = "";
  const totals = {}; payments.forEach(x => { totals[x.currency] = (totals[x.currency] || 0) + Number(x.amount || 0); });
  const pending = orders.filter(o => o.paymentRef && statusIdx(o.status) < statusIdx("Paiement confirmé"));
  p.append(h("h2", { text: "Paiements" }), h("p", { class: "adm-sub", text: "Paiements confirmés manuellement après vérification (mobile money, virement…). Total : " + (Object.keys(totals).length ? Object.entries(totals).map(([c, n]) => money(n, c)).join(" · ") : "0") }));
  if (pending.length) {
    p.append(h("div", { class: "adm-card", style: "margin-bottom:16px" }, h("h3", { text: "Références de paiement à vérifier" }), pending.map(o => h("p", { class: "adm-msg warn" }, o.id + " — " + (o.siteName || "") + " — réf. « " + o.paymentRef + " » ", h("button", { type: "button", class: "mini-btn", text: "Ouvrir", onclick: () => { selectedId = o.id; detailFp = ""; showTab("orders"); } })))));
  }
  if (!payments.length) { p.append(h("div", { class: "adm-empty", text: "Aucun paiement confirmé pour le moment." })); return; }
  p.append(h("div", { class: "adm-table-wrap" }, h("table", { class: "adm-table" }, h("thead", {}, h("tr", {}, ["Date", "Commande", "Client", "Montant", "Moyen", "Référence", "Confirmé par"].map(x => h("th", { text: x })))),
    h("tbody", {}, payments.map(x => h("tr", {}, h("td", { text: fmt(x.confirmedAt) }),
      h("td", {}, h("a", { href: "#", text: x.orderId, onclick: e => { e.preventDefault(); selectedId = x.orderId; detailFp = ""; showTab("orders"); } })),
      h("td", { text: x.clientEmail || "" }), h("td", { text: money(x.amount, x.currency) }), h("td", { text: x.method || "" }), h("td", { class: "adm-mono", text: x.reference || "" }), h("td", { text: x.confirmedBy || "" })))))));
}

// ------------------------------------------------------------------ sites
function renderSites() {
  const p = panels.sites; p.textContent = "";
  const list = orders.filter(o => o.subdomain || o.customDomain || o.liveUrl);
  p.append(h("h2", { text: "Sites & domaines" }), h("p", { class: "adm-sub", text: "Sous-domaines réservés, domaines personnels et sites livrés. Un site n'est « en ligne » que si le dernier contrôle HTTPS a réussi." }));
  if (!list.length) { p.append(h("div", { class: "adm-empty", text: "Aucun site pour le moment." })); return; }
  p.append(h("div", { class: "adm-table-wrap" }, h("table", { class: "adm-table" }, h("thead", {}, h("tr", {}, ["Site", "Adresse", "Réservation", "Dernier contrôle", "Livraison", ""].map(x => h("th", { text: x })))),
    h("tbody", {}, list.map(o => h("tr", {},
      h("td", {}, h("strong", { text: o.siteName || "" }), h("small", { text: o.id })),
      h("td", { class: "adm-mono" }, o.subdomain ? o.subdomain + "." + baseDomain() : "", o.customDomain ? h("small", { text: o.customDomain }) : null),
      h("td", { text: o.subdomain ? ({ reserved: "réservé", taken: "pris par un autre", released: "libéré" }[o.subdomainStatus] || "en attente") : "—" }),
      h("td", {}, o.site ? [h("span", { class: o.site.httpsOk ? "ok-badge" : "ko-badge", text: o.site.httpsOk ? "HTTPS OK" : "ne répond pas" }), h("small", { text: fmt(o.site.lastCheckAt) })] : h("span", { class: "na-badge", text: "jamais vérifié" })),
      h("td", {}, o.status === "Site livré" && o.liveUrl && /^https:\/\//.test(o.liveUrl) ? h("a", { href: o.liveUrl, target: "_blank", rel: "noopener noreferrer", text: "Livré ↗" }) : h("span", { class: "na-badge", text: o.status || "" })),
      h("td", {}, h("button", { type: "button", class: "mini-btn", text: "Ouvrir", onclick: () => { selectedId = o.id; detailFp = ""; showTab("orders"); } }))))))));
}

// ------------------------------------------------------------------ services & tarifs
function serviceRow(s, isNew) {
  const icon = h("input", { type: "text", maxlength: 8, value: s.icon || "🌐", "aria-label": "Icône" });
  const name = h("input", { type: "text", maxlength: 80, value: s.name || "", placeholder: "Nom du service", "aria-label": "Nom" });
  const desc = h("input", { type: "text", maxlength: 400, value: s.description || "", placeholder: "Description", "aria-label": "Description" });
  const price = h("input", { type: "text", maxlength: 40, value: s.price || "", placeholder: "Prix (ex. 150 USD) — vide = sur devis", "aria-label": "Prix" });
  const delay = h("input", { type: "text", maxlength: 40, value: s.delay || "", placeholder: "Délai (ex. 2 jours)", "aria-label": "Délai" });
  const order = h("input", { type: "number", value: String(s.order == null ? services.length + 1 : s.order), "aria-label": "Ordre" });
  const from = h("input", { type: "checkbox", checked: s.from !== false });
  const active = h("input", { type: "checkbox", checked: s.active !== false });
  const msg = h("p", { class: "adm-msg" });
  const save = h("button", { type: "button", class: "mini-btn", text: isNew ? "Ajouter" : "Enregistrer", onclick: async () => {
    const data = { icon: icon.value.trim() || "🌐", name: name.value.trim(), description: desc.value.trim(), price: price.value.trim(), from: from.checked, delay: delay.value.trim(), order: Number(order.value) || 0, active: active.checked };
    if (data.name.length < 2) { setMsg(msg, "Indiquez le nom du service.", "err"); return; }
    try {
      if (isNew) { await fb.addDoc(fb.collection(db, "services"), data); toast("Service ajouté", data.name, "success"); }
      else { await fb.setDoc(fb.doc(db, "services", s.id), data); setMsg(msg, "Enregistré. Visible sur le site et pour l'assistant.", "ok"); toast("Service enregistré", data.name, "success"); }
    } catch (e) { setMsg(msg, "Enregistrement refusé : vérifiez les règles Firestore publiées.", "err"); }
  } });
  const del = isNew ? null : h("button", { type: "button", class: "mini-btn danger", text: "Supprimer", onclick: async () => {
    if (!confirm("Supprimer « " + s.name + " » ?")) return;
    try { await fb.deleteDoc(fb.doc(db, "services", s.id)); } catch (e) { setMsg(msg, "Suppression impossible.", "err"); }
  } });
  return h("div", { class: "adm-edit" }, icon, name, desc, price, delay, order,
    h("div", {}, h("label", { class: "chk" }, from, "« À partir de »"), h("label", { class: "chk" }, active, "Visible")),
    h("div", { class: "adm-actions" }, save, del, msg));
}
function renderServices() {
  const p = panels.services; p.textContent = "";
  p.append(h("h2", { text: "Services & tarifs" }),
    h("p", { class: "adm-sub", text: "Ces offres s'affichent sur le site (section Offres) et alimentent Glory Assistant. Un prix vide s'affiche « Prix communiqué sur devis » : aucun prix n'est inventé. Gardez les prix identiques à la page Tarifs." }));
  if (!services.length) {
    const msg = h("p", { class: "adm-msg" });
    p.append(h("div", { class: "adm-empty" }, h("p", { text: "Aucune offre n'est encore gérée ici : le site utilise la liste du fichier services-config.js." }),
      h("button", { type: "button", class: "primary-btn", style: "margin-top:10px;border:0;cursor:pointer;font-family:inherit", text: "Importer les offres actuelles du site pour les modifier", onclick: async () => {
        try { for (let i = 0; i < DEFAULT_SERVICES.length; i++) { const s = DEFAULT_SERVICES[i]; await fb.setDoc(fb.doc(db, "services", s.id), { icon: s.icon || "🌐", name: s.name, description: s.description || "", price: s.price || "", from: s.from !== false, delay: s.delay || "", order: i + 1, active: true }); } setMsg(msg, "Offres importées.", "ok"); }
        catch (e) { setMsg(msg, "Import refusé : vérifiez les règles Firestore publiées.", "err"); }
      } }), msg));
  }
  p.append(h("div", { class: "adm-sub", text: "Icône · Nom · Description · Prix · Délai · Ordre" }));
  services.forEach(s => p.append(serviceRow(s, false)));
  p.append(h("h3", { style: "margin:18px 0 8px", text: "Ajouter un service" }), serviceRow({}, true));
}

// ------------------------------------------------------------------ demandes de devis (autres services)
function renderQuotes() {
  const p = panels.quotes; p.textContent = "";
  p.append(h("h2", { text: "Demandes de devis et commandes (autres services)" }), h("p", { class: "adm-sub", text: "Demandes envoyées depuis la section Offres (graphisme, marketing, documents…). Le client voit le statut et votre note dans « Mes commandes »." }));
  if (!legacy.length) { p.append(h("div", { class: "adm-empty", text: "Aucune demande pour le moment." })); return; }
  legacy.forEach(o => {
    const sel = h("select", { class: "mini-select" }, LEGACY_STATUSES.map(s => h("option", { value: s, text: s, selected: (o.status || "nouveau") === s })));
    const note = h("textarea", { rows: 2, maxlength: 500, placeholder: "Note pour le client" }); note.value = o.adminNote || "";
    const msg = h("p", { class: "adm-msg" });
    const save = h("button", { type: "button", class: "mini-btn", text: "Enregistrer", onclick: async () => {
      try { await fb.updateDoc(fb.doc(db, "orders", o.id), { status: sel.value, adminNote: note.value.trim().slice(0, 500) }); setMsg(msg, "Mis à jour.", "ok"); }
      catch (e) { setMsg(msg, "Mise à jour impossible : vérifiez les règles Firestore.", "err"); }
    } });
    p.append(h("div", { class: "adm-card", style: "margin-bottom:10px" },
      h("div", { class: "adm-detail-head" }, h("h3", { text: (o.serviceName || "Service") + " — " + (o.type === "commande" ? "Commande" : "Demande de devis") }), h("span", { class: "status-badge", text: o.status || "nouveau" })),
      h("p", { class: "adm-sub", style: "margin:6px 0", text: o.details || "" }),
      h("p", { class: "adm-sub", style: "margin:0 0 8px", text: (o.name || "Client") + " · " + (o.email || "") + " · " + (o.phone || "") + " · " + (o.payment || "") + (o.budget ? " · Budget : " + o.budget : "") + " · " + fmt(o.createdAt) }),
      h("div", { class: "adm-form" }, h("div", { class: "adm-actions" }, sel, save), note, msg)));
  });
}

// ------------------------------------------------------------------ connexion
function isAdmin(u) { return !!(u && u.emailVerified && u.email && u.email.toLowerCase() === ADMIN_EMAIL); }

function showGate(text) { $("admGate").hidden = false; $("admApp").hidden = true; if (text) gateText.textContent = text; }

async function boot() {
  try { await loadFirebase(); }
  catch (e) { gate(e.message === "config" ? "Firebase n'est pas configuré (firebase-config.js)." : "Impossible de charger Firebase. Vérifiez votre connexion.", "error"); return; }

  $("admGoogle").addEventListener("click", async () => {
    gate("");
    const provider = new fb.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try { await fb.signInWithPopup(auth, provider); }
    catch (e) {
      if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) { try { await fb.signInWithRedirect(auth, provider); return; } catch (e2) { e = e2; } }
      if (e && e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") gate(e.code === "auth/unauthorized-domain" ? "Domaine non autorisé dans Firebase (Authentication > Paramètres > Domaines autorisés)." : "Connexion impossible. Réessayez.", "error");
    }
  });
  $("admSignOut").addEventListener("click", () => fb.signOut(auth));

  fb.onAuthStateChanged(auth, user => {
    const chip = $("admUser"), out = $("admSignOut");
    if (!user) { stopData(); chip.hidden = true; out.hidden = true; showGate("Connectez-vous avec le compte Google administrateur de GLORY TSL GROUP."); return; }
    chip.hidden = false; chip.textContent = user.email || ""; out.hidden = false;
    if (!isAdmin(user)) { stopData(); showGate("Ce compte (" + (user.email || "") + ") n'est pas autorisé. Déconnectez-vous et utilisez le compte administrateur avec une adresse vérifiée."); return; }
    $("admGate").hidden = true; $("admApp").hidden = false;
    gate("");
    buildShell();
    startData();
  });
}
boot();
