// GLORY TSL GROUP - Suivi des commandes de sites web (côté client) : statut, devis, paiement, historique, lien du site livré.
import { getFirebase, openModal, toast } from "./auth.js";
import { ORDER_STATUSES, DELAY_MESSAGE } from "./site-config.js";

const $ = id => document.getElementById(id);
const t = s => (window.gloryI18n ? window.gloryI18n.t(s) : s);

function h(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  kids.flat().forEach(c => { if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return n;
}
const toDate = v => (v && typeof v.toDate === "function" ? v.toDate() : v instanceof Date ? v : null);
function fmt(v) {
  const d = toDate(v); if (!d) return "";
  const l = (window.gloryI18n && window.gloryI18n.lang()) || "fr";
  return d.toLocaleString(l === "en" ? "en-GB" : l === "sw" ? "sw" : "fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
const money = q => Number(q.amount).toLocaleString("fr-FR") + " " + q.currency;

const modal = $("siteTrackModal");
const list = $("siteTrackList");
let user = null, unsub = null, orders = [], known = new Map(), ready = false;
const open = new Set();            // historiques dépliés
const eventsCache = new Map();     // orderId -> événements

function stop() { if (unsub) try { unsub(); } catch (e) {} unsub = null; orders = []; known = new Map(); ready = false; open.clear(); eventsCache.clear(); }

function start() {
  const { db, fb } = getFirebase();
  if (!db || !fb.onSnapshot) return;
  unsub = fb.onSnapshot(fb.query(fb.collection(db, "siteOrders"), fb.where("uid", "==", user.uid)), snap => {
    const l = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    l.sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));
    if (ready) l.forEach(o => {
      const prev = known.get(o.id);
      if (prev && prev !== o.status) { toast("Mise à jour de votre commande", "#" + o.id + " · " + t(o.status), "success"); eventsCache.delete(o.id); }
    });
    known = new Map(l.map(o => [o.id, o.status]));
    ready = true; orders = l;
    if (modal && !modal.hidden) render();
  }, err => console.warn("Suivi des commandes indisponible", err && err.code));
}

async function api(orderId, event) {
  try {
    const { auth } = getFirebase();
    const token = await auth.currentUser.getIdToken();
    await fetch("/api/order-created", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ orderId, event }) });
  } catch (e) { /* la notification admin est secondaire : l'action est déjà enregistrée */ }
}

async function acceptQuote(o) {
  if (!confirm(t("Accepter ce devis ? Cela ne déclenche aucun paiement automatique."))) return;
  const { db, fb } = getFirebase();
  try {
    await fb.updateDoc(fb.doc(db, "siteOrders", o.id), { quoteAccepted: true, quoteAcceptedAt: fb.serverTimestamp() });
    toast("Devis accepté", "#" + o.id, "success");
    api(o.id, "quote-accepted");
  } catch (e) { toast("Action impossible", "Réessayez dans un instant."); }
}

async function saveRef(o, input) {
  const v = input.value.trim();
  if (v.length < 3 || v.length > 100) { toast("Référence invalide", "Indiquez la référence de la transaction (3 à 100 caractères)."); return; }
  const { db, fb } = getFirebase();
  try {
    await fb.updateDoc(fb.doc(db, "siteOrders", o.id), { paymentRef: v });
    toast("Référence enregistrée", "Notre équipe va vérifier le paiement avant de le confirmer.", "success");
    api(o.id, "payment-ref");
  } catch (e) { toast("Action impossible", "Réessayez dans un instant."); }
}

async function loadEvents(o) {
  const { db, fb } = getFirebase();
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(db, "siteOrders", o.id, "events"), fb.orderBy("at", "desc")));
    eventsCache.set(o.id, snap.docs.map(d => d.data()));
  } catch (e) { eventsCache.set(o.id, []); }
  render();
}

function card(o) {
  const idx = ORDER_STATUSES.indexOf(o.status);
  const box = h("li", { class: "inbox-item site-order" });
  box.append(h("div", { class: "order-head" }, h("h4", { text: o.siteName || "Site web" }), h("span", { class: "status-badge", text: o.status || "Nouvelle demande" })));
  box.append(h("time", { "data-no-i18n": "", text: "#" + o.id + " · " + fmt(o.createdAt) }));

  const steps = h("ol", { class: "wz-steps", "aria-label": t("Avancement") });
  ORDER_STATUSES.forEach((s, i) => steps.append(h("li", { class: i < idx ? "done" : i === idx ? "current" : "", "aria-current": i === idx ? "step" : null }, h("span", { text: s }))));
  box.append(steps);

  if (o.adminNote) box.append(h("div", { class: "admin-note" }, h("strong", { text: "Note de l'équipe" }), h("p", { text: o.adminNote })));

  if (o.quote) {
    const q = h("div", { class: "quote-box" }, h("strong", { text: "Devis : " + money(o.quote) }), h("p", { text: o.quote.description || "" }));
    if (o.quote.validUntil) q.append(h("small", { text: t("Valable jusqu'au") + " " + o.quote.validUntil }));
    if (o.quoteAccepted) q.append(h("p", { class: "quote-ok", text: t("Devis accepté") + " " + fmt(o.quoteAcceptedAt) + "." }));
    else if (o.status === "Devis envoyé") q.append(h("button", { type: "button", class: "primary-btn", text: "Accepter le devis", onclick: () => acceptQuote(o) }));
    box.append(q);

    if (o.quoteAccepted && ORDER_STATUSES.indexOf(o.status) < ORDER_STATUSES.indexOf("Paiement confirmé")) {
      const ref = h("input", { type: "text", maxlength: 100, placeholder: t("Référence de la transaction"), value: o.paymentRef || "" });
      box.append(h("div", { class: "quote-box" },
        h("strong", { text: "Paiement" }),
        h("p", {}, t("Payez uniquement sur les numéros officiels indiqués sur la page"), " ", h("a", { href: "paiement.html", target: "_blank", rel: "noopener", text: t("Modalités de paiement") }), ", ", t("puis indiquez la référence de la transaction. Le statut passe à « Paiement confirmé » après vérification par notre équipe.")),
        h("div", { class: "wz-subrow" }, ref, h("button", { type: "button", class: "ghost-btn", text: "Enregistrer la référence", onclick: () => saveRef(o, ref) }))));
    }
  }

  if (o.status === "Site livré" && typeof o.liveUrl === "string" && /^https:\/\//.test(o.liveUrl)) {
    box.append(h("div", { class: "quote-box live" }, h("strong", { text: "Votre site est en ligne" }),
      h("p", {}, h("a", { href: o.liveUrl, target: "_blank", rel: "noopener noreferrer", "data-no-i18n": "", text: o.liveUrl }))));
  } else if (o.subdomain && o.subdomainStatus === "reserved") {
    box.append(h("small", { class: "wz-hint", "data-no-i18n": "", text: t("Sous-domaine réservé") + " : " + o.subdomain + " — " + t("non publié tant que le déploiement n'est pas effectué.") }));
  }
  if (idx < ORDER_STATUSES.indexOf("Site livré")) box.append(h("small", { class: "wz-hint", text: DELAY_MESSAGE }));

  const isOpen = open.has(o.id);
  box.append(h("button", { type: "button", class: "mini-btn", text: isOpen ? "Masquer l'historique" : "Voir l'historique", onclick: () => {
    if (isOpen) open.delete(o.id); else { open.add(o.id); if (!eventsCache.has(o.id)) { loadEvents(o); } }
    render();
  } }));
  if (isOpen) {
    const evs = eventsCache.get(o.id);
    const ul = h("ul", { class: "wz-timeline" });
    if (!evs) ul.append(h("li", { text: t("Chargement…") }));
    else if (!evs.length) ul.append(h("li", { text: t("Aucun changement pour le moment.") }));
    else evs.forEach(e => ul.append(h("li", {}, h("strong", { text: e.status || "" }), " ", h("small", { text: fmt(e.at) }), e.note ? h("p", { text: e.note }) : null)));
    box.append(ul);
  }
  return box;
}

function render() {
  list.textContent = "";
  if (!orders.length) { list.append(h("li", { class: "inbox-empty", text: "Aucune commande de site web pour le moment." })); return; }
  orders.forEach(o => list.append(card(o)));
}

function show() {
  if (!user) { window.dispatchEvent(new CustomEvent("glory-open-auth")); return; }
  render(); openModal(modal);
}

if (modal && list) {
  const btn = $("siteOrdersBtn"); if (btn) btn.addEventListener("click", show);
  document.querySelectorAll("[data-open-tracking]").forEach(b => b.addEventListener("click", show));
  window.addEventListener("glory-open-tracking", show);
  window.addEventListener("glory-auth", e => {
    const next = e.detail; const was = user ? user.uid : null; user = next;
    const dash = $("adminDashLink"); if (dash) dash.hidden = !(user && user.isAdmin);
    if (!user) { stop(); return; }
    if (was !== user.uid) { stop(); start(); }
  });
  if (window.gloryUser) { user = window.gloryUser; start(); const dash = $("adminDashLink"); if (dash) dash.hidden = !user.isAdmin; }
}
