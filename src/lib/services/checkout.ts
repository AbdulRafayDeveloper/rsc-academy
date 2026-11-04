"use client";
/**
 * Demo Stripe Checkout (M5.1). No card data is stored: only brand + last 4.
 * 4242 4242 4242 4242 → success · 4000 0000 0000 0002 → declined.
 */
import type { Order, Product } from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO } from "@/lib/demo-db/clock";
import { uid } from "@/lib/utils";
import { latency, requireParent, ServiceError } from "./_base";
import { newEventId, orderAmount, processWebhookEvent } from "./webhooks";

export const TEST_CARD_SUCCESS = "4242424242424242";
export const TEST_CARD_DECLINE = "4000000000000002";

export function cardBrand(num: string) {
  const n = num.replace(/\D/g, "");
  if (n.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return "Mastercard";
  if (/^3[47]/.test(n)) return "Amex";
  return "Card";
}

export interface CheckoutView {
  order: Order;
  product: Product;
  vatPence: number;
  seats: number;
}

/** Product + parent state for the checkout page (no order is created until "Pay"). */
export async function getProductForCheckout(productIdOrSlug: string) {
  await latency(100, 250);
  const db = getDB();
  const parent = requireParent(db);
  const product = db.products.find((p) => (p.id === productIdOrSlug || p.slug === productIdOrSlug) && p.status === "live");
  if (!product) throw new ServiceError("This product is not available.", "not_found");
  const activePlan = db.subscriptions.find(
    (s) => s.parentId === parent.id && ["active", "past_due_grace", "cancel_at_period_end"].includes(s.status),
  );
  const childCount = db.children.filter((c) => c.parentId === parent.id).length;
  const unlocks = {
    courses: product.unlocks.courseIds.map((id) => db.courses.find((c) => c.id === id)?.title ?? id),
    assessments: product.unlocks.assessmentIds.length,
    mocks: product.unlocks.assessmentIds.filter((id) => db.assessments.find((a) => a.id === id)?.kind === "mock").length,
    workbooks: product.unlocks.workbookIds.map((id) => db.workbooks.find((w) => w.id === id)?.title ?? id),
  };
  return {
    product,
    parent: { name: parent.name, email: parent.email, verified: parent.verified, card: parent.card },
    vatRatePct: db.settings.vatRatePct,
    activePlan: activePlan ? { ...activePlan, product: db.products.find((p) => p.id === activePlan.productId) } : undefined,
    childCount,
    unlocks,
  };
}

export async function createCheckout(productId: string, extraSeats = 0): Promise<{ sessionId: string; orderId: string }> {
  await latency();
  const parent = requireParent();
  if (!parent.verified) throw new ServiceError("Please verify your email address before buying.", "forbidden");
  const product = getDB().products.find((p) => p.id === productId && p.status === "live");
  if (!product) throw new ServiceError("This product is not available.", "not_found");
  const seats = product.type === "plan" ? Math.max(0, Math.min(5, Math.floor(extraSeats))) : 0;
  const id = uid("ord");
  const sessionId = `cs_demo_${id}`;
  mutateDB((d) => {
    const number = `RSC-${10001 + d.orders.length}`;
    d.orders.unshift({
      id,
      number,
      parentId: parent.id,
      productId,
      extraSeats: seats,
      amountPence: orderAmount(product, seats),
      status: "pending",
      createdAt: nowISO(),
      stripeSessionId: sessionId,
      events: [{ at: nowISO(), type: "checkout.created" }],
    });
  });
  return { sessionId, orderId: id };
}

export async function getCheckout(sessionId: string): Promise<CheckoutView> {
  await latency(100, 200);
  const parent = requireParent();
  const db = getDB();
  const order = db.orders.find((o) => o.stripeSessionId === sessionId && o.parentId === parent.id);
  if (!order) throw new ServiceError("Checkout session not found.", "not_found");
  const product = db.products.find((p) => p.id === order.productId)!;
  const rate = db.settings.vatRatePct;
  return {
    order,
    product,
    vatPence: Math.round(order.amountPence - order.amountPence / (1 + rate / 100)),
    seats: product.childSeats + order.extraSeats,
  };
}

/** Change extra seats on a pending checkout (plans only). */
export async function updateCheckoutSeats(sessionId: string, extraSeats: number) {
  await latency(60, 120);
  const parent = requireParent();
  mutateDB((d) => {
    const o = d.orders.find((x) => x.stripeSessionId === sessionId && x.parentId === parent.id && x.status !== "paid");
    if (!o) return;
    const p = d.products.find((x) => x.id === o.productId)!;
    if (p.type !== "plan") return;
    o.extraSeats = Math.max(0, Math.min(5, extraSeats));
    o.amountPence = orderAmount(p, o.extraSeats);
  });
}

export async function payCheckout(
  sessionId: string,
  cardNumber: string,
  expiry: string,
  cvc: string,
  name: string,
): Promise<{ ok: true; orderId: string } | { ok: false; orderId: string; message: string }> {
  await latency(700, 1100);
  const parent = requireParent();
  if (!parent.verified) throw new ServiceError("Please verify your email address before buying.", "forbidden");
  const num = cardNumber.replace(/\D/g, "");
  if (num.length < 15) throw new ServiceError("Enter a full card number.", "invalid");
  if (!/^\d{2}\s?\/\s?\d{2}$/.test(expiry.trim())) throw new ServiceError("Enter expiry as MM / YY.", "invalid");
  if (!/^\d{3,4}$/.test(cvc.trim())) throw new ServiceError("Enter the 3-digit security code.", "invalid");
  if (!name.trim()) throw new ServiceError("Enter the name on the card.", "invalid");
  const order = getDB().orders.find((o) => o.stripeSessionId === sessionId && o.parentId === parent.id);
  if (!order) throw new ServiceError("Checkout session not found.", "not_found");
  if (order.status === "paid") return { ok: true, orderId: order.id };

  const brand = cardBrand(num);
  const last4 = num.slice(-4);
  const [mm, yy] = expiry.split("/").map((x) => Number(x.trim()));

  if (num === TEST_CARD_DECLINE || num !== TEST_CARD_SUCCESS) {
    const message =
      num === TEST_CARD_DECLINE
        ? "Your card was declined. No money was taken and nothing has been unlocked. Please try another card."
        : "Demo checkout only accepts the test cards shown. Use 4242 4242 4242 4242 for a successful payment.";
    mutateDB((d) => {
      const o = d.orders.find((x) => x.id === order.id)!;
      o.status = "failed";
      o.events.push({ at: nowISO(), type: "payment_intent.payment_failed", note: `${brand} •••• ${last4} declined` });
      d.payments.unshift({ id: uid("pay"), orderId: o.id, parentId: parent.id, amountPence: o.amountPence, status: "failed", at: nowISO(), cardBrand: brand, cardLast4: last4 });
    });
    return { ok: false, orderId: order.id, message };
  }

  mutateDB((d) => {
    const p = d.parents.find((x) => x.id === parent.id)!;
    p.card = { brand, last4, expMonth: mm || 12, expYear: 2000 + (yy || 30) };
    const o = d.orders.find((x) => x.id === order.id)!;
    if (o.status === "failed") {
      o.status = "pending";
      o.events.push({ at: nowISO(), type: "checkout.retry" });
    }
    processWebhookEvent(d, { id: newEventId(), type: "checkout.session.completed", payload: { orderId: order.id, cardBrand: brand, cardLast4: last4 } });
  });
  return { ok: true, orderId: order.id };
}

/** Order + product for the success / failed screens. */
export async function getOrderSummary(orderId: string) {
  await latency(80, 150);
  const parent = requireParent();
  const db = getDB();
  const order = db.orders.find((o) => o.id === orderId && o.parentId === parent.id);
  if (!order) throw new ServiceError("Order not found.", "not_found");
  const product = db.products.find((p) => p.id === order.productId)!;
  const entitlement = db.entitlements.find((e) => e.orderId === order.id);
  const receipt = db.receipts.find((r) => db.payments.find((p) => p.id === r.paymentId)?.orderId === order.id);
  const children = db.children.filter((c) => c.parentId === parent.id);
  return { order, product, entitlement, receipt, children };
}
