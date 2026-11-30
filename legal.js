// GLORY TSL GROUP - Script des pages d'informations légales
document.addEventListener("DOMContentLoaded", () => {
  const body = document.body;
  const themeToggle = document.getElementById("themeToggle");

  function readTheme() {
    try { return localStorage.getItem("glory-theme"); } catch (e) { return null; }
  }

  if (readTheme() === "dark") body.classList.add("dark");
  if (themeToggle) {
    themeToggle.textContent = body.classList.contains("dark") ? "☀️" : "🌙";
    themeToggle.addEventListener("click", () => {
      body.classList.toggle("dark");
      const isDark = body.classList.contains("dark");
      themeToggle.textContent = isDark ? "☀️" : "🌙";
      try { localStorage.setItem("glory-theme", isDark ? "dark" : "light"); } catch (e) {}
    });
  }

  const menuBtn = document.getElementById("menuBtn");
  const navigation = document.getElementById("navigation");
  if (menuBtn && navigation) {
    menuBtn.addEventListener("click", () => {
      navigation.classList.toggle("open");
      menuBtn.textContent = navigation.classList.contains("open") ? "✕" : "☰";
    });
  }

  const navbar = document.getElementById("navbar");
  const progress = document.getElementById("scrollProgress");
  const backTop = document.getElementById("backTop");

  function onScroll() {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (total > 0 ? (window.scrollY / total) * 100 : 0) + "%";
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 50);
    if (backTop) backTop.classList.toggle("show", window.scrollY > 400);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (backTop) backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
});

// Glory Assistant sur toutes les pages d'informations légales
(function () {
  if (window.__gloryAssistant) return;
  var s = document.createElement("script");
  s.src = "assistant.js";
  s.defer = true;
  document.head.appendChild(s);
})();
