// GLORY TSL GROUP - Offres, devis, commandes, suivi de commande et bouton WhatsApp
import { getFirebase, openModal, closeModals, setStatus, toast } from "./auth.js";
import { SERVICES, WHATSAPP_NUMBER, ORDER_STATUSES, PAYMENT_METHODS } from "./services-config.js";

const $ = id => document.getElementById(id);
const t = s => (window.gloryI18n ? window.gloryI18n.t(s) : s);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function locale() {
  const l = (window.gloryI18n && window.gloryI18n.lang()) || "fr";
  return l === "en" ? "en-GB" : l === "sw" ? "sw" : "fr-FR";
}

function toDate(value) {
  if (value && typeof value.toDate === "function") return value.toDate();
  return value instanceof Date ? value : new Date();
}

function formatDate(value) {
  return toDate(value).toLocaleString(locale(), {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

const GENERATOR_LABELS = {
  "sites-web": "Créer mon site",
  "creation-graphique": "Créer ma création",
  "marketing-digital": "Créer mon plan",
  "services-informatiques": "Créer ma page de services",
  "documents-pro": "Créer mon document",
  "conseils-numeriques": "Créer mon guide"
};

function goCreate(serviceId) {
  const url = "creer.html?service=" + encodeURIComponent(serviceId);
  if (user) { location.href = url; return; }
  try { sessionStorage.setItem("glory-after-login", JSON.stringify({ url, at: Date.now() })); } catch (e) { /* ignoré */ }

  // Connexion encore en cours de vérification : on attend avant de demander quoi que ce soit
  if (!window.gloryAuthReady) {
    window.addEventListener("glory-auth-ready", () => {
      if (!window.gloryUser) {
        toast("Connexion requise", t("Connectez-vous pour créer votre page."));
        window.dispatchEvent(new CustomEvent("glory-open-auth"));
      }
    }, { once: true });
    return;
  }
  toast("Connexion requise", t("Connectez-vous pour créer votre page."));
  window.dispatchEvent(new CustomEvent("glory-open-auth"));
}

function afterLoginRedirect() {
  try {
    const raw = sessionStorage.getItem("glory-after-login");
    if (!raw) return;
    sessionStorage.removeItem("glory-after-login");
    const d = JSON.parse(raw);
    if (d && d.url && Date.now() - d.at < 5 * 60 * 1000) location.href = d.url;
  } catch (e) { /* ignoré */ }
}

const ref = id => String(id).slice(0, 6).toUpperCase();
const typeLabel = type => (type === "devis" ? "Demande de devis" : "Commande");

let user = null;
let pending = null; // demande en attente de connexion

// ================================================================ OFFRES
const grid = $("offersGrid");

function renderOffers() {
  if (!grid) return;
  grid.textContent = "";

  SERVICES.forEach(s => {
    const card = el("article", "offer-card");
    card.appendChild(el("div", "offer-icon", s.icon));
    card.appendChild(el("h3", "", s.name));
    card.appendChild(el("p", "", s.description));

    const meta = el("ul", "offer-meta");

    const price = el("li");
    price.appendChild(el("span", "", "Prix"));
    const priceValue = el("strong");
    if (s.price) {
      if (s.from) { priceValue.appendChild(el("span", "from", "À partir de")); priceValue.appendChild(document.createTextNode(" ")); }
      priceValue.appendChild(document.createTextNode(s.price));
    } else {
      priceValue.className = "tbd";
      priceValue.textContent = "Prix communiqué sur devis";
    }
    price.appendChild(priceValue);

    const delay = el("li");
    delay.appendChild(el("span", "", "Délai"));
    const delayValue = el("strong");
    if (s.delay) delayValue.textContent = s.delay;
    else { delayValue.className = "tbd"; delayValue.textContent = "Délai communiqué sur devis"; }
    delay.appendChild(delayValue);

    meta.append(price, delay);
    card.appendChild(meta);

    const actions = el("div", "offer-actions");
    const create = el("button", "primary-btn", GENERATOR_LABELS[s.id] || "Créer ma page");
    create.type = "button";
    create.addEventListener("click", () => goCreate(s.id));
    const quote = el("button", "ghost-btn", "Demander un devis");
    quote.type = "button";
    quote.addEventListener("click", () => openOrder(s.id, "devis"));
    const order = el("button", "ghost-btn", "Commander");
    order.type = "button";
    order.addEventListener("click", () => openOrder(s.id, "commande"));
    actions.append(create, quote, order);
    card.appendChild(actions);

    grid.appendChild(card);
  });
}

// ================================================================ WHATSAPP
const waBtn = $("waBtn");

function updateWhatsapp() {
  if (!waBtn) return;
  const number = String(WHATSAPP_NUMBER || "").replace(/\D/g, "");
  if (!number) { waBtn.hidden = true; return; }
  waBtn.hidden = false;
  waBtn.href = "https://wa.me/" + number + "?text=" +
    encodeURIComponent(t("Bonjour GLORY TSL GROUP, j'ai une question sur vos services."));
}
window.addEventListener("glory-lang", updateWhatsapp);

// ================================================================ FORMULAIRE DE DEMANDE
const orderModal = $("orderModal");
const orderForm = $("orderForm");
const orderService = $("orderService");
const orderType = $("orderType");
const orderPayment = $("orderPayment");
const orderStatus = $("orderStatus");

function fillSelects() {
  if (!orderService || !orderPayment) return;
  SERVICES.forEach(s => {
    const o = el("option", "", s.name);
    o.value = s.id;
    orderService.appendChild(o);
  });
  PAYMENT_METHODS.forEach(m => {
    const o = el("option", "", m);
    o.value = m;
    orderPayment.appendChild(o);
  });
}

function openOrder(serviceId, type) {
  if (!user) {
    pending = { serviceId, type };
    toast("Connexion requise", t("Connectez-vous pour envoyer votre demande."));
    window.dispatchEvent(new CustomEvent("glory-open-auth"));
    return;
  }
  pending = null;
  orderService.value = serviceId;
  orderType.value = type;
  setStatus(orderStatus, "");
  openModal(orderModal);
}

if (orderForm) orderForm.addEventListener("submit", async e => {
  e.preventDefault();
  if (!user) return;

  const details = $("orderDetails").value.trim();
  const budget = $("orderBudget").value.trim();
  const phone = $("orderPhone").value.trim();

  if (details.length < 10 || details.length > 1500) {
    setStatus(orderStatus, "La description doit contenir entre 10 et 1500 caractères.", "error");
    return;
  }
  if (budget.length > 60) {
    setStatus(orderStatus, "Budget : 60 caractères maximum.", "error");
    return;
  }
  if (!/^\+?[0-9 ()-]{6,20}$/.test(phone)) {
    setStatus(orderStatus, "Numéro de téléphone invalide (chiffres, espaces et + uniquement).", "error");
    return;
  }
  if (!$("orderConsent").checked) {
    setStatus(orderStatus, "Veuillez accepter les conditions pour continuer.", "error");
    return;
  }

  const service = SERVICES.find(s => s.id === orderService.value) || SERVICES[0];
  const { db, fb } = getFirebase();
  const submit = orderForm.querySelector("button[type=submit]");
  submit.disabled = true;

  try {
    const docRef = await fb.addDoc(fb.collection(db, "orders"), {
      uid: user.uid,
      email: user.email || "",
      name: (user.name || "").slice(0, 60),
      serviceId: service.id,
      serviceName: service.name,
      type: orderType.value === "commande" ? "commande" : "devis",
      details, budget, phone,
      payment: orderPayment.value,
      status: "nouveau",
      adminNote: "",
      createdAt: fb.serverTimestamp()
    });
    orderForm.reset();
    closeModals();
    toast("Demande envoyée", "#" + ref(docRef.id) + " · " + t("Nous vous répondons sous 48 heures ouvrées."), "success");
  } catch (err) {
    setStatus(orderStatus, "Envoi impossible pour le moment. Réessayez plus tard.", "error");
  } finally {
    submit.disabled = false;
  }
});

// ================================================================ SUIVI DES COMMANDES (client)
const ordersModal = $("ordersModal");
const ordersList = $("ordersList");
const ordersBtn = $("ordersBtn");

let unsubOrders = null;
let ordersUid = null;
let orders = [];
let known = new Map();
let ordersReady = false;

function stopOrders() {
  if (unsubOrders) { try { unsubOrders(); } catch (e) {} }
  unsubOrders = null;
  ordersUid = null;
  orders = [];
  known = new Map();
  ordersReady = false;
}

function startOrders() {
  const { db, fb } = getFirebase();
  if (!db || !fb.onSnapshot) return;
  ordersUid = user.uid;

  unsubOrders = fb.onSnapshot(
    fb.query(fb.collection(db, "orders"), fb.where("uid", "==", user.uid)),
    snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => toDate(b.createdAt) - toDate(a.createdAt));

      if (ordersReady) {
        list.forEach(o => {
          const prev = known.get(o.id);
          if (prev && (prev.status !== o.status || prev.adminNote !== (o.adminNote || ""))) {
            toast("Mise à jour de votre commande", "#" + ref(o.id) + " · " + t(o.status || "nouveau") + (o.deliveryUrl ? " · " + o.deliveryUrl : ""));
            if (window.gloryLocalNotify) window.gloryLocalNotify("GLORY TSL GROUP", "Commande #" + ref(o.id) + " : " + (o.status || ""));
          }
        });
      }
      known = new Map(list.map(o => [o.id, { status: o.status, adminNote: o.adminNote || "" }]));
      ordersReady = true;
      orders = list;
      if (ordersModal && !ordersModal.hidden) renderOrders();
    },
    err => console.warn("Commandes indisponibles", err && err.code)
  );
}

function renderOrders() {
  ordersList.textContent = "";
  if (!orders.length) {
    ordersList.appendChild(el("li", "inbox-empty", "Aucune commande pour le moment."));
    return;
  }
  orders.forEach(o => {
    const item = el("li", "inbox-item order-item");
    const head = el("div", "order-head");
    head.appendChild(el("h4", "", o.serviceName || "Service"));
    head.appendChild(el("span", "status-badge s-" + String(o.status || "nouveau").replace(/\s+/g, "-"), o.status || "nouveau"));
    item.appendChild(head);
    item.appendChild(el("p", "", o.details || ""));
    item.appendChild(el("time", "", "#" + ref(o.id) + " · " + t(typeLabel(o.type)) + " · " + formatDate(o.createdAt)));
    if (o.deliveryUrl) {
      const dl = el("div", "admin-note");
      dl.appendChild(el("strong", "", "Votre livrable"));
      const a = el("a", "site-link", o.deliveryUrl);
      a.href = o.deliveryUrl; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.setAttribute("data-no-i18n", "");
      dl.appendChild(a);
      item.appendChild(dl);
    }
    if (o.adminNote) {
      const note = el("div", "admin-note");
      note.appendChild(el("strong", "", "Note de l'équipe"));
      note.appendChild(el("p", "", o.adminNote));
      item.appendChild(note);
    }
    ordersList.appendChild(item);
  });
}

if (ordersBtn) ordersBtn.addEventListener("click", () => {
  renderOrders();
  openModal(ordersModal);
});

// ================================================================ GESTION DES COMMANDES (administrateur, temps réel)
const adminOrdersList = $("adminOrdersList");
const adminBadge = $("adminBadge");
const ordersTabBadge = $("ordersTabBadge");

let unsubAdmin = null;
let adminOrders = [];
let adminKnown = null; // identifiants déjà vus (null = premier chargement)

function stopAdminOrders() {
  if (unsubAdmin) { try { unsubAdmin(); } catch (e) {} }
  unsubAdmin = null; adminOrders = []; adminKnown = null;
  updateAdminBadges();
}

function updateAdminBadges() {
  const n = adminOrders.filter(o => (o.status || "nouveau") === "nouveau").length;
  [adminBadge, ordersTabBadge].forEach(b => { if (b) { b.textContent = n > 9 ? "9+" : String(n); b.hidden = n === 0; } });
}

function startAdminOrders() {
  const { db, fb } = getFirebase();
  if (!db || !fb.onSnapshot || unsubAdmin) return;

  unsubAdmin = fb.onSnapshot(
    fb.query(fb.collection(db, "orders"), fb.orderBy("createdAt", "desc"), fb.limit(100)),
    snap => {
      adminOrders = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      if (adminKnown) {
        const fresh = adminOrders.filter(o => !adminKnown.has(o.id));
        if (fresh.length) {
          const o = fresh[0];
          toast("Nouvelle commande #" + ref(o.id), (o.serviceName || "Service") + " · " + (o.name || o.email || "Client"), "success");
          if (window.gloryLocalNotify) window.gloryLocalNotify("Nouvelle commande", (o.serviceName || "") + " · " + (o.name || o.email || ""));
        }
      }
      adminKnown = new Set(adminOrders.map(o => o.id));
      updateAdminBadges();
      renderAdminOrders();
    },
    err => {
      if (adminOrdersList) {
        adminOrdersList.textContent = "";
        adminOrdersList.appendChild(el("li", "inbox-empty", "Impossible de lire les commandes (" + (err && err.code ? err.code : "erreur") + "). Publiez les règles Firestore du fichier firestore.rules."));
      }
    }
  );
}

function renderAdminOrders() {
  if (!adminOrdersList) return;
  // On ne reconstruit pas la liste pendant que l'administrateur écrit une note
  if (adminOrdersList.contains(document.activeElement) && document.activeElement !== document.body) return;

  adminOrdersList.textContent = "";
  if (!adminOrders.length) {
    adminOrdersList.appendChild(el("li", "inbox-empty", "Aucune commande pour le moment."));
    return;
  }

  const { db, fb } = getFirebase();
  adminOrders.forEach(o => {
    const item = el("li", "admin-row");
    item.appendChild(el("strong", "", (o.serviceName || "Service") + " — " + t(typeLabel(o.type))));
    item.appendChild(el("span", "", o.details || ""));
    item.appendChild(el("small", "", (o.name || "Client") + " · " + (o.email || "") + " · " + (o.phone || "")));
    item.appendChild(el("small", "", "#" + ref(o.id) + " · " + (o.payment || "") + (o.budget ? " · Budget : " + o.budget : "") + " · " + formatDate(o.createdAt)));

    const select = el("select", "mini-select");
    ORDER_STATUSES.forEach(st => {
      const opt = el("option", "", st);
      opt.value = st;
      if ((o.status || "nouveau") === st) opt.selected = true;
      select.appendChild(opt);
    });

    const note = el("textarea");
    note.rows = 2; note.maxLength = 500;
    note.placeholder = "Note pour le client";
    note.value = o.adminNote || "";

    const link = el("input");
    link.type = "url"; link.maxLength = 300;
    link.placeholder = "Lien du livrable (site, fichier…), envoyé au client à la livraison";
    link.value = o.deliveryUrl || "";

    const save = el("button", "mini-btn", "Enregistrer");
    save.type = "button";
    save.addEventListener("click", async () => {
      const status = select.value;
      const url = link.value.trim();
      if (url && !/^https?:\/\/[^\s]+$/i.test(url)) { toast("Lien invalide", "Le lien doit commencer par https://"); return; }
      save.disabled = true;
      try {
        await fb.updateDoc(fb.doc(db, "orders", o.id), { status, adminNote: note.value.trim().slice(0, 500), deliveryUrl: url });
        if (status === "livré" && (o.status || "nouveau") !== "livré" && o.uid) {
          await fb.addDoc(fb.collection(db, "messages"), {
            to: o.uid,
            toName: (o.name || o.email || "").slice(0, 80),
            title: "Votre commande #" + ref(o.id) + " est terminée",
            text: "Bonne nouvelle : votre commande « " + (o.serviceName || "service") + " » est livrée." + (url ? "\nVotre lien : " + url : "\nConsultez « Mes commandes » dans votre profil."),
            from: "GLORY TSL GROUP",
            createdAt: fb.serverTimestamp()
          });
          toast("Client notifié", "Un message avec le lien a été envoyé au client.", "success");
        } else {
          toast("Commande mise à jour", "#" + ref(o.id) + " · " + t(status), "success");
        }
      } catch (e) {
        toast("Mise à jour impossible", "Vérifiez les règles Firestore.");
      } finally {
        save.disabled = false;
        renderAdminOrders();
      }
    });

    const actions = el("div", "admin-actions");
    actions.append(select, save);
    item.append(note, link, actions);
    adminOrdersList.appendChild(item);
  });
}

const adminOrdersTab = document.querySelector('[data-admin-tab="orders"]');
if (adminOrdersTab) adminOrdersTab.addEventListener("click", () => { startAdminOrders(); renderAdminOrders(); });

// ================================================================ ÉTAT DE CONNEXION
function applyUser(next) {
  const was = user ? user.uid : null;
  user = next;

  if (!user) { stopOrders(); stopAdminOrders(); return; }
  if (user.isAdmin) startAdminOrders(); else stopAdminOrders();
  if (ordersUid !== user.uid || was !== user.uid) {
    stopOrders();
    startOrders();
  }
  afterLoginRedirect();
  if (pending) openOrder(pending.serviceId, pending.type);
}

window.addEventListener("glory-auth", e => applyUser(e.detail));

renderOffers();
fillSelects();
updateWhatsapp();
if (window.gloryUser) applyUser(window.gloryUser);
