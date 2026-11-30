// Appelé par le navigateur après la création d'une commande (ou d'un événement client).
// Corps : { orderId, event?: "created" | "quote-accepted" | "payment-ref" } + en-tête Authorization: Bearer <jeton Firebase>.
import { route, send, readJson, bearer, rateLimit } from "./_lib/http.js";
import { firestoreConfigured, requireUser, getDoc, patchDoc } from "./_lib/firebase.js";
import { reserveSubdomain, notifyCreated, notifyAdminEvent } from "./_lib/orders.js";
import { mailProvider } from "./_lib/mail.js";
import { ORDER_ID_RE } from "../site-config.js";

export default route(["POST"], async (req, res) => {
  if (!firestoreConfigured()) return send(res, 503, { error: "not_configured" });
  const user = await requireUser(req, bearer);
  if (!user.emailVerified) return send(res, 403, { error: "email_not_verified" });
  if (!rateLimit("oc:" + user.uid, 15, 10 * 60 * 1000)) return send(res, 429, { error: "too_many_requests" });

  const body = await readJson(req);
  const orderId = String(body.orderId || "");
  if (!ORDER_ID_RE.test(orderId)) return send(res, 400, { error: "invalid_order_id" });

  const order = await getDoc("siteOrders/" + orderId);
  if (!order || order.uid !== user.uid) return send(res, 404, { error: "order_not_found" });
  order.orderId = order.orderId || orderId;

  const event = String(body.event || "created");

  if (event === "created") {
    const subdomain = await reserveSubdomain(order);
    const email = await notifyCreated(order);
    return send(res, 200, { ok: true, orderId, subdomain, email, mailConfigured: !!mailProvider() });
  }

  if (event === "quote-accepted") {
    if (order.quoteAccepted !== true) return send(res, 409, { error: "quote_not_accepted" });
    if (order.quoteAcceptedNotifiedAt) return send(res, 200, { ok: true, already: true });
    const r = await notifyAdminEvent(order, "Devis accepté", "Le client a accepté le devis (" + (order.quote ? order.quote.amount + " " + order.quote.currency : "montant non renseigné") + "). Vous pouvez confirmer son paiement dans le tableau de bord.");
    if (r.state === "sent") await patchDoc("siteOrders/" + orderId, { quoteAcceptedNotifiedAt: new Date() });
    return send(res, 200, { ok: true, email: r.state });
  }

  if (event === "payment-ref") {
    if (!order.paymentRef) return send(res, 409, { error: "no_payment_reference" });
    if (order.paymentRefNotified === order.paymentRef) return send(res, 200, { ok: true, already: true });
    const r = await notifyAdminEvent(order, "Référence de paiement reçue", "Référence indiquée par le client : " + order.paymentRef + "\nVérifiez la transaction avant de confirmer le paiement.");
    if (r.state === "sent") await patchDoc("siteOrders/" + orderId, { paymentRefNotified: order.paymentRef });
    return send(res, 200, { ok: true, email: r.state });
  }

  return send(res, 400, { error: "unknown_event" });
});
