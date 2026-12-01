// GLORY TSL GROUP - Espace membre : messages reçus, signalement de bug, panneau administrateur
import { getFirebase, openModal, closeModals, setStatus, toast } from "./auth.js";

const $ = id => document.getElementById(id);

const siteUrl = slug => location.origin + "/site.html?s=" + slug;

// Texte avec liens https cliquables (affichage sûr, sans HTML)
function linkify(parent, text) {
  String(text || "").split(/(https?:\/\/[^\s]+)/g).forEach(part => {
    if (/^https?:\/\//.test(part)) {
      const a = document.createElement("a");
      a.href = part; a.textContent = part; a.target = "_blank"; a.rel = "noopener noreferrer";
      parent.appendChild(a);
    } else if (part) parent.appendChild(document.createTextNode(part));
  });
  return parent;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function toDate(value) {
  if (value && typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;
  return new Date();
}

function formatDate(value) {
  const l = (window.gloryI18n && window.gloryI18n.lang()) || "fr";
  return toDate(value).toLocaleString(l === "en" ? "en-GB" : l === "sw" ? "sw" : "fr-FR", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

let user = null;

// ================================================================ BOUTONS DU PROFIL
const msgBtn = $("msgBtn");
const msgBadge = $("msgBadge");
const bugBtn = $("bugBtn");
const adminBtn = $("adminBtn");
const accountDot = $("accountDot");

if (msgBtn) msgBtn.addEventListener("click", openInbox);
if (bugBtn) bugBtn.addEventListener("click", () => {
  setStatus($("bugStatus"), "");
  openModal($("bugModal"));
});
if (adminBtn) adminBtn.addEventListener("click", openAdmin);

document.querySelectorAll("[data-back-profile]").forEach(btn =>
  btn.addEventListener("click", () => window.dispatchEvent(new CustomEvent("glory-open-profile")))
);

// ================================================================ MESSAGES REÇUS
const inboxModal = $("inboxModal");
const inboxList = $("inboxList");

let unsubs = [];
let inboxUid = null;
let bucket = { me: [], all: [] };
let ready = { me: false, all: false };
let seenIds = new Set();
let messages = [];

function readKey() { return "glory-msg-read-" + (user ? user.uid : ""); }

function readSet() {
  try { return new Set(JSON.parse(localStorage.getItem(readKey()) || "[]")); }
  catch (e) { return new Set(); }
}

function saveReadSet(set) {
  try { localStorage.setItem(readKey(), JSON.stringify([...set])); } catch (e) { /* ignoré */ }
}

function stopInbox() {
  unsubs.forEach(fn => { try { fn(); } catch (e) {} });
  unsubs = [];
  inboxUid = null;
  bucket = { me: [], all: [] };
  ready = { me: false, all: false };
  seenIds = new Set();
  messages = [];
  updateUnread();
}

function startInbox() {
  const { db, fb } = getFirebase();
  if (!db || !fb.onSnapshot) return;
  inboxUid = user.uid;

  const col = fb.collection(db, "messages");
  const listen = key => fb.onSnapshot(
    fb.query(col, fb.where("to", "==", key === "me" ? user.uid : "all")),
    snap => {
      bucket[key] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const firstLoad = !ready[key];
      ready[key] = true;
      mergeMessages(firstLoad);
    },
    err => console.warn("Messages indisponibles", err && err.code)
  );

  unsubs = [listen("me"), listen("all")];
}

function mergeMessages(firstLoad) {
  const created = user && user.created ? user.created : 0;
  const all = [...bucket.me, ...bucket.all.filter(m => !created || toDate(m.createdAt).getTime() >= created - 60000)];
  all.sort((a, b) => toDate(b.createdAt) - toDate(a.createdAt));
  messages = all;

  if (ready.me && ready.all) {
    const fresh = messages.filter(m => !seenIds.has(m.id));
    if (seenIds.size && fresh.length && !firstLoad) {
      toast("Nouveau message de GLORY TSL GROUP", fresh[0].title || "Vous avez reçu un message.");
      localNotify("GLORY TSL GROUP", fresh[0].title || "Nouveau message");
    }
    messages.forEach(m => seenIds.add(m.id));
  }

  updateUnread();
  if (inboxModal && !inboxModal.hidden) renderInbox();
}

function updateUnread() {
  const read = readSet();
  const count = messages.filter(m => !read.has(m.id)).length;
  if (msgBadge) { msgBadge.textContent = count > 9 ? "9+" : String(count); msgBadge.hidden = count === 0; }
  if (accountDot) accountDot.hidden = count === 0;
}

function renderInbox() {
  inboxList.textContent = "";
  const read = readSet();

  if (!messages.length) {
    inboxList.appendChild(el("li", "inbox-empty", "Aucun message pour le moment."));
    return;
  }

  messages.forEach(m => {
    const item = el("li", "inbox-item" + (read.has(m.id) ? "" : " unread"));
    item.appendChild(el("h4", "", m.title || "Message"));
    item.appendChild(linkify(el("p"), m.text || ""));
    item.appendChild(el("time", "", (m.from || "GLORY TSL GROUP") + " · " + formatDate(m.createdAt)));
    inboxList.appendChild(item);
  });
}

function openInbox() {
  renderInbox();
  openModal(inboxModal);
  const read = readSet();
  messages.forEach(m => read.add(m.id));
  saveReadSet(read);
  updateUnread();
}

// ================================================================ SIGNALER UN BUG
const bugForm = $("bugForm");
const bugStatus = $("bugStatus");
let lastBugAt = 0;

if (bugForm) bugForm.addEventListener("submit", async e => {
  e.preventDefault();
  if (!user) return;

  const title = $("bugTitle").value.trim();
  const description = $("bugDesc").value.trim();

  if (title.length < 3 || title.length > 100) {
    setStatus(bugStatus, "Le titre doit contenir entre 3 et 100 caractères.", "error");
    return;
  }
  if (description.length < 10 || description.length > 1500) {
    setStatus(bugStatus, "La description doit contenir entre 10 et 1500 caractères.", "error");
    return;
  }
  if (Date.now() - lastBugAt < 30000) {
    setStatus(bugStatus, "Merci de patienter quelques secondes avant un nouveau signalement.", "error");
    return;
  }

  const { db, fb } = getFirebase();
  const submit = bugForm.querySelector("button[type=submit]");
  submit.disabled = true;

  try {
    await fb.addDoc(fb.collection(db, "bugReports"), {
      uid: user.uid,
      email: user.email || "",
      name: (user.name || "").slice(0, 60),
      title,
      description,
      page: location.href.slice(0, 200),
      userAgent: navigator.userAgent.slice(0, 200),
      status: "nouveau",
      createdAt: fb.serverTimestamp()
    });
    lastBugAt = Date.now();
    bugForm.reset();
    closeModals();
    toast("Bug signalé", "Merci, notre équipe va examiner votre signalement.", "success");
  } catch (err) {
    setStatus(bugStatus, "Envoi impossible pour le moment. Réessayez plus tard.", "error");
  } finally {
    submit.disabled = false;
  }
});

// ================================================================ ADMINISTRATION
const adminModal = $("adminModal");
const sendForm = $("sendForm");
const sendTo = $("sendTo");
const sendStatus = $("sendStatus");
const membersList = $("membersList");
const sentList = $("sentList");
const bugsList = $("bugsList");

let members = [];

document.querySelectorAll("[data-admin-tab]").forEach(tab =>
  tab.addEventListener("click", () => showAdminTab(tab.dataset.adminTab))
);

function showAdminTab(name) {
  document.querySelectorAll("[data-admin-tab]").forEach(t =>
    t.classList.toggle("active", t.dataset.adminTab === name));
  document.querySelectorAll("[data-admin-panel]").forEach(p => {
    p.hidden = p.dataset.adminPanel !== name;
  });
}

function openAdmin() {
  if (!user || !user.isAdmin) return;
  showAdminTab("send");
  setStatus(sendStatus, "");
  openModal(adminModal);
  loadMembers();
  loadSent();
  loadBugs();
}

async function loadMembers() {
  const { db, fb } = getFirebase();
  membersList.textContent = "";
  membersList.appendChild(el("li", "inbox-empty", "Chargement…"));

  try {
    const snap = await fb.getDocs(fb.collection(db, "users"));
    members = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    members.sort((a, b) => (a.displayName || a.email || "").localeCompare(b.displayName || b.email || ""));
  } catch (e) {
    membersList.textContent = "";
    membersList.appendChild(el("li", "inbox-empty", "Impossible de lire les membres. Vérifiez les règles Firestore."));
    return;
  }

  // Liste déroulante des destinataires
  sendTo.textContent = "";
  const pub = el("option", "", "Annonce publique (cloche du site, tous les visiteurs)");
  pub.value = "public";
  sendTo.appendChild(pub);
  const all = el("option", "", "Tous les membres (" + members.length + ")");
  all.value = "all";
  sendTo.appendChild(all);
  members.forEach(m => {
    const opt = el("option", "", (m.displayName || "Sans nom") + (m.email ? " — " + m.email : ""));
    opt.value = m.uid;
    sendTo.appendChild(opt);
  });

  membersList.textContent = "";
  if (!members.length) {
    membersList.appendChild(el("li", "inbox-empty", "Aucun membre pour le moment."));
    return;
  }
  members.forEach(m => {
    const item = el("li", "admin-row");
    item.appendChild(el("strong", "", m.displayName || "Sans nom"));
    item.appendChild(el("span", "", m.email || ""));
    const extra = [m.nationality, m.city, m.job].filter(Boolean).join(" · ");
    if (extra) item.appendChild(el("small", "", extra));
    if (m.bio) item.appendChild(el("small", "", m.bio));
    membersList.appendChild(item);
  });
}

async function loadSent() {
  const { db, fb } = getFirebase();
  sentList.textContent = "";
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(db, "messages"), fb.orderBy("createdAt", "desc"), fb.limit(30)));
    if (snap.empty) {
      sentList.appendChild(el("li", "inbox-empty", "Aucun message envoyé."));
      return;
    }
    snap.docs.forEach(d => {
      const m = d.data();
      const item = el("li", "admin-row");
      item.appendChild(el("strong", "", m.title || "Message"));
      item.appendChild(el("span", "", m.text || ""));
      item.appendChild(el("small", "", "À : " + (m.to === "all" ? "tous les membres" : (m.toName || m.to)) + " · " + formatDate(m.createdAt)));
      const del = el("button", "mini-btn danger", "Supprimer");
      del.type = "button";
      del.addEventListener("click", async () => {
        if (!confirm("Supprimer ce message ? Les membres ne le verront plus.")) return;
        try { await fb.deleteDoc(fb.doc(db, "messages", d.id)); loadSent(); }
        catch (e) { toast("Suppression impossible", "Vérifiez les règles Firestore."); }
      });
      item.appendChild(del);
      sentList.appendChild(item);
    });
  } catch (e) {
    sentList.appendChild(el("li", "inbox-empty", "Impossible de lire les messages envoyés."));
  }
}

async function loadBugs() {
  const { db, fb } = getFirebase();
  bugsList.textContent = "";
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(db, "bugReports"), fb.orderBy("createdAt", "desc"), fb.limit(50)));
    if (snap.empty) {
      bugsList.appendChild(el("li", "inbox-empty", "Aucun bug signalé."));
      return;
    }
    snap.docs.forEach(d => {
      const b = d.data();
      const item = el("li", "admin-row");
      item.appendChild(el("strong", "", b.title || "Bug"));
      item.appendChild(el("span", "", b.description || ""));
      item.appendChild(el("small", "", (b.name || "Membre") + " · " + (b.email || "") + " · " + formatDate(b.createdAt)));
      if (b.page) item.appendChild(el("small", "", "Page : " + b.page));

      const actions = el("div", "admin-actions");
      const select = el("select", "mini-select");
      ["nouveau", "en cours", "résolu"].forEach(s => {
        const opt = el("option", "", s);
        opt.value = s;
        if ((b.status || "nouveau") === s) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener("change", async () => {
        try { await fb.updateDoc(fb.doc(db, "bugReports", d.id), { status: select.value }); }
        catch (e) { toast("Mise à jour impossible", "Vérifiez les règles Firestore."); }
      });
      const del = el("button", "mini-btn danger", "Supprimer");
      del.type = "button";
      del.addEventListener("click", async () => {
        if (!confirm("Supprimer ce signalement ?")) return;
        try { await fb.deleteDoc(fb.doc(db, "bugReports", d.id)); loadBugs(); }
        catch (e) { toast("Suppression impossible", "Vérifiez les règles Firestore."); }
      });
      actions.append(select, del);
      item.appendChild(actions);
      bugsList.appendChild(item);
    });
  } catch (e) {
    bugsList.appendChild(el("li", "inbox-empty", "Impossible de lire les signalements."));
  }
}

if (sendForm) sendForm.addEventListener("submit", async e => {
  e.preventDefault();
  if (!user || !user.isAdmin) return;

  const title = $("sendTitle").value.trim();
  const text = $("sendText").value.trim();
  const to = sendTo.value;

  if (title.length < 2 || title.length > 100) {
    setStatus(sendStatus, "Le titre doit contenir entre 2 et 100 caractères.", "error");
    return;
  }
  if (text.length < 2 || text.length > 1000) {
    setStatus(sendStatus, "Le message doit contenir entre 2 et 1000 caractères.", "error");
    return;
  }

  const target = members.find(m => m.uid === to);
  const toName = to === "all" ? "Tous les membres" : ((target && (target.displayName || target.email)) || "").slice(0, 80);

  const { db, fb } = getFirebase();
  const submit = sendForm.querySelector("button[type=submit]");
  submit.disabled = true;

  try {
    if (to === "public") {
      if (text.length > 300) { setStatus(sendStatus, "Une annonce publique est limitée à 300 caractères.", "error"); submit.disabled = false; return; }
      await fb.addDoc(fb.collection(db, "announcements"), { title, text, link: "", createdAt: fb.serverTimestamp() });
      sendForm.reset();
      sendTo.value = "public";
      setStatus(sendStatus, "Annonce publiée : elle apparaît dans la cloche de tous les visiteurs.", "success");
    } else {
      await fb.addDoc(fb.collection(db, "messages"), {
        to, toName, title, text,
        from: "GLORY TSL GROUP",
        createdAt: fb.serverTimestamp()
      });
      sendForm.reset();
      sendTo.value = "all";
      setStatus(sendStatus, "Message envoyé : le membre est alerté dès qu'il ouvre le site.", "success");
      loadSent();
    }
  } catch (err) {
    setStatus(sendStatus, "Envoi impossible. Vérifiez les règles Firestore.", "error");
  } finally {
    submit.disabled = false;
  }
});


// ---- Sites générés (administration)
const adminSitesList = $("adminSitesList");
const adminSitesTab = document.querySelector('[data-admin-tab="sites"]');

async function loadAdminSites() {
  if (!user || !user.isAdmin || !adminSitesList) return;
  const { db, fb } = getFirebase();
  adminSitesList.textContent = "";
  try {
    const snap = await fb.getDocs(fb.query(fb.collection(db, "sites"), fb.orderBy("updatedAt", "desc"), fb.limit(100)));
    if (snap.empty) { adminSitesList.appendChild(el("li", "inbox-empty", "Aucune page pour le moment.")); return; }
    snap.docs.forEach(d => {
      const x = d.data();
      const item = el("li", "admin-row");
      item.appendChild(el("strong", "", (x.title || x.slug) + " — " + x.slug));
      item.appendChild(el("span", "", x.prompt || ""));
      item.appendChild(el("small", "", (x.email || "") + " · " + (x.service || "") + " · " + (x.status || "publie") + " · " + formatDate(x.updatedAt)));
      const actions = el("div", "admin-actions");
      const open = el("a", "mini-btn", "Ouvrir");
      open.href = siteUrl(x.slug); open.target = "_blank"; open.rel = "noopener noreferrer";
      const toggle = el("button", "mini-btn", x.status === "suspendu" ? "Réactiver" : "Suspendre");
      toggle.type = "button";
      toggle.addEventListener("click", async () => {
        try { await fb.updateDoc(fb.doc(db, "sites", d.id), { status: x.status === "suspendu" ? "publie" : "suspendu" }); loadAdminSites(); }
        catch (e) { toast("Mise à jour impossible", "Vérifiez les règles Firestore."); }
      });
      const del = el("button", "mini-btn danger", "Supprimer");
      del.type = "button";
      del.addEventListener("click", async () => {
        if (!confirm("Supprimer définitivement cette page ?")) return;
        try { await fb.deleteDoc(fb.doc(db, "sites", d.id)); loadAdminSites(); }
        catch (e) { toast("Suppression impossible", "Vérifiez les règles Firestore."); }
      });
      actions.append(open, toggle, del);
      item.appendChild(actions);
      adminSitesList.appendChild(item);
    });
  } catch (e) {
    adminSitesList.appendChild(el("li", "inbox-empty", "Impossible de lire les pages. Vérifiez les règles Firestore."));
  }
}
if (adminSitesTab) adminSitesTab.addEventListener("click", loadAdminSites);


// ================================================================ ALERTES DU NAVIGATEUR
const pushBtn = $("pushBtn");
const alertsSupported = "Notification" in window && "serviceWorker" in navigator && location.protocol.startsWith("http");

function updatePushBtn() {
  if (!pushBtn) return;
  pushBtn.hidden = !(alertsSupported && user);
  if (!alertsSupported) return;
  const perm = Notification.permission;
  pushBtn.textContent = perm === "granted" ? "Notifications activées ✓"
    : perm === "denied" ? "Notifications bloquées" : "Activer les notifications";
}

// Alerte du navigateur (quand le site est ouvert en arrière-plan)
async function localNotify(title, body) {
  if (!alertsSupported || Notification.permission !== "granted" || !document.hidden) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    reg.showNotification(title, { body, icon: "https://i.ibb.co/Dg5FfM9X/1795905523378.jpg", data: { url: "./" } });
  } catch (e) { /* ignoré */ }
}
window.gloryLocalNotify = localNotify;

if (pushBtn) pushBtn.addEventListener("click", async () => {
  if (Notification.permission === "denied") {
    toast("Notifications bloquées", "Autorisez-les dans les réglages de votre navigateur pour ce site.");
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === "granted") toast("Notifications activées", "Vous serez alerté des nouveaux messages et de la livraison de vos commandes.", "success");
  updatePushBtn();
});

// ================================================================ ANNONCES PUBLIQUES (cloche du site)
let announceStarted = false;
function startAnnouncements() {
  if (announceStarted) return;
  const { db, fb } = getFirebase();
  if (!db || !fb.onSnapshot) return;
  announceStarted = true;
  fb.onSnapshot(
    fb.query(fb.collection(db, "announcements"), fb.orderBy("createdAt", "desc"), fb.limit(20)),
    snap => {
      const list = snap.docs.map(d => {
        const x = d.data();
        const dt = toDate(x.createdAt);
        return { id: "a-" + d.id, title: x.title || "Annonce", text: x.text || "", date: dt.toISOString().slice(0, 10), ts: dt.getTime(), link: x.link || "" };
      });
      window.gloryAnnouncements = list;
      window.dispatchEvent(new CustomEvent("glory-announcements", { detail: list }));
    },
    err => console.warn("Annonces indisponibles", err && err.code)
  );
}
window.addEventListener("glory-auth-ready", startAnnouncements);
if (window.gloryAuthReady) startAnnouncements();

// ================================================================ ÉTAT DE CONNEXION
function applyUser(next) {
  const wasUid = user ? user.uid : null;
  user = next;

  if (adminBtn) adminBtn.hidden = !(user && user.isAdmin);
  updatePushBtn();

  if (!user) { stopInbox(); return; }
  if (inboxUid !== user.uid || wasUid !== user.uid) {
    stopInbox();
    startInbox();
  }
}

window.addEventListener("glory-auth", e => applyUser(e.detail));
if (window.gloryUser) applyUser(window.gloryUser);
