// Envoi d'e-mails. Deux fournisseurs possibles, choisis selon les variables d'environnement :
//  1. Gmail (SMTP) : GMAIL_USER + GMAIL_APP_PASSWORD (mot de passe d'application Google, jamais le mot de passe du compte)
//  2. Resend (API) : RESEND_API_KEY + MAIL_FROM
import { cfg } from "./config.js";
import { oneLine } from "./http.js";

export function mailProvider() {
  const c = cfg();
  if (c.gmailUser && c.gmailPass) return "gmail";
  if (c.resendKey && c.mailFrom) return "resend";
  return null;
}

export async function sendMail({ to, subject, html, text, replyTo }) {
  const c = cfg();
  const provider = mailProvider();
  if (!provider) throw Object.assign(new Error("mail_not_configured"), { code: "mail_not_configured" });

  const recipients = (Array.isArray(to) ? to : [to]).map(x => String(x || "").trim()).filter(Boolean);
  if (!recipients.length || recipients.some(x => !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(x))) {
    throw Object.assign(new Error("invalid_recipient"), { code: "invalid_recipient" });
  }
  const subj = oneLine(subject, 200);

  if (provider === "gmail") {
    let nodemailer;
    try { nodemailer = (await import("nodemailer")).default; }
    catch (e) { throw Object.assign(new Error("nodemailer_missing"), { code: "nodemailer_missing" }); }
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user: c.gmailUser, pass: c.gmailPass } });
    const info = await transport.sendMail({
      from: '"GLORY TSL GROUP" <' + c.gmailUser + ">",
      to: recipients.join(", "),
      subject: subj, text, html,
      replyTo: replyTo || c.adminEmail
    });
    return { provider, id: info && info.messageId };
  }

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + c.resendKey, "Content-Type": "application/json" },
    body: JSON.stringify({ from: c.mailFrom, to: recipients, subject: subj, html, text, reply_to: replyTo || c.adminEmail })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error("mail_rejected"), { code: "mail_rejected", detail: j && (j.message || j.name) });
  return { provider, id: j.id };
}

// Enveloppe sûre : ne lève jamais, retourne un état honnête.
export async function trySend(msg) {
  if (!mailProvider()) return { state: "not_configured" };
  try { const r = await sendMail(msg); return { state: "sent", provider: r.provider }; }
  catch (e) { return { state: "failed", error: e.code || e.message }; }
}
