// GLORY TSL GROUP - Glory Assistant : bouton flottant + fenêtre de discussion (toutes les pages).
// Les réponses viennent du serveur (/api/assistant) qui détient la clé de l'API d'IA : aucune clé ici.
// Si le serveur n'est pas configuré, la fenêtre l'indique honnêtement (aucune réponse simulée).
(function () {
  "use strict";
  if (window.__gloryAssistant) return;
  window.__gloryAssistant = true;

  var KEY = "glory-assistant-v1";
  var MAX_HISTORY = 12;
  var CONTACT = "luniaiatslgroupe@gmail.com";
  var GREETING = "Bonjour, je suis **Glory Assistant**. Je peux vous présenter nos services et nos tarifs, vous expliquer comment passer commande et vous aider à choisir. Que souhaitez-vous savoir ?";
  var CHIPS = ["Quels sont vos services ?", "Combien coûte un site web ?", "Comment passer commande ?", "Aidez-moi à choisir un service"];

  var history = [];
  var busy = false;
  var controller = null;

  try { history = JSON.parse(sessionStorage.getItem(KEY) || "[]").filter(function (m) { return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"; }).slice(-MAX_HISTORY); } catch (e) { history = []; }
  function persist() { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-MAX_HISTORY))); } catch (e) { /* ignoré */ } }

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ------------------------------------------------------------ rendu minimal (gras, listes) sans innerHTML
  function inline(parent, text) {
    String(text).split(/(\*\*[^*]+\*\*)/g).forEach(function (part) {
      if (!part) return;
      if (/^\*\*[^*]+\*\*$/.test(part)) parent.appendChild(h("strong", "", part.slice(2, -2)));
      else parent.appendChild(document.createTextNode(part));
    });
  }
  function renderRich(box, text) {
    box.textContent = "";
    var ul = null;
    String(text).split("\n").forEach(function (line) {
      var m = /^\s*[-•*]\s+(.*)$/.exec(line);
      if (m) {
        if (!ul) { ul = h("ul"); box.appendChild(ul); }
        var li = h("li"); inline(li, m[1]); ul.appendChild(li);
        return;
      }
      ul = null;
      if (!line.trim()) return;
      var p = h("p"); inline(p, line); box.appendChild(p);
    });
  }

  // ------------------------------------------------------------ interface
  var fab = h("button", "ga-fab");
  fab.type = "button";
  fab.setAttribute("aria-label", "Ouvrir Glory Assistant");
  fab.setAttribute("aria-expanded", "false");
  fab.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/></svg><span>Glory Assistant</span>';

  var panel = h("section", "ga-panel");
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Glory Assistant");
  panel.setAttribute("data-no-i18n", "");

  var head = h("div", "ga-head");
  var title = h("div");
  title.appendChild(h("strong", "", "Glory Assistant"));
  title.appendChild(h("small", "", "Assistant IA de GLORY TSL GROUP"));
  var closeBtn = h("button", "ga-close", "×");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Fermer");
  head.appendChild(title);
  head.appendChild(closeBtn);

  var msgs = h("div", "ga-msgs");
  msgs.setAttribute("role", "log");
  msgs.setAttribute("aria-live", "polite");
  var chips = h("div", "ga-chips");

  var form = h("form", "ga-form");
  var input = h("textarea");
  input.rows = 1;
  input.maxLength = 1000;
  input.placeholder = "Écrivez votre question…";
  input.setAttribute("aria-label", "Votre message");
  var send = h("button", "", "➤");
  send.type = "submit";
  send.setAttribute("aria-label", "Envoyer");
  form.appendChild(input);
  form.appendChild(send);

  var foot = h("div", "ga-foot", "Réponses générées par IA à partir des informations de GLORY TSL GROUP. Les prix et délais sont confirmés par écrit sur le devis.");

  panel.appendChild(head);
  panel.appendChild(msgs);
  panel.appendChild(chips);
  panel.appendChild(form);
  panel.appendChild(foot);

  function mount() {
    document.body.appendChild(panel);
    document.body.appendChild(fab);
    renderAll();
  }

  function scrollDown() { msgs.scrollTop = msgs.scrollHeight; }

  function addMsg(role, text) {
    var box = h("div", "ga-msg " + (role === "user" ? "user" : "bot"));
    if (role === "user") box.textContent = text; else renderRich(box, text);
    msgs.appendChild(box);
    scrollDown();
    return box;
  }

  function orderButton() {
    var b = h("button", "ga-cta", "Créer mon site web");
    b.type = "button";
    b.addEventListener("click", function () {
      panel.hidden = true; fab.setAttribute("aria-expanded", "false");
      if (document.getElementById("siteWizardModal")) window.dispatchEvent(new CustomEvent("glory-open-wizard"));
      else location.href = "index.html?commande=site";
    });
    return b;
  }

  function splitMarker(text) {
    var wants = /\[\[ORDER\]\]/.test(text);
    return { text: text.replace(/\[\[ORDER\]\]/g, "").replace(/\[\[ERROR\]\]/g, "").trim(), order: wants, error: /\[\[ERROR\]\]/.test(text) };
  }

  function renderAll() {
    msgs.textContent = "";
    addMsg("assistant", GREETING);
    history.forEach(function (m) {
      var s = splitMarker(m.content);
      addMsg(m.role, s.text);
      if (m.role === "assistant" && s.order) msgs.appendChild(orderButton());
    });
    chips.textContent = "";
    if (!history.length) {
      CHIPS.forEach(function (c) {
        var b = h("button", "ga-chip", c);
        b.type = "button";
        b.addEventListener("click", function () { ask(c); });
        chips.appendChild(b);
      });
    }
    scrollDown();
  }

  function setBusy(v) {
    busy = v;
    send.disabled = v;
    input.disabled = v;
  }

  function errorText(status) {
    if (status === 503) return "L'assistant n'est pas encore activé sur ce site. Vous pouvez nous écrire à " + CONTACT + " : nous répondons sous 48 heures ouvrées.";
    if (status === 429) return "Vous avez envoyé beaucoup de messages. Patientez quelques minutes avant de réessayer.";
    if (status === 413 || status === 400) return "Ce message n'a pas pu être traité. Reformulez plus court, ou écrivez-nous à " + CONTACT + ".";
    return "Je n'arrive pas à répondre pour le moment. Réessayez dans un instant ou écrivez-nous à " + CONTACT + ".";
  }

  async function ask(text) {
    text = String(text || "").trim();
    if (!text || busy) return;
    chips.textContent = "";
    history.push({ role: "user", content: text.slice(0, 1000) });
    addMsg("user", text);
    input.value = "";
    setBusy(true);

    var bubble = h("div", "ga-msg bot");
    var typing = h("span", "ga-typing");
    bubble.appendChild(typing);
    msgs.appendChild(bubble);
    scrollDown();

    var acc = "";
    var failed = 0;
    controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 50000);
    try {
      var res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-MAX_HISTORY) }),
        signal: controller.signal
      });
      if (!res.ok) { failed = res.status; }
      else if (!res.body || !res.body.getReader) {
        acc = await res.text();
        renderRich(bubble, splitMarker(acc).text);
      } else {
        var reader = res.body.getReader();
        var dec = new TextDecoder();
        for (;;) {
          var chunk = await reader.read();
          if (chunk.done) break;
          acc += dec.decode(chunk.value, { stream: true });
          renderRich(bubble, splitMarker(acc).text.replace(/\[\[[A-Z]*$/, ""));
          scrollDown();
        }
      }
    } catch (e) {
      failed = failed || 502;
    } finally {
      clearTimeout(timer);
    }

    var parsed = splitMarker(acc);
    if (failed || (!parsed.text && !acc)) {
      bubble.className = "ga-msg bot err";
      bubble.textContent = errorText(failed || 502);
      history.pop(); // la question n'a pas reçu de réponse : on ne la garde pas dans l'historique
    } else {
      if (parsed.error) { var note = h("p", "", "La réponse a été interrompue. Reposez votre question si nécessaire."); bubble.appendChild(note); }
      history.push({ role: "assistant", content: acc.replace(/\[\[ERROR\]\]/g, "").trim() });
      if (parsed.order) msgs.appendChild(orderButton());
    }
    persist();
    setBusy(false);
    scrollDown();
    if (!panel.hidden) input.focus();
  }

  function open() {
    panel.hidden = false;
    fab.setAttribute("aria-expanded", "true");
    scrollDown();
    setTimeout(function () { input.focus(); }, 50);
  }
  function close() {
    panel.hidden = true;
    fab.setAttribute("aria-expanded", "false");
    fab.focus();
  }

  fab.addEventListener("click", function () { panel.hidden ? open() : close(); });
  closeBtn.addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) close(); });
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input.value); }
  });
  input.addEventListener("input", function () {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 90) + "px";
  });

  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
