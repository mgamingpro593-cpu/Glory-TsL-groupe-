// GLORY TSL GROUP - Bouton d'aide flottant : réponses aux questions importantes
(function () {
  "use strict";

  // [question, réponse, texte du lien (facultatif), adresse du lien (facultatif)]
  var QA = [
    ["Comment créer mon site ?",
      "Connectez-vous, cliquez sur « Créer mon site » dans la section Offres, choisissez le service, décrivez votre projet et choisissez l'adresse de votre page. Elle est générée en moins d'une minute.",
      "Voir les offres", "index.html#offers"],
    ["Combien ça coûte ?",
      "Le prix et le délai de chaque prestation sont indiqués dans la section Offres et sur la page Tarifs, et confirmés par écrit sur le devis avant tout paiement.",
      "Voir les tarifs", "tarifs.html"],
    ["Comment payer ?",
      "Par M-Pesa, Orange Money ou Airtel Money, uniquement sur les numéros officiels indiqués sur la page Modalités de paiement. Ne payez jamais sur un autre numéro.",
      "Modalités de paiement", "paiement.html"],
    ["Comment suivre ma commande ?",
      "Connectez-vous, ouvrez votre profil puis « Mes commandes » : le statut et les notes de l'équipe s'y affichent.", null, null],
    ["Garantissez-vous des résultats ?",
      "Non. Nous ne promettons aucun résultat financier et nous ne vendons ni faux abonnés, ni faux avis.", null, null],
    ["Que faire si je trouve un bug ?",
      "Ouvrez votre profil puis « Signaler un bug » : décrivez le problème et notre équipe l'examinera.", null, null],
    ["Mes données sont-elles protégées ?",
      "Elles ne sont pas vendues et servent uniquement à répondre à vos demandes et à gérer vos commandes.",
      "Politique de confidentialité", "confidentialite.html"],
    ["Comment vous contacter ?",
      "Par le formulaire de contact ou par e-mail à luniaiatslgroupe@gmail.com. Réponse sous 48 heures ouvrées.",
      "Formulaire de contact", "index.html#contact"]
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var btn = el("button", "help-float");
  btn.type = "button";
  btn.setAttribute("aria-label", "Questions importantes");
  btn.setAttribute("aria-expanded", "false");
  btn.textContent = "?";

  var panel = el("div", "help-panel");
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Questions importantes");

  var head = el("div", "help-head");
  head.appendChild(el("strong", "", "Questions importantes"));
  var close = el("button", "help-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Fermer");
  head.appendChild(close);
  panel.appendChild(head);

  var list = el("div", "help-list");
  QA.forEach(function (qa) {
    var d = el("details", "help-item");
    d.appendChild(el("summary", "", qa[0]));
    d.appendChild(el("p", "", qa[1]));
    if (qa[2]) {
      var a = el("a", "", qa[2]);
      a.href = qa[3];
      d.appendChild(a);
    }
    list.appendChild(d);
  });
  panel.appendChild(list);

  var foot = el("div", "help-foot");
  foot.appendChild(el("span", "", "Autre question ?"));
  var mail = el("a", "", "Nous écrire");
  mail.href = "index.html#contact";
  foot.appendChild(mail);
  var wa = el("a", "", "WhatsApp");
  wa.target = "_blank";
  wa.rel = "noopener noreferrer";
  wa.hidden = true;
  foot.appendChild(wa);
  panel.appendChild(foot);

  function toggle(open) {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.textContent = open ? "×" : "?";
    if (open) {
      var w = document.getElementById("waBtn");
      if (w && !w.hidden && w.href) { wa.href = w.href; wa.hidden = false; }
    }
  }

  btn.addEventListener("click", function () { toggle(panel.hidden); });
  close.addEventListener("click", function () { toggle(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") toggle(false); });
  document.addEventListener("click", function (e) {
    if (!panel.hidden && !panel.contains(e.target) && e.target !== btn) toggle(false);
  });

  document.body.appendChild(panel);
  document.body.appendChild(btn);
})();
