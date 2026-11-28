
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
  const platforms = [];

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

    platformGrid.innerHTML = platforms.map(platform => `
      <article class="platform-card">
        <div class="platform-icon">${platform.icon}</div>
        <h3>${platform.name}</h3>
        <p>${platform.description}</p>
        <a href="${platform.url}"
           target="_blank"
           rel="noopener noreferrer">
          Visiter la plateforme →
        </a>
      </article>
    `).join("");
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
      contactForm.reset();
    });
  }

  // CURRENT YEAR
  document.getElementById("year").textContent =
    new Date().getFullYear();

});
