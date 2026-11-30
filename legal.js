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

  // Notifications à l'écran (émises par auth.js, account.js, orders.js, builder.js)
  window.addEventListener("glory-toast", event => {
    const d = event.detail || {};
    let stack = document.getElementById("toastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      stack.id = "toastStack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    const toast = document.createElement("div");
    toast.className = "toast" + (d.type ? " " + d.type : "");
    const box = document.createElement("div");
    box.className = "toast-text";
    const strong = document.createElement("strong");
    strong.textContent = d.title || "";
    const p = document.createElement("p");
    p.textContent = d.text || "";
    box.append(strong, p);
    const close = document.createElement("button");
    close.type = "button";
    close.className = "toast-close";
    close.setAttribute("aria-label", "Fermer");
    close.textContent = "×";
    const dismiss = () => { toast.classList.add("leaving"); setTimeout(() => toast.remove(), 300); };
    close.addEventListener("click", dismiss);
    toast.append(box, close);
    stack.appendChild(toast);
    setTimeout(dismiss, 6500);
  });
});
