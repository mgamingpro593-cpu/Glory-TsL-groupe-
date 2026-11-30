// GLORY TSL GROUP - Connexion (Google + lien par e-mail) et profil membre
import { firebaseConfig } from "./firebase-config.js";

const FB = "https://www.gstatic.com/firebasejs/11.0.2/";
const EMAIL_KEY = "glory-email-for-signin";

// Administrateur du site. Ce contrôle sert à l'affichage : la vraie sécurité
// est assurée par les règles Firestore (voir firestore.rules).
export const ADMIN_EMAIL = "luniaiatslgroupe@gmail.com";

const $ = id => document.getElementById(id);

const accountBtn = $("accountBtn");
const accountLabel = $("accountLabel");
const accountAvatar = $("accountAvatar");

const authModal = $("authModal");
const profileModal = $("profileModal");
const googleBtn = $("googleBtn");
const emailForm = $("emailLinkForm");
const emailInput = $("authEmail");
const authStatus = $("authStatus");

const profileForm = $("profileForm");
const profileName = $("profileName");
const profileEmail = $("profileEmail");
const roleLine = $("roleLine");
const profileNationality = $("profileNationality");
const profileCity = $("profileCity");
const profileJob = $("profileJob");
const profileWhatsapp = $("profileWhatsapp");
const profileBio = $("profileBio");
const profileBioCount = $("profileBioCount");
const profileAvatar = $("profileAvatar");
const profilePhotoInput = $("profilePhotoInput");
const profileStatus = $("profileStatus");
const logoutBtn = $("logoutBtn");

const memberTitle = $("memberTitle");
const memberText = $("memberText");
const memberBtn = $("memberBtn");

let auth = null;
let db = null;
let fb = {};          // fonctions Firebase chargées à la demande
let currentUser = null;
let profile = {};     // { displayName, photoData, bio, nationality, city, job, whatsapp }
let pendingPhoto = null;

// Accès pour account.js (messages, signalement de bug, administration)
export function getFirebase() { return { auth, db, fb }; }
export function getUser() { return window.gloryUser || null; }

function missingConfig() {
  const missing = [];
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("COLLER")) missing.push("apiKey");
  if (!firebaseConfig.appId || firebaseConfig.appId.startsWith("COLLER")) missing.push("appId");
  return missing;
}

function isConfigured() {
  return firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("COLLER") &&
         firebaseConfig.appId && !firebaseConfig.appId.startsWith("COLLER");
}

function emit(name, detail) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function toast(title, text, type) {
  emit("glory-toast", { title, text, type });
}

export function setStatus(el, message, kind) {
  if (!el) return;
  el.textContent = message || "";
  el.className = "modal-status" + (kind ? " " + kind : "");
}

// ---------------------------------------------------------------- MODALES
export function openModal(modal) {
  if (!modal) return;
  document.querySelectorAll(".modal").forEach(m => { if (m !== modal) m.hidden = true; });
  modal.hidden = false;
  document.body.classList.add("modal-open");
  const first = modal.querySelector("input:not([readonly]):not([type=file]), textarea, select");
  setTimeout(() => first && first.focus(), 50);
}

export function closeModals() {
  document.querySelectorAll(".modal").forEach(m => { m.hidden = true; });
  document.body.classList.remove("modal-open");
}

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", e => {
    if (e.target === modal || e.target.closest("[data-close]")) closeModals();
  });
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeModals();
});

function openAuth() {
  setStatus(authStatus, "");
  if (!isConfigured()) {
    setStatus(authStatus,
      "Configuration incomplète dans firebase-config.js : il manque " + missingConfig().join(" et ") + ". Si vous l'avez déjà renseigné, remettez le fichier en ligne et actualisez la page (Ctrl+F5).",
      "error");
  } else if (location.protocol === "file:") {
    setStatus(authStatus,
      "Ouvrez le site depuis son adresse en ligne : la connexion ne fonctionne pas depuis un fichier local.",
      "error");
  }
  openModal(authModal);
}

function openProfile() {
  fillProfileForm();
  openModal(profileModal);
}

window.addEventListener("glory-open-auth", openAuth);
window.addEventListener("glory-open-profile", () => { if (currentUser) openProfile(); else openAuth(); });

accountBtn.addEventListener("click", () => {
  currentUser ? openProfile() : openAuth();
});

document.querySelectorAll("[data-open-auth]").forEach(el =>
  el.addEventListener("click", e => {
    e.preventDefault();
    currentUser ? openProfile() : openAuth();
  })
);

// ---------------------------------------------------------------- AVATAR
function initials(name, email) {
  const base = (name || email || "?").trim();
  const parts = base.split(/\s+/).slice(0, 2);
  return parts.map(p => p[0]).join("").toUpperCase();
}

function paintAvatar(container, photo, name, email) {
  if (!container) return;
  container.textContent = "";
  if (photo) {
    const img = document.createElement("img");
    img.src = photo;
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.onerror = () => {
      container.textContent = initials(name, email);
    };
    container.appendChild(img);
  } else {
    container.textContent = initials(name, email);
  }
}

function currentName() {
  return (profile.displayName || (currentUser && currentUser.displayName) ||
          (currentUser && currentUser.email ? currentUser.email.split("@")[0] : "") || "").trim();
}

function currentPhoto() {
  return profile.photoData || (currentUser && currentUser.photoURL) || "";
}

function isAdminUser(user) {
  return !!(user && user.email && user.emailVerified &&
            user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

// ---------------------------------------------------------------- UI
function renderUi() {
  if (currentUser) {
    const name = currentName();
    accountLabel.textContent = name.split(" ")[0] || "Mon profil";
    accountAvatar.hidden = false;
    paintAvatar(accountAvatar, currentPhoto(), name, currentUser.email);
    accountBtn.classList.add("logged");
    accountBtn.setAttribute("aria-label", "Mon profil");

    if (memberTitle) memberTitle.textContent = "Bonjour " + (name.split(" ")[0] || "") + " !";
    if (memberText) memberText.textContent =
      "Votre espace membre est actif : messages du groupe, signalement de bug et profil personnalisable.";
    if (memberBtn) memberBtn.textContent = "Mon profil";

    const nameField = $("cName");
    const emailField = $("cEmail");
    if (nameField && !nameField.value) nameField.value = name;
    if (emailField && !emailField.value && currentUser.email) emailField.value = currentUser.email;
  } else {
    accountLabel.textContent = "Connexion";
    accountAvatar.hidden = true;
    accountBtn.classList.remove("logged");
    accountBtn.setAttribute("aria-label", "Se connecter");

    if (memberTitle) memberTitle.textContent = "Créez votre espace membre";
    if (memberText) memberText.textContent =
      "Connectez-vous gratuitement avec Google ou par e-mail pour personnaliser votre profil, recevoir les messages du groupe et signaler un bug.";
    if (memberBtn) memberBtn.textContent = "Se connecter";
  }

  window.gloryUser = currentUser
    ? {
        uid: currentUser.uid,
        name: currentName(),
        email: currentUser.email,
        photo: currentPhoto(),
        isAdmin: isAdminUser(currentUser),
        created: currentUser.metadata && currentUser.metadata.creationTime
          ? Date.parse(currentUser.metadata.creationTime) : 0
      }
    : null;
  emit("glory-auth", window.gloryUser);
}

function updateBioCount() {
  if (profileBioCount && profileBio) profileBioCount.textContent = profileBio.value.length + " / 300";
}
if (profileBio) profileBio.addEventListener("input", updateBioCount);

function fillProfileForm() {
  if (!currentUser) return;
  pendingPhoto = null;
  profileName.value = currentName();
  profileEmail.value = currentUser.email || "";
  if (roleLine) {
    const admin = isAdminUser(currentUser);
    const wantsAdmin = (currentUser.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase();
    roleLine.textContent = admin ? "Rôle : administrateur"
      : (wantsAdmin && !currentUser.emailVerified ? "Rôle : membre (adresse non vérifiée)" : "Rôle : membre");
  }
  profileNationality.value = profile.nationality || "";
  profileCity.value = profile.city || "";
  profileJob.value = profile.job || "";
  profileWhatsapp.value = profile.whatsapp || "";
  profileBio.value = profile.bio || "";
  updateBioCount();
  paintAvatar(profileAvatar, currentPhoto(), currentName(), currentUser.email);
  setStatus(profileStatus, "");
}

// ---------------------------------------------------------------- ERREURS
function friendlyError(error) {
  const map = {
    "auth/invalid-email": "Adresse e-mail invalide.",
    "auth/unauthorized-domain":
      "Ce domaine n'est pas autorisé dans Firebase (Authentication > Paramètres > Domaines autorisés).",
    "auth/operation-not-allowed":
      "Cette méthode de connexion n'est pas activée dans la console Firebase.",
    "auth/network-request-failed": "Problème de connexion internet. Réessayez.",
    "auth/too-many-requests": "Trop de tentatives. Réessayez dans quelques minutes.",
    "auth/expired-action-code": "Ce lien a expiré. Demandez-en un nouveau.",
    "auth/invalid-action-code": "Ce lien est invalide ou déjà utilisé. Demandez-en un nouveau.",
    "auth/account-exists-with-different-credential":
      "Un compte existe déjà avec cette adresse e-mail via une autre méthode."
  };
  return map[error && error.code] || "Une erreur est survenue. Réessayez.";
}

// ---------------------------------------------------------------- FIREBASE
async function loadFirebase() {
  if (auth) return true;
  if (!isConfigured()) return false;

  try {
    const [appMod, authMod, fsMod] = await Promise.all([
      import(FB + "firebase-app.js"),
      import(FB + "firebase-auth.js"),
      import(FB + "firebase-firestore.js")
    ]);

    const app = appMod.initializeApp(firebaseConfig);
    auth = authMod.getAuth(app);
    auth.languageCode = "fr";
    db = fsMod.getFirestore(app);
    fb = { ...authMod, ...fsMod };
    return true;
  } catch (e) {
    console.error("Firebase indisponible", e);
    return false;
  }
}

async function loadProfile(user) {
  profile = {};
  try {
    const local = JSON.parse(localStorage.getItem("glory-profile-" + user.uid) || "null");
    if (local) profile = local;
  } catch (e) { /* ignoré */ }

  try {
    const snap = await fb.getDoc(fb.doc(db, "users", user.uid));
    if (snap.exists()) profile = { ...profile, ...snap.data() };
  } catch (e) { /* Firestore non activé : on garde le profil local */ }

  // Fiche minimale côté serveur pour que l'administrateur voie les membres
  try {
    const base = { email: user.email || "", lastLogin: fb.serverTimestamp() };
    if (!profile.displayName) base.displayName = currentNameFor(user);
    await fb.setDoc(fb.doc(db, "users", user.uid), base, { merge: true });
  } catch (e) { /* ignoré */ }
}

function currentNameFor(user) {
  return (user.displayName || (user.email ? user.email.split("@")[0] : "") || "").trim().slice(0, 60);
}

// Signale aux autres scripts que l'état de connexion est connu (connecté ou non)
let authReady = false;
function setReady() {
  if (authReady) return;
  authReady = true;
  window.gloryAuthReady = true;
  emit("glory-auth-ready");
}

function readLocalProfile(user) {
  try { return JSON.parse(localStorage.getItem("glory-profile-" + user.uid) || "null") || {}; }
  catch (e) { return {}; }
}

async function startAuth() {
  renderUi();
  if (!isConfigured()) { setReady(); return; }

  const ok = await loadFirebase();
  if (!ok) { setReady(); return; }

  // Retour d'un lien de connexion reçu par e-mail
  if (fb.isSignInWithEmailLink(auth, location.href)) {
    let email = "";
    try { email = localStorage.getItem(EMAIL_KEY) || ""; } catch (e) {}
    if (!email) email = window.prompt("Confirmez votre adresse e-mail pour terminer la connexion :") || "";

    if (email) {
      try {
        await fb.signInWithEmailLink(auth, email.trim(), location.href);
        try { localStorage.removeItem(EMAIL_KEY); } catch (e) {}
        history.replaceState(null, "", location.pathname + location.hash);
        toast("Connexion réussie", "Bienvenue sur GLORY TSL GROUP.", "success");
      } catch (e) {
        toast("Connexion impossible", friendlyError(e));
      }
    }
  }

  fb.onAuthStateChanged(auth, user => {
    currentUser = user;
    profile = user ? readLocalProfile(user) : {};
    renderUi();                       // le membre apparaît connecté tout de suite
    if (user) closeModals();
    setReady();

    // Le profil en ligne se charge ensuite, sans bloquer l'affichage
    if (user) {
      loadProfile(user).then(() => {
        if (currentUser && currentUser.uid === user.uid) renderUi();
      });
    }
  });
}

// ---------------------------------------------------------------- GOOGLE
googleBtn.addEventListener("click", async () => {
  setStatus(authStatus, "");
  if (!(await loadFirebase())) {
    setStatus(authStatus, "La connexion n'est pas encore configurée (voir le README).", "error");
    return;
  }

  const provider = new fb.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  googleBtn.disabled = true;
  try {
    await fb.signInWithPopup(auth, provider);
    toast("Connexion réussie", "Bienvenue sur GLORY TSL GROUP.", "success");
  } catch (e) {
    if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") {
      try { await fb.signInWithRedirect(auth, provider); return; } catch (e2) { e = e2; }
    }
    if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") {
      setStatus(authStatus, friendlyError(e), "error");
    }
  } finally {
    googleBtn.disabled = false;
  }
});

// ---------------------------------------------------------------- LIEN PAR E-MAIL
emailForm.addEventListener("submit", async e => {
  e.preventDefault();
  setStatus(authStatus, "");

  const email = emailInput.value.trim();
  if (!email) return;

  if (location.protocol === "file:") {
    setStatus(authStatus, "Ouvrez le site depuis son adresse en ligne pour utiliser le lien par e-mail.", "error");
    return;
  }
  if (!(await loadFirebase())) {
    setStatus(authStatus, "La connexion n'est pas encore configurée (voir le README).", "error");
    return;
  }

  const submit = emailForm.querySelector("button[type=submit]");
  submit.disabled = true;

  try {
    await fb.sendSignInLinkToEmail(auth, email, {
      url: location.origin + location.pathname,
      handleCodeInApp: true
    });
    try { localStorage.setItem(EMAIL_KEY, email); } catch (err) {}
    setStatus(authStatus,
      "Lien envoyé ! Ouvrez votre boîte mail (pensez aux courriers indésirables) et cliquez sur le lien pour vous connecter.",
      "success");
    emailForm.reset();
  } catch (err) {
    setStatus(authStatus, friendlyError(err), "error");
  } finally {
    submit.disabled = false;
  }
});

// ---------------------------------------------------------------- PROFIL
function resizeImage(file, size = 160) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("lecture"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("image"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

profilePhotoInput.addEventListener("change", async () => {
  const file = profilePhotoInput.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    setStatus(profileStatus, "Choisissez un fichier image.", "error");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    setStatus(profileStatus, "Image trop lourde (8 Mo maximum).", "error");
    return;
  }

  try {
    pendingPhoto = await resizeImage(file);
    paintAvatar(profileAvatar, pendingPhoto, profileName.value, currentUser.email);
    setStatus(profileStatus, "Photo prête : cliquez sur Enregistrer.", "");
  } catch (e) {
    setStatus(profileStatus, "Impossible de lire cette image.", "error");
  }
});

profileForm.addEventListener("submit", async e => {
  e.preventDefault();
  if (!currentUser) return;

  const name = profileName.value.trim();
  const nationality = profileNationality.value.trim();
  const city = profileCity.value.trim();
  const job = profileJob.value.trim();
  const whatsapp = profileWhatsapp.value.trim();
  const bio = profileBio.value.trim();

  if (name.length < 2 || name.length > 60) {
    setStatus(profileStatus, "Le nom doit contenir entre 2 et 60 caractères.", "error");
    return;
  }
  if (nationality.length > 60 || city.length > 60 || job.length > 60) {
    setStatus(profileStatus, "Nationalité, ville et profession : 60 caractères maximum.", "error");
    return;
  }
  if (whatsapp && !/^\+?[0-9 ()-]{6,20}$/.test(whatsapp)) {
    setStatus(profileStatus, "Numéro WhatsApp invalide (chiffres, espaces et + uniquement).", "error");
    return;
  }
  if (bio.length > 300) {
    setStatus(profileStatus, "La bio ne peut pas dépasser 300 caractères.", "error");
    return;
  }

  const submit = profileForm.querySelector("button[type=submit]");
  submit.disabled = true;

  const next = {
    displayName: name,
    photoData: pendingPhoto || profile.photoData || "",
    nationality, city, job, whatsapp, bio
  };
  let savedOnline = true;

  try {
    await fb.updateProfile(currentUser, { displayName: name });
  } catch (err) { savedOnline = false; }

  try {
    await fb.setDoc(fb.doc(db, "users", currentUser.uid),
      { ...next, email: currentUser.email || "", updatedAt: fb.serverTimestamp() }, { merge: true });
  } catch (err) { savedOnline = false; }

  try {
    localStorage.setItem("glory-profile-" + currentUser.uid, JSON.stringify(next));
  } catch (err) { /* ignoré */ }

  profile = { ...profile, ...next };
  pendingPhoto = null;
  renderUi();

  setStatus(profileStatus,
    savedOnline
      ? "Profil enregistré."
      : "Profil enregistré sur cet appareil. La synchronisation en ligne n'est pas disponible pour le moment.",
    "success");
  submit.disabled = false;
});

logoutBtn.addEventListener("click", async () => {
  try {
    await fb.signOut(auth);
    closeModals();
    toast("Déconnexion", "À bientôt sur GLORY TSL GROUP.");
  } catch (e) {
    setStatus(profileStatus, "Déconnexion impossible. Réessayez.", "error");
  }
});

startAuth();
