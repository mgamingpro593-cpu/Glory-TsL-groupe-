// Modèles d'e-mails. Toutes les valeurs saisies par les clients sont échappées.
import { escapeHtml as esc } from "./http.js";
import { ORDER_FIELDS, DELAY_MESSAGE, formatValue } from "../../site-config.js";
import { cfg } from "./config.js";

function layout(title, inner) {
  return '<!doctype html><html lang="fr"><body style="margin:0;background:#f5f6fa;font-family:Arial,Helvetica,sans-serif;color:#15172a">' +
    '<div style="max-width:640px;margin:0 auto;padding:24px 14px">' +
    '<div style="background:#7052e8;color:#fff;padding:18px 22px;border-radius:14px 14px 0 0;font-size:18px;font-weight:bold">GLORY TSL GROUP</div>' +
    '<div style="background:#fff;padding:24px 22px;border:1px solid #e7e9f0;border-top:0;border-radius:0 0 14px 14px;line-height:1.6;font-size:14px">' +
    '<h2 style="margin:0 0 14px;font-size:19px">' + esc(title) + "</h2>" + inner +
    '<p style="margin-top:26px;color:#72778b;font-size:12px">Besoin d\'aide ? Répondez simplement à cet e-mail.<br>GLORY TSL GROUP — Building the Future, One Platform at a Time.</p>' +
    "</div></div></body></html>";
}

export function answersRows(order) {
  const rows = [];
  for (const f of ORDER_FIELDS) {
    const v = formatValue(f.key, order[f.key]);
    if (v) rows.push({ section: f.section, label: f.label, value: v.slice(0, 1500) });
  }
  if (order.logoData) rows.push({ section: "Personnalisation", label: "Logo", value: "Image jointe à la commande (visible dans le tableau de bord)" });
  return rows;
}

export function answersHtml(order) {
  let out = "";
  let current = "";
  for (const r of answersRows(order)) {
    if (r.section !== current) {
      if (current) out += "</table>";
      current = r.section;
      out += '<h3 style="margin:18px 0 6px;font-size:14px;color:#7052e8">' + esc(r.section) + '</h3><table style="width:100%;border-collapse:collapse">';
    }
    out += '<tr><td style="padding:6px 8px;border-bottom:1px solid #e7e9f0;width:38%;color:#72778b;vertical-align:top">' + esc(r.label) +
      '</td><td style="padding:6px 8px;border-bottom:1px solid #e7e9f0;vertical-align:top;white-space:pre-wrap">' + esc(r.value) + "</td></tr>";
  }
  return out + (current ? "</table>" : "");
}

export function answersText(order) {
  let out = "";
  let current = "";
  for (const r of answersRows(order)) {
    if (r.section !== current) { current = r.section; out += "\n== " + r.section + " ==\n"; }
    out += r.label + " : " + r.value + "\n";
  }
  return out;
}

export function adminNewOrderEmail(order, { flagged = false } = {}) {
  const c = cfg();
  const title = "Nouvelle commande de site web " + order.orderId;
  const warn = flagged
    ? '<p style="background:#fff4e5;border:1px solid #ffd59a;padding:10px 12px;border-radius:8px"><b>⚠ Volume inhabituel :</b> ce compte a passé de nombreuses commandes en 24 h. Aucun accusé de réception n\'a été envoyé au client. Vérifiez avant de répondre.</p>'
    : "";
  const html = layout(title,
    warn +
    "<p><b>" + esc(order.siteName) + "</b> — " + esc(order.contactName) + " (" + esc(order.contactEmail) + ", WhatsApp " + esc(order.whatsapp) + ")</p>" +
    answersHtml(order) +
    '<p style="margin-top:20px"><a href="' + esc(c.siteUrl) + '/admin.html" style="background:#7052e8;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;display:inline-block">Ouvrir le tableau de bord</a></p>');
  const text = title + "\n" + (flagged ? "ATTENTION : volume inhabituel de commandes pour ce compte.\n" : "") +
    answersText(order) + "\nTableau de bord : " + c.siteUrl + "/admin.html\n";
  return { subject: "[Glory TSL] Nouvelle commande " + order.orderId + " — " + order.siteName, html, text };
}

export function clientAckEmail(order) {
  const c = cfg();
  const title = "Nous avons bien reçu votre commande";
  const html = layout(title,
    "<p>Bonjour " + esc(order.contactName) + ",</p>" +
    "<p>Merci de votre confiance. Votre demande de création de site web est enregistrée sous la référence <b>" + esc(order.orderId) + "</b>. " +
    "Aucun paiement n'est demandé avant l'envoi et l'acceptation d'un devis écrit.</p>" +
    '<p style="background:#f5f6fa;padding:12px 14px;border-radius:8px">' + esc(DELAY_MESSAGE) + "</p>" +
    "<p>Vous pouvez suivre l'avancement à tout moment : connectez-vous sur <a href=\"" + esc(c.siteUrl) + "\">" + esc(c.siteUrl.replace(/^https?:\/\//, "")) +
    "</a>, ouvrez votre profil puis « Mes sites web ».</p>" +
    "<h3 style=\"margin:20px 0 0;font-size:15px\">Récapitulatif de vos réponses</h3>" + answersHtml(order));
  const text = "Bonjour " + order.contactName + ",\n\nVotre demande de site web est enregistrée sous la référence " + order.orderId +
    ".\nAucun paiement n'est demandé avant l'acceptation d'un devis écrit.\n\n" + DELAY_MESSAGE +
    "\n\nSuivi : " + c.siteUrl + " (profil > Mes sites web)\n\nVos réponses :" + answersText(order);
  return { subject: "Commande " + order.orderId + " bien reçue — GLORY TSL GROUP", html, text };
}

function money(q) { return q ? Number(q.amount).toLocaleString("fr-FR") + " " + q.currency : ""; }

export function statusEmail(order, { status, note, quote, liveUrl }) {
  const c = cfg();
  const title = "Mise à jour de votre commande " + order.orderId;
  let extra = "";
  let extraText = "";
  if (status === "Devis envoyé" && quote) {
    extra += '<div style="border:1px solid #e7e9f0;border-radius:10px;padding:12px 14px;margin:12px 0"><b>Devis : ' + esc(money(quote)) + "</b><br>" +
      '<span style="white-space:pre-wrap">' + esc(quote.description || "") + "</span>" +
      (quote.validUntil ? "<br><small>Valable jusqu'au " + esc(quote.validUntil) + "</small>" : "") + "</div>" +
      "<p>Pour accepter ce devis, ouvrez « Mes sites web » sur notre site. Payez uniquement sur les numéros officiels de la page " +
      '<a href="' + esc(c.siteUrl) + '/paiement.html">Modalités de paiement</a>.</p>';
    extraText += "\nDevis : " + money(quote) + "\n" + (quote.description || "") + (quote.validUntil ? "\nValable jusqu'au " + quote.validUntil : "") +
      "\nPayez uniquement sur les numéros officiels : " + c.siteUrl + "/paiement.html\n";
  }
  if (status === "Site livré" && liveUrl) {
    extra += '<p><b>Votre site est en ligne :</b> <a href="' + esc(liveUrl) + '">' + esc(liveUrl) + "</a></p>";
    extraText += "\nVotre site est en ligne : " + liveUrl + "\n";
  }
  const html = layout(title,
    "<p>Bonjour " + esc(order.contactName) + ",</p>" +
    "<p>Le statut de votre commande <b>" + esc(order.orderId) + "</b> (" + esc(order.siteName) + ') est maintenant : <b style="color:#7052e8">' + esc(status) + "</b>.</p>" +
    (note ? '<p style="background:#f5f6fa;padding:10px 12px;border-radius:8px;white-space:pre-wrap">' + esc(note) + "</p>" : "") + extra);
  const text = "Bonjour " + order.contactName + ",\n\nStatut de votre commande " + order.orderId + " (" + order.siteName + ") : " + status + "\n" +
    (note ? "\n" + note + "\n" : "") + extraText;
  return { subject: "Commande " + order.orderId + " : " + status, html, text };
}

export function paymentEmail(order, p) {
  const title = "Paiement confirmé — commande " + order.orderId;
  const html = layout(title,
    "<p>Bonjour " + esc(order.contactName) + ",</p><p>Nous confirmons la réception de votre paiement de <b>" + esc(Number(p.amount).toLocaleString("fr-FR") + " " + p.currency) +
    "</b> (" + esc(p.method) + (p.reference ? ", réf. " + esc(p.reference) : "") + ") pour la commande <b>" + esc(order.orderId) + "</b>. Le développement de votre site peut commencer.</p>" +
    '<p style="background:#f5f6fa;padding:12px 14px;border-radius:8px">' + esc(DELAY_MESSAGE) + "</p>");
  const text = "Bonjour " + order.contactName + ",\n\nPaiement confirmé : " + p.amount + " " + p.currency + " (" + p.method + (p.reference ? ", réf. " + p.reference : "") +
    ") pour la commande " + order.orderId + ".\n\n" + DELAY_MESSAGE + "\n";
  return { subject: "Paiement confirmé — commande " + order.orderId, html, text };
}

export function adminEventEmail(order, what, detail) {
  const c = cfg();
  const title = what + " — " + order.orderId;
  const html = layout(title, "<p><b>" + esc(order.siteName) + "</b> — " + esc(order.contactName) + " (" + esc(order.contactEmail) + ")</p><p style=\"white-space:pre-wrap\">" + esc(detail) +
    '</p><p><a href="' + esc(c.siteUrl) + '/admin.html">Ouvrir le tableau de bord</a></p>');
  return { subject: "[Glory TSL] " + what + " — " + order.orderId, html, text: title + "\n" + detail + "\n" + c.siteUrl + "/admin.html\n" };
}
