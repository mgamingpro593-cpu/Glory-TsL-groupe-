// Actions administrateur sur les commandes : statut, devis, paiement, renvoi d'e-mails, libération de sous-domaine.
// Réservé à l'administrateur (adresse vérifiée = ADMIN_EMAIL).
import { route, send, readJson, rateLimit } from "./_lib/http.js";
import { requireAdmin } from "./_lib/admin.js";
import { firestoreConfigured, getDoc, patchDoc, createDoc, queryEq, deleteDoc } from "./_lib/firebase.js";
import { notifyCreated, notifyStatus, notifyPayment, addEvent } from "./_lib/orders.js";
import { checkLive } from "./_lib/live.js";
import { ORDER_STATUSES, ORDER_ID_RE, CURRENCIES, PAY_METHODS, todayIso } from "../site-config.js";

const fail = (res, status, error, detail) => send(res, status, detail ? { error, detail } : { error });
const text = (v, max) => String(v == null ? "" : v).trim().slice(0, max);

export default route(["POST"], async (req, res) => {
  if (!firestoreConfigured()) return fail(res, 503, "not_configured");
  const admin = await requireAdmin(req);
  if (!rateLimit("oa:" + admin.uid, 120, 60 * 1000)) return fail(res, 429, "too_many_requests");

  const body = await readJson(req);
  const action = String(body.action || "");
  const orderId = String(body.orderId || "");
  if (!ORDER_ID_RE.test(orderId)) return fail(res, 400, "invalid_order_id");
  const order = await getDoc("siteOrders/" + orderId);
  if (!order) return fail(res, 404, "order_not_found");
  order.orderId = order.orderId || orderId;
  const path = "siteOrders/" + orderId;

  // ------------------------------------------------------------ changement de statut
  if (action === "status") {
    const status = String(body.status || "");
    if (!ORDER_STATUSES.includes(status)) return fail(res, 400, "invalid_status");
    const note = text(body.note, 800);

    if (status === "Devis envoyé" && !order.quote) return fail(res, 409, "quote_required", "Créez d'abord un devis (formulaire « Envoyer un devis »).");
    if (status === "Paiement confirmé") {
      const pays = await queryEq("payments", "orderId", orderId, 5);
      if (!pays.length) return fail(res, 409, "payment_required", "Enregistrez d'abord le paiement reçu (formulaire « Enregistrer un paiement »).");
    }

    const patch = { status, statusUpdatedAt: new Date() };
    if (note) patch.adminNote = note;
    let liveUrl = order.liveUrl || "";

    if (status === "Site livré") {
      liveUrl = text(body.liveUrl || order.liveUrl, 300);
      if (!liveUrl) return fail(res, 409, "live_url_required", "Indiquez l'adresse du site livré.");
      const check = await checkLive(liveUrl);
      if (!check.ok) return fail(res, 409, "site_unreachable", "Livraison refusée : " + check.error + ". Un site n'est déclaré livré qu'après vérification réelle.");
      patch.liveUrl = check.finalUrl || liveUrl;
      patch.liveVerifiedAt = new Date();
      liveUrl = patch.liveUrl;
    }

    await patchDoc(path, patch);
    await addEvent(orderId, { kind: "status", status, note, by: admin.email });
    const mail = await notifyStatus({ ...order, ...patch }, { status, note, quote: order.quote, liveUrl: status === "Site livré" ? liveUrl : "" });
    return send(res, 200, { ok: true, status, email: mail.state, emailError: mail.error });
  }

  // ------------------------------------------------------------ devis
  if (action === "quote") {
    const amount = Number(body.amount);
    const currency = String(body.currency || "");
    const description = text(body.description, 1500);
    const validUntil = text(body.validUntil, 10);
    if (!(amount > 0 && amount <= 1e9)) return fail(res, 400, "invalid_amount");
    if (!CURRENCIES.includes(currency)) return fail(res, 400, "invalid_currency");
    if (description.length < 5) return fail(res, 400, "description_required");
    if (validUntil && (!/^\d{4}-\d{2}-\d{2}$/.test(validUntil) || validUntil < todayIso())) return fail(res, 400, "invalid_valid_until");

    const quote = { amount: Math.round(amount * 100) / 100, currency, description, validUntil, sentAt: new Date() };
    const patch = { quote, quoteAccepted: false, quoteAcceptedAt: null, quoteAcceptedNotifiedAt: null, status: "Devis envoyé", statusUpdatedAt: new Date() };
    await patchDoc(path, patch);
    await addEvent(orderId, { kind: "quote", status: "Devis envoyé", note: quote.amount + " " + currency, by: admin.email });
    const mail = await notifyStatus({ ...order, ...patch }, { status: "Devis envoyé", note: text(body.note, 800), quote });
    return send(res, 200, { ok: true, email: mail.state, emailError: mail.error });
  }

  // ------------------------------------------------------------ paiement
  if (action === "payment") {
    const amount = Number(body.amount);
    const currency = String(body.currency || "");
    const method = String(body.method || "");
    const reference = text(body.reference, 100);
    if (!(amount > 0 && amount <= 1e9)) return fail(res, 400, "invalid_amount");
    if (!CURRENCIES.includes(currency)) return fail(res, 400, "invalid_currency");
    if (!PAY_METHODS.includes(method)) return fail(res, 400, "invalid_method");
    if (reference.length < 3) return fail(res, 400, "reference_required", "Indiquez la référence de la transaction (minimum 3 caractères).");

    const payment = {
      orderId, uid: order.uid, clientEmail: order.contactEmail, amount: Math.round(amount * 100) / 100, currency, method, reference,
      note: text(body.note, 300), confirmedAt: new Date(), confirmedBy: admin.email
    };
    await createDoc("payments", null, payment);
    const patch = { status: "Paiement confirmé", statusUpdatedAt: new Date() };
    await patchDoc(path, patch);
    await addEvent(orderId, { kind: "payment", status: "Paiement confirmé", note: payment.amount + " " + currency + " (" + method + ")", by: admin.email });
    const mail = await notifyPayment({ ...order, ...patch }, payment);
    return send(res, 200, { ok: true, email: mail.state, emailError: mail.error });
  }

  // ------------------------------------------------------------ renvoi des e-mails de création
  if (action === "resend") {
    const result = await notifyCreated(order, { force: true });
    return send(res, 200, { ok: true, email: result });
  }

  // ------------------------------------------------------------ libération du sous-domaine
  if (action === "release-subdomain") {
    if (!order.subdomain) return fail(res, 409, "no_subdomain");
    const reg = await getDoc("subdomains/" + order.subdomain);
    if (reg && reg.orderId === orderId) await deleteDoc("subdomains/" + order.subdomain);
    await patchDoc(path, { subdomainStatus: "released" });
    await addEvent(orderId, { kind: "domain", status: order.status, note: "Sous-domaine libéré : " + order.subdomain, by: admin.email });
    return send(res, 200, { ok: true });
  }

  return fail(res, 400, "unknown_action");
});
