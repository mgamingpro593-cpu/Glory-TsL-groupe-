// Logique métier des commandes de sites web : sous-domaines, notifications, journal.
import { getDoc, patchDoc, createDoc, queryEq } from "./firebase.js";
import { trySend } from "./mail.js";
import { cfg } from "./config.js";
import { adminNewOrderEmail, clientAckEmail, statusEmail, paymentEmail, adminEventEmail } from "./templates.js";

export async function addEvent(orderId, ev) {
  return createDoc("siteOrders/" + orderId + "/events", null, { at: new Date(), ...ev });
}

// Réserve le sous-domaine demandé (création atomique : échoue si le nom existe déjà).
export async function reserveSubdomain(order) {
  if (!order.subdomain) return { name: "", status: "none" };
  if (order.subdomainStatus === "reserved" || order.subdomainStatus === "taken") return { name: order.subdomain, status: order.subdomainStatus };
  let status;
  try {
    await createDoc("subdomains", order.subdomain, { orderId: order.orderId, uid: order.uid, reservedAt: new Date() });
    status = "reserved";
  } catch (e) {
    if (e.status === 409) {
      const existing = await getDoc("subdomains/" + order.subdomain).catch(() => null);
      status = existing && existing.orderId === order.orderId ? "reserved" : "taken";
    } else throw e;
  }
  await patchDoc("siteOrders/" + order.orderId, { subdomainStatus: status });
  order.subdomainStatus = status;
  return { name: order.subdomain, status };
}

// Notifications de création : e-mail à l'administrateur + accusé de réception au client.
export async function notifyCreated(order, { force = false } = {}) {
  const c = cfg();
  const result = { admin: "skipped", client: "skipped" };
  const mine = await queryEq("siteOrders", "uid", order.uid, 60).catch(() => []);
  const since = Date.now() - 24 * 3600 * 1000;
  const recent = mine.filter(o => o.createdAt && new Date(o.createdAt).getTime() > since).length;
  const flagged = recent > 5;
  const patch = {};
  if (flagged && !order.flagged) patch.flagged = true;

  if (force || !order.adminNotifiedAt) {
    const m = adminNewOrderEmail(order, { flagged });
    const r = await trySend({ to: c.adminEmail, ...m, replyTo: order.contactEmail });
    result.admin = r.state;
    if (r.state === "sent") patch.adminNotifiedAt = new Date();
    if (r.error) result.adminError = r.error;
  }

  if (flagged) {
    result.client = "withheld";
  } else if (force || !order.ackSentAt) {
    const m = clientAckEmail(order);
    const r = await trySend({ to: order.contactEmail, ...m });
    result.client = r.state;
    if (r.state === "sent") patch.ackSentAt = new Date();
    if (r.error) result.clientError = r.error;
  }

  patch.emailState = { admin: result.admin, client: result.client, at: new Date() };
  await patchDoc("siteOrders/" + order.orderId, patch);
  return result;
}

export async function notifyStatus(order, args) {
  return trySend({ to: order.contactEmail, ...statusEmail(order, args) });
}
export async function notifyPayment(order, payment) {
  return trySend({ to: order.contactEmail, ...paymentEmail(order, payment) });
}
export async function notifyAdminEvent(order, what, detail) {
  return trySend({ to: cfg().adminEmail, ...adminEventEmail(order, what, detail), replyTo: order.contactEmail });
}
