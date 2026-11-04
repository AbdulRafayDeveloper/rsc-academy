"use client";
/**
 * Demo Stripe webhook processor (M5.2). Idempotent: an event ID is processed once;
 * replays are recorded as duplicates and change nothing (checklist #8).
 */
import type { DemoDB, Order, Product, Subscription, WebhookType } from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO, nowMs, DAY_MS } from "@/lib/demo-db/clock";
import { formatDate, formatGBP, uid } from "@/lib/utils";
import { latency, requireStaff, ServiceError } from "./_base";
import { sendEmail } from "./email";
import { writeAudit } from "./audit";

export interface WebhookInput {
  id: string;
  type: WebhookType;
  payload: Record<string, unknown>;
}

const vatOf = (gross: number, ratePct: number) => Math.round(gross - gross / (1 + ratePct / 100));
const firstName = (n: string) => n.split(" ")[0];

export function addPeriod(fromIso: string, interval: "month" | "year" | undefined): string {
  const d = new Date(fromIso);
  if (interval === "year") d.setUTCFullYear(d.getUTCFullYear() + 1);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString();
}

export function orderAmount(p: Product, extraSeats: number) {
  return p.pricePence + extraSeats * (p.extraChildPricePence ?? 0);
}

function issueReceipt(db: DemoDB, parentId: string, paymentId: string, description: string, amount: number) {
  const n = db.receipts.length + 1;
  const r = {
    id: uid("rcpt"),
    number: `RCPT-${new Date(nowMs()).getUTCFullYear()}-${n.toString().padStart(4, "0")}`,
    parentId,
    paymentId,
    description,
    amountPence: amount,
    vatPence: vatOf(amount, db.settings.vatRatePct),
    issuedAt: nowISO(),
  };
  db.receipts.unshift(r);
  return r;
}

function handleCheckoutCompleted(db: DemoDB, evt: WebhookInput): string {
  const orderId = String(evt.payload.orderId ?? "");
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return `Order ${orderId} not found; ignored.`;
  if (order.status === "paid") return `Order ${order.number} was already paid; no change.`;
  const product = db.products.find((p) => p.id === order.productId);
  const parent = db.parents.find((p) => p.id === order.parentId);
  if (!product || !parent) return "Unknown product or parent; ignored.";
  const now = nowISO();
  order.status = "paid";
  order.paidAt = now;
  order.events.push({ at: now, type: "checkout.session.completed", note: evt.id }, { at: now, type: "access.granted" }, { at: now, type: "receipt.emailed" });

  const brand = String(evt.payload.cardBrand ?? parent.card?.brand ?? "Visa");
  const last4 = String(evt.payload.cardLast4 ?? parent.card?.last4 ?? "4242");
  const payment = { id: uid("pay"), orderId: order.id, parentId: parent.id, amountPence: order.amountPence, status: "succeeded" as const, at: now, cardBrand: brand, cardLast4: last4 };
  db.payments.unshift(payment);
  const seats = product.childSeats + order.extraSeats;
  const receipt = issueReceipt(db, parent.id, payment.id, `${product.title}${seats > 1 ? ` (${seats} children)` : ""}`, order.amountPence);

  let subscriptionId: string | undefined;
  if (product.accessType === "subscription") {
    // Replace an existing plan subscription (upgrade path) rather than stacking.
    const sub: Subscription = {
      id: uid("sub"),
      parentId: parent.id,
      productId: product.id,
      status: "active",
      seats,
      currentPeriodStart: now,
      currentPeriodEnd: addPeriod(now, product.interval),
      createdAt: now,
    };
    db.subscriptions.unshift(sub);
    subscriptionId = sub.id;
  }
  // Auto-assign to the only child when there is exactly one and a free seat
  const kids = db.children.filter((c) => c.parentId === parent.id);
  const assigned = kids.length > 0 && kids.length <= seats ? kids.map((k) => k.id) : [];
  db.entitlements.unshift({
    id: uid("ent"),
    parentId: parent.id,
    productId: product.id,
    orderId: order.id,
    subscriptionId,
    courseIds: [...product.unlocks.courseIds],
    assessmentIds: [...product.unlocks.assessmentIds],
    workbookIds: [...product.unlocks.workbookIds],
    seats,
    assignedChildIds: assigned,
    startsAt: now,
    endsAt: product.accessType === "fixed_days" && product.fixedDays ? new Date(nowMs() + product.fixedDays * DAY_MS).toISOString() : undefined,
    source: subscriptionId ? "subscription" : "purchase",
  });

  sendEmail(db, {
    template: "payment_success",
    to: parent.email,
    trigger: "checkout.session.completed",
    subject: `Payment received: ${product.title}`,
    data: { name: firstName(parent.name), product: product.title, amount: formatGBP(order.amountPence), receipt: receipt.number },
    actionUrl: `/parent/billing/receipts/${receipt.id}`,
  });
  db.notifications.unshift({ id: uid("n"), parentId: parent.id, kind: "payment", title: `Payment received: ${product.title}`, body: `${formatGBP(order.amountPence)} paid. Receipt ${receipt.number}.`, at: now, read: false, href: `/parent/billing/receipts/${receipt.id}` });
  return `Order ${order.number} paid; access granted${subscriptionId ? " and subscription started" : ""}.`;
}

function findSub(db: DemoDB, evt: WebhookInput) {
  const id = String(evt.payload.subscriptionId ?? "");
  return db.subscriptions.find((s) => s.id === id);
}

function handlePaymentFailed(db: DemoDB, evt: WebhookInput): string {
  const sub = findSub(db, evt);
  if (!sub) return "Subscription not found; ignored.";
  const parent = db.parents.find((p) => p.id === sub.parentId)!;
  const product = db.products.find((p) => p.id === sub.productId)!;
  const amount = orderAmount(product, Math.max(0, sub.seats - product.childSeats));
  const now = nowISO();
  db.payments.unshift({ id: uid("pay"), subscriptionId: sub.id, parentId: parent.id, amountPence: amount, status: "failed", at: now, cardBrand: parent.card?.brand ?? "Card", cardLast4: parent.card?.last4 ?? "0000" });
  if (sub.status === "past_due_grace") return "Already in grace period; payment failure recorded.";
  sub.status = "past_due_grace";
  sub.graceEndsAt = new Date(nowMs() + db.settings.gracePeriodDays * DAY_MS).toISOString();
  sendEmail(db, { template: "payment_failed", to: parent.email, trigger: "invoice.payment_failed", data: { name: firstName(parent.name), amount: formatGBP(amount), graceDays: String(db.settings.gracePeriodDays), date: formatDate(sub.graceEndsAt) }, actionUrl: "/parent/billing" });
  db.notifications.unshift({ id: uid("n"), parentId: parent.id, kind: "payment", title: "Payment failed", body: `Update your card by ${formatDate(sub.graceEndsAt)} to keep access.`, at: now, read: false, href: "/parent/billing" });
  return `Payment failed; grace period until ${formatDate(sub.graceEndsAt)}.`;
}

function handleInvoicePaid(db: DemoDB, evt: WebhookInput): string {
  const sub = findSub(db, evt);
  if (!sub) return "Subscription not found; ignored.";
  const parent = db.parents.find((p) => p.id === sub.parentId)!;
  const product = db.products.find((p) => p.id === sub.productId)!;
  const amount = orderAmount(product, Math.max(0, sub.seats - product.childSeats));
  const start = new Date(sub.currentPeriodEnd).getTime() > nowMs() ? sub.currentPeriodEnd : nowISO();
  sub.currentPeriodStart = start;
  sub.currentPeriodEnd = addPeriod(start, product.interval);
  sub.status = "active";
  sub.graceEndsAt = undefined;
  const pay = { id: uid("pay"), subscriptionId: sub.id, parentId: parent.id, amountPence: amount, status: "succeeded" as const, at: nowISO(), cardBrand: parent.card?.brand ?? "Visa", cardLast4: parent.card?.last4 ?? "4242" };
  db.payments.unshift(pay);
  const r = issueReceipt(db, parent.id, pay.id, `${product.title} renewal${sub.seats > 1 ? ` (${sub.seats} children)` : ""}`, amount);
  sendEmail(db, { template: "payment_success", to: parent.email, trigger: "invoice.paid", subject: `Payment received: ${product.title} renewal`, data: { name: firstName(parent.name), product: `${product.title} renewal`, amount: formatGBP(amount), receipt: r.number }, actionUrl: `/parent/billing/receipts/${r.id}` });
  return `Subscription renewed until ${formatDate(sub.currentPeriodEnd)}.`;
}

function handleSubDeleted(db: DemoDB, evt: WebhookInput): string {
  const sub = findSub(db, evt);
  if (!sub) return "Subscription not found; ignored.";
  if (sub.status === "cancelled") return "Already cancelled; no change.";
  sub.status = "cancelled";
  sub.cancelledAt = nowISO();
  const parent = db.parents.find((p) => p.id === sub.parentId)!;
  sendEmail(db, { template: "cancellation", to: parent.email, trigger: "customer.subscription.deleted", data: { name: firstName(parent.name), date: formatDate(nowISO()) } });
  return "Subscription cancelled; access stopped.";
}

function handleRefund(db: DemoDB, evt: WebhookInput): string {
  const order = db.orders.find((o) => o.id === String(evt.payload.orderId ?? ""));
  if (!order) return "Order not found; ignored.";
  if (order.status === "refunded") return `Order ${order.number} already refunded; no change.`;
  const now = nowISO();
  order.status = "refunded";
  order.refundedAt = now;
  order.events.push({ at: now, type: "charge.refunded", note: evt.id }, { at: now, type: "access.revoked", note: String(evt.payload.reason ?? "Refunded") });
  db.payments.filter((p) => p.orderId === order.id && p.status === "succeeded").forEach((p) => (p.status = "refunded"));
  db.entitlements.filter((e) => e.orderId === order.id && !e.revokedAt).forEach((e) => {
    e.revokedAt = now;
    e.revokedReason = "Refunded";
    if (e.subscriptionId) {
      const s = db.subscriptions.find((x) => x.id === e.subscriptionId);
      if (s) {
        s.status = "cancelled";
        s.cancelledAt = now;
      }
    }
  });
  const parent = db.parents.find((p) => p.id === order.parentId)!;
  const product = db.products.find((p) => p.id === order.productId);
  sendEmail(db, { template: "refund", to: parent.email, trigger: "charge.refunded", data: { name: firstName(parent.name), amount: formatGBP(order.amountPence), product: product?.title ?? "your purchase" } });
  db.notifications.unshift({ id: uid("n"), parentId: parent.id, kind: "payment", title: "Refund processed", body: `${formatGBP(order.amountPence)} refunded for ${product?.title}. Access has been removed.`, at: now, read: false, href: "/parent/purchases" });
  return `Order ${order.number} refunded; access removed immediately.`;
}

/** Pure on db (call inside mutateDB). Returns a human-readable result. */
export function processWebhookEvent(db: DemoDB, evt: WebhookInput): string {
  const seen = db.webhookEvents.find((e) => e.id === evt.id && !e.duplicate);
  if (seen) {
    const result = `Duplicate event ${evt.id} ignored (already processed). No new order, no access change.`;
    db.webhookEvents.unshift({ id: evt.id, type: evt.type, receivedAt: nowISO(), processedAt: nowISO(), duplicate: true, payload: evt.payload, result });
    return result;
  }
  let result: string;
  switch (evt.type) {
    case "checkout.session.completed":
      result = handleCheckoutCompleted(db, evt);
      break;
    case "invoice.payment_failed":
      result = handlePaymentFailed(db, evt);
      break;
    case "invoice.paid":
      result = handleInvoicePaid(db, evt);
      break;
    case "customer.subscription.deleted":
      result = handleSubDeleted(db, evt);
      break;
    case "charge.refunded":
      result = handleRefund(db, evt);
      break;
  }
  db.webhookEvents.unshift({ id: evt.id, type: evt.type, receivedAt: nowISO(), processedAt: nowISO(), duplicate: false, payload: evt.payload, result });
  return result;
}

export const newEventId = () => `evt_demo_${Math.random().toString(36).slice(2, 12)}`;

/** Admin webhook simulator. Reuse `duplicateOf` to replay the same event ID. */
export async function simulateWebhook(
  type: WebhookType,
  opts: { parentEmail?: string; orderId?: string; subscriptionId?: string; duplicateOf?: string } = {},
): Promise<{ eventId: string; result: string }> {
  await latency();
  requireStaff(["ops_admin"]);
  const db = getDB();
  let payload: Record<string, unknown> = {};
  let eventId = opts.duplicateOf ?? newEventId();
  if (opts.duplicateOf) {
    const prev = db.webhookEvents.find((e) => e.id === opts.duplicateOf);
    if (!prev) throw new ServiceError("No event with that ID to replay.", "not_found");
    payload = prev.payload;
    type = prev.type;
  } else {
    const parent = opts.parentEmail ? db.parents.find((p) => p.email === opts.parentEmail) : undefined;
    const sub = opts.subscriptionId
      ? db.subscriptions.find((s) => s.id === opts.subscriptionId)
      : db.subscriptions.find((s) => s.parentId === parent?.id && s.status !== "cancelled");
    if (type === "checkout.session.completed") {
      let order = opts.orderId ? db.orders.find((o) => o.id === opts.orderId) : undefined;
      if (!order) {
        // create a pending order for the parent for the cheapest workbook
        const p = parent ?? db.parents.find((x) => x.email === "new@demo.rsc-academy.test")!;
        const prod = db.products.find((x) => x.type === "workbook" && x.status === "live")!;
        const id = uid("ord");
        mutateDB((d) => {
          d.orders.unshift({ id, number: `RSC-${10001 + d.orders.length}`, parentId: p.id, productId: prod.id, extraSeats: 0, amountPence: prod.pricePence, status: "pending", createdAt: nowISO(), stripeSessionId: `cs_demo_${id}`, events: [{ at: nowISO(), type: "checkout.created", note: "Webhook simulator" }] });
        });
        order = getDB().orders.find((o) => o.id === id)!;
      }
      payload = { orderId: order.id };
    } else if (type === "charge.refunded") {
      const order = opts.orderId ? db.orders.find((o) => o.id === opts.orderId) : db.orders.find((o) => o.status === "paid" && (!parent || o.parentId === parent.id));
      if (!order) throw new ServiceError("No paid order found to refund.", "not_found");
      payload = { orderId: order.id, reason: "Webhook simulator" };
    } else {
      if (!sub) throw new ServiceError("No subscription found for that parent.", "not_found");
      payload = { subscriptionId: sub.id };
    }
    eventId = newEventId();
  }
  let result = "";
  mutateDB((d) => {
    result = processWebhookEvent(d, { id: eventId, type, payload });
    writeAudit(d, "webhook.simulate", `Event ${eventId}`, `${type}: ${result}`);
  });
  return { eventId, result };
}

/** Admin refund (M12.1, flow F): removes access immediately via the refund webhook. */
export async function refundOrder(orderId: string, reason: string) {
  await latency();
  requireStaff(["ops_admin"]);
  if (!reason.trim()) throw new ServiceError("A reason is required.", "invalid");
  const order = getDB().orders.find((o) => o.id === orderId);
  if (!order) throw new ServiceError("Order not found.", "not_found");
  if (order.status !== "paid") throw new ServiceError("Only paid orders can be refunded.", "invalid");
  let result = "";
  mutateDB((d) => {
    result = processWebhookEvent(d, { id: newEventId(), type: "charge.refunded", payload: { orderId, reason } });
    d.refunds.filter((r) => r.orderId === orderId && r.status === "pending").forEach((r) => {
      r.status = "approved";
      r.decidedAt = nowISO();
      r.decidedBy = d.session.kind === "staff" ? d.session.staffId : undefined;
      r.note = reason;
    });
    writeAudit(d, "refund.approve", `Order ${order.number}`, `Reason: ${reason}. ${result}`);
  });
  return result;
}

export type { Order };
