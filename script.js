
// GLORY TSL GROUP - Main JavaScript

document.addEventListener("DOMContentLoaded", () => {

  // THEME MANAGEMENT
  const themeToggle = document.getElementById("themeToggle");
  const body = document.body;

  const savedTheme = localStorage.getItem("glory-theme");

  if (savedTheme === "dark") {
    body.classList.add("dark");
    themeToggle.textContent = "☀️";
  } else {
    themeToggle.textContent = "🌙";
  }

  themeToggle.addEventListener("click", () => {
    body.classList.toggle("dark");

    const isDark = body.classList.contains("dark");

    themeToggle.textContent = isDark ? "☀️" : "🌙";

    localStorage.setItem(
      "glory-theme",
      isDark ? "dark" : "light"
    );
  });

  // MOBILE NAVIGATION
  const menuBtn = document.getElementById("menuBtn");
  const navigation = document.getElementById("navigation");

  menuBtn.addEventListener("click", () => {
    navigation.classList.toggle("open");
    menuBtn.textContent =
      navigation.classList.contains("open") ? "✕" : "☰";
  });

  document.querySelectorAll("#navigation a").forEach(link => {
    link.addEventListener("click", () => {
      navigation.classList.remove("open");
      menuBtn.textContent = "☰";
    });
  });

  // SCROLL EFFECTS
  const navbar = document.getElementById("navbar");
  const progress = document.getElementById("scrollProgress");
  const backTop = document.getElementById("backTop");

  function handleScroll() {
    const scrollTop = window.scrollY;
    const totalHeight =
      document.documentElement.scrollHeight - window.innerHeight;

    const percentage =
      totalHeight > 0 ? (scrollTop / totalHeight) * 100 : 0;

    progress.style.width = percentage + "%";

    navbar.classList.toggle("scrolled", scrollTop > 50);
    backTop.classList.toggle("show", scrollTop > 400);
  }

  window.addEventListener("scroll", handleScroll, {
    passive: true
  });

  handleScroll();

  // SCROLL REVEAL ANIMATIONS
  const revealElements = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12
    });

    revealElements.forEach(element => {
      observer.observe(element);
    });
  } else {
    revealElements.forEach(element => {
      element.classList.add("visible");
    });
  }

  // BACK TO TOP
  backTop.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  });

  // PLATFORMS
  // Pour ajouter une plateforme : copiez un bloc ci-dessous.
  const GAMEPAD_ICON = `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><path d="M17.3 6H6.7A4.7 4.7 0 0 0 2 10.7v1.1c0 3 1.5 6.2 3.4 6.2 1.2 0 1.8-.9 2.6-2 .6-.8 1.2-1.1 2-1.1h4c.8 0 1.4.3 2 1.1.8 1.1 1.4 2 2.6 2 1.9 0 3.4-3.2 3.4-6.2v-1.1A4.7 4.7 0 0 0 17.3 6z"/></svg>`;

  const platforms = [
    {
      icon: GAMEPAD_ICON,
      name: "GLORY GAMERS",
      image: "https://i.ibb.co/bgDrxHvB/images-1.jpg",
      category: "Plateforme de jeux",
      description:
        "GLORY GAMERS est une plateforme de téléchargement de jeux. " +
        "Parcourez la bibliothèque par catégories (Action, Sport, Course…), " +
        "découvrez les jeux populaires et consultez pour chaque titre une fiche claire : " +
        "plateforme, taille, version, développeur et configuration minimale. " +
        "Suivez aussi les nouveautés en direct sur notre canal WhatsApp.",
      tags: ["Android", "PC", "Catalogue de jeux", "Nouveautés"],
      url: "https://glory-gamers.vercel.app",
      channel: "https://whatsapp.com/channel/0029VbEDumm1t90b5Qr14008",
      screens: [
        {
          src: "https://i.ibb.co/GfRc8xHg/glory-gamers-jeu-1.webp",
          fallback: "assets/glory-gamers-jeu-1.webp"
        },
        {
          src: "https://i.ibb.co/XxRp0jjr/glory-gamers-accueil.webp",
          fallback: "assets/glory-gamers-accueil.webp"
        },
        {
          src: "https://i.ibb.co/1GqYNkbd/glory-gamers-jeu-2.webp",
          fallback: "assets/glory-gamers-jeu-2.webp"
        }
      ]
    }
  ];

  const platformGrid = document.getElementById("platformGrid");

  function renderPlatforms() {
    if (!platformGrid) return;

    if (platforms.length === 0) {
      platformGrid.innerHTML = `
        <div class="empty-state">
          <div style="font-size:45px">🚀</div>
          <h3>Nos plateformes arrivent bientôt</h3>
          <p>
            De nouveaux projets numériques seront
            bientôt présentés ici.
          </p>
        </div>
      `;
      return;
    }

    platformGrid.innerHTML = platforms.map(platform => {
      const hasMedia = platform.screens && platform.screens.length;

      const tags = (platform.tags || [])
        .map(tag => `<span class="platform-tag">${tag}</span>`)
        .join("");

      const channelBtn = platform.channel
        ? `<a class="btn-channel" href="${platform.channel}" target="_blank" rel="noopener noreferrer">Rejoindre le canal WhatsApp</a>`
        : "";

      const media = hasMedia ? `
        <div class="platform-media" aria-hidden="false">
          ${platform.screens.map((screen, i) => `
            <img class="phone phone-${i + 1}" src="${screen.src}" alt="Aperçu de ${platform.name} (écran ${i + 1})" loading="lazy" onerror="this.onerror=null;this.src='${screen.fallback}';">
          `).join("")}
        </div>` : "";

      return `
        <article class="platform-card${hasMedia ? " has-media" : ""}">
          <div class="platform-body">
            <div class="platform-icon${platform.image ? " has-image" : ""}">${
              platform.image
                ? `<img src="${platform.image}" alt="Logo ${platform.name}" onerror="this.onerror=null;this.parentNode.innerHTML=decodeURIComponent('${encodeURIComponent(platform.icon)}');">`
                : platform.icon
            }</div>
            ${platform.category ? `<span class="platform-category">${platform.category}</span>` : ""}
            <h3>${platform.name}</h3>
            <p>${platform.description}</p>
            ${tags ? `<div class="platform-tags">${tags}</div>` : ""}
            <div class="platform-actions">
              <a class="btn-visit" href="${platform.url}" target="_blank" rel="noopener noreferrer">Visiter la plateforme</a>
              ${channelBtn}
            </div>
          </div>
          ${media}
        </article>
      `;
    }).join("");
  }

  renderPlatforms();

  // FAQ : une seule question ouverte à la fois
  const faqItems = document.querySelectorAll(".faq-list details");
  faqItems.forEach(item => {
    item.addEventListener("toggle", () => {
      if (item.open) {
        faqItems.forEach(other => {
          if (other !== item) other.open = false;
        });
      }
    });
  });

  // FORMULAIRE DE CONTACT (ouvre le client mail)
  const contactForm = document.getElementById("contactForm");
  const formNote = document.getElementById("formNote");

  if (contactForm) {
    contactForm.addEventListener("submit", event => {
      event.preventDefault();

      const name = document.getElementById("cName").value.trim();
      const email = document.getElementById("cEmail").value.trim();
      const subject = document.getElementById("cSubject").value.trim();
      const message = document.getElementById("cMessage").value.trim();

      const body = `Nom : ${name}\nE-mail : ${email}\n\n${message}`;

      window.location.href =
        "mailto:luniaiatslgroupe@gmail.com?subject=" +
        encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

      formNote.textContent = "Votre application mail s'ouvre pour envoyer le message.";
      showToast("Message prêt à l'envoi", "Validez l'envoi dans votre application mail.", "success");
      contactForm.reset();
    });
  }

  // =====================================================
  // SYSTÈME DE NOTIFICATIONS
  // Pour publier une annonce : ajoutez un objet en HAUT de
  // updates.json avec un "id" unique (ne jamais réutiliser un id).
  // La liste ci-dessous sert de secours si updates.json est illisible.
  // =====================================================
  let notifications = [
    {
      id: "n5",
      title: "Tarifs, paiement et conditions publiés",
      text: "Consultez nos tarifs, modalités de paiement, conditions de prestation et notre politique de confidentialité.",
      date: "2026-11-29",
      link: "tarifs.html"
    },
    {
      id: "n4",
      title: "GLORY GAMERS rejoint l'écosystème",
      text: "Notre plateforme de téléchargement de jeux est désormais disponible. Découvrez le catalogue et rejoignez le canal WhatsApp.",
      date: "2026-11-29",
      link: "#platforms"
    },
    {
      id: "n3",
      title: "Nouvelles plateformes à venir",
      text: "De nouveaux projets numériques seront bientôt présentés dans la section Plateformes.",
      date: "2026-11-28",
      link: "#platforms"
    },
    {
      id: "n2",
      title: "Parlons de votre projet",
      text: "Besoin d'un site, d'une application ou d'un conseil digital ? Écrivez-nous.",
      date: "2026-11-27",
      link: "#contact"
    },
    {
      id: "n1",
      title: "Bienvenue chez GLORY TSL GROUP",
      text: "Découvrez notre groupe, notre vision et nos services.",
      date: "2026-11-26",
      link: "#about"
    }
  ];

  const READ_KEY = "glory-notif-read";
  const ASKED_KEY = "glory-notif-browser-shown";

  function storageGet(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* stockage indisponible : on continue sans */ }
  }

  let readIds = storageGet(READ_KEY, []);

  const notifBtn = document.getElementById("notifBtn");
  const notifPanel = document.getElementById("notifPanel");
  const notifBadge = document.getElementById("notifBadge");
  const notifList = document.getElementById("notifList");
  const notifReadAll = document.getElementById("notifReadAll");
  const notifPermBtn = document.getElementById("notifPermBtn");
  const notifPermNote = document.getElementById("notifPermNote");
  const toastStack = document.getElementById("toastStack");

  function formatDate(iso) {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }

  function unreadCount() {
    return notifications.filter(n => !readIds.includes(n.id)).length;
  }

  function updateBadge() {
    const count = unreadCount();
    notifBadge.textContent = count > 9 ? "9+" : count;
    notifBadge.hidden = count === 0;
    notifBtn.setAttribute(
      "aria-label",
      count ? `Notifications, ${count} non lue(s)` : "Notifications"
    );
  }

  function renderNotifications() {
    if (!notifications.length) {
      notifList.innerHTML = '<li class="notif-empty">Aucune notification pour le moment.</li>';
      updateBadge();
      return;
    }

    notifList.innerHTML = notifications.map(n => `
      <li class="notif-item ${readIds.includes(n.id) ? "" : "unread"}" data-id="${n.id}" data-link="${n.link || ""}" tabindex="0">
        <h4>${n.title}</h4>
        <p>${n.text}</p>
        <time datetime="${n.date}">${formatDate(n.date)}</time>
      </li>
    `).join("");

    updateBadge();
  }

  function markRead(id) {
    if (!readIds.includes(id)) {
      readIds.push(id);
      storageSet(READ_KEY, readIds);
    }
  }

  function openPanel() {
    notifPanel.hidden = false;
    notifBtn.setAttribute("aria-expanded", "true");
  }

  function closePanel() {
    notifPanel.hidden = true;
    notifBtn.setAttribute("aria-expanded", "false");
  }

  notifBtn.addEventListener("click", event => {
    event.stopPropagation();
    notifPanel.hidden ? openPanel() : closePanel();
  });

  notifPanel.addEventListener("click", event => event.stopPropagation());

  document.addEventListener("click", closePanel);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closePanel();
  });

  function activateItem(item) {
    markRead(item.dataset.id);
    renderNotifications();
    const link = item.dataset.link;
    closePanel();
    if (link) {
      if (link.startsWith("#")) {
        const target = document.querySelector(link);
        if (target) target.scrollIntoView({ behavior: "smooth" });
      } else {
        window.location.href = link;
      }
    }
  }

  notifList.addEventListener("click", event => {
    const item = event.target.closest(".notif-item");
    if (item) activateItem(item);
  });

  notifList.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      const item = event.target.closest(".notif-item");
      if (item) {
        event.preventDefault();
        activateItem(item);
      }
    }
  });

  notifReadAll.addEventListener("click", () => {
    notifications.forEach(n => markRead(n.id));
    renderNotifications();
  });

  // TOASTS (messages à l'écran)
  function showToast(title, text, type) {
    const toast = document.createElement("div");
    toast.className = "toast" + (type ? " " + type : "");
    toast.innerHTML = `
      <div class="toast-text">
        <strong></strong>
        <p></p>
      </div>
      <button type="button" class="toast-close" aria-label="Fermer">×</button>
    `;
    toast.querySelector("strong").textContent = title;
    toast.querySelector("p").textContent = text;

    function dismiss() {
      toast.classList.add("leaving");
      setTimeout(() => toast.remove(), 300);
    }

    toast.querySelector(".toast-close").addEventListener("click", dismiss);
    toastStack.appendChild(toast);
    setTimeout(dismiss, 6500);
  }

  // Toasts émis par auth.js et account.js
  window.addEventListener("glory-toast", event => {
    const d = event.detail || {};
    showToast(d.title || "", d.text || "", d.type);
  });

  // ALERTES DU NAVIGATEUR
  const browserSupport = "Notification" in window;

  function updatePermUi() {
    if (!browserSupport) {
      notifPermBtn.disabled = true;
      notifPermNote.textContent = "Les alertes ne sont pas disponibles sur ce navigateur.";
      return;
    }

    if (Notification.permission === "granted") {
      notifPermBtn.disabled = true;
      notifPermBtn.textContent = "Alertes du navigateur activées";
      notifPermNote.textContent = "Vous serez alerté lors de vos prochaines visites en cas de nouvelle annonce.";
    } else if (Notification.permission === "denied") {
      notifPermBtn.disabled = true;
      notifPermNote.textContent = "Alertes bloquées : autorisez-les dans les réglages du navigateur.";
    }
  }

  notifPermBtn.addEventListener("click", async () => {
    if (!browserSupport) return;
    try {
      const result = await Notification.requestPermission();
      updatePermUi();
      if (result === "granted") {
        showToast("Alertes activées", "Vous serez prévenu des nouvelles annonces du groupe.", "success");
      }
    } catch (e) {
      notifPermNote.textContent = "Impossible d'activer les alertes.";
    }
  });

  // Message professionnel envoyé à chaque nouveauté
  function buildAlertMessage(n) {
    return {
      title: "Nouveauté sur GLORY TSL GROUP",
      body: "Bonjour, une nouveauté vient d'apparaître : " + n.title +
            ". Découvrez-la dès maintenant sur notre site."
    };
  }

  let swRegistration = null;

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js")
      .then(reg => { swRegistration = reg; })
      .catch(() => { /* service worker indisponible : on utilise Notification */ });
  }

  async function sendBrowserAlert(item) {
    if (!browserSupport || Notification.permission !== "granted") return;

    const shown = storageGet(ASKED_KEY, []);
    if (shown.includes(item.id)) return;

    const message = buildAlertMessage(item);
    const url = (item.link && !item.link.startsWith("#")) ? item.link : location.pathname + (item.link || "");

    try {
      if (swRegistration && swRegistration.showNotification) {
        await swRegistration.showNotification(message.title, {
          body: message.body,
          icon: document.querySelector(".logo-img")?.src,
          tag: item.id,
          data: { url }
        });
      } else {
        const box = new Notification(message.title, { body: message.body, tag: item.id });
        box.onclick = () => { window.focus(); box.close(); };
      }
      shown.push(item.id);
      storageSet(ASKED_KEY, shown);
    } catch (e) { /* ignoré */ }
  }

  renderNotifications();
  updatePermUi();

  // Lecture de updates.json (sans cache) pour détecter les mises à jour
  async function fetchUpdates() {
    try {
      const response = await fetch("updates.json?t=" + Date.now(), { cache: "no-store" });
      if (!response.ok) return null;
      const data = await response.json();
      const list = Array.isArray(data) ? data : data.updates;
      return Array.isArray(list) ? list : null;
    } catch (e) {
      return null;
    }
  }

  const knownIds = new Set();

  // Annonces publiées depuis le panneau administrateur (affichées dans la cloche)
  const escapeHtml = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let extra = [];
  let notificationsStarted = false;

  function setExtra(list) {
    extra = (list || []).map(n => Object.assign({}, n, { title: escapeHtml(n.title), text: escapeHtml(n.text), link: "" }));
  }

  function mergedList(base) {
    const ids = new Set(base.map(n => n.id));
    return base.concat(extra.filter(n => !ids.has(n.id)))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.ts || 0) - (a.ts || 0));
  }

  setExtra(window.gloryAnnouncements);

  window.addEventListener("glory-announcements", event => {
    setExtra(event.detail);
    notifications = mergedList(notifications.filter(n => !String(n.id).startsWith("a-")));
    renderNotifications();
    const fresh = extra.filter(n => !knownIds.has(n.id));
    extra.forEach(n => knownIds.add(n.id));
    if (notificationsStarted && fresh.length) announce(fresh[0]);
  });

  function announce(item) {
    const message = buildAlertMessage(item);
    showToast(message.title, message.body);
    notifBtn.classList.remove("ring");
    void notifBtn.offsetWidth;
    notifBtn.classList.add("ring");
    sendBrowserAlert(item);
  }

  async function startNotifications() {
    const remote = await fetchUpdates();
    if (remote) {
      notifications = mergedList(remote);
      renderNotifications();
    }

    notifications.forEach(n => knownIds.add(n.id));
    notificationsStarted = true;

    // À l'arrivée : la plus récente annonce non lue
    const firstUnread = notifications.find(n => !readIds.includes(n.id));
    if (firstUnread) setTimeout(() => announce(firstUnread), 2500);

    // Pendant que le site est ouvert : vérification toutes les 60 secondes
    setInterval(async () => {
      const latest = await fetchUpdates();
      if (!latest) return;

      const fresh = latest.filter(n => !knownIds.has(n.id));
      if (!fresh.length) return;

      notifications = mergedList(latest);
      latest.forEach(n => knownIds.add(n.id));
      renderNotifications();
      announce(fresh[0]);
    }, 60000);
  }

  startNotifications();

  // NEWSLETTER
  const subscribeForm = document.getElementById("subscribeForm");

  if (subscribeForm) {
    subscribeForm.addEventListener("submit", event => {
      event.preventDefault();
      const email = document.getElementById("subEmail").value.trim();

      window.location.href =
        "mailto:luniaiatslgroupe@gmail.com?subject=" +
        encodeURIComponent("Inscription aux actualités GLORY TSL GROUP") +
        "&body=" +
        encodeURIComponent("Bonjour, merci de m'ajouter à la liste d'information.\nMon adresse : " + email);

      showToast("Merci !", "Votre application mail s'ouvre pour confirmer votre inscription.", "success");
      subscribeForm.reset();
    });
  }

  // CURRENT YEAR
  document.getElementById("year").textContent =
    new Date().getFullYear();

});
