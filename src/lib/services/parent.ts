"use client";
/**
 * Parent Portal services still on the demo store: purchases, billing, shop and dashboard.
 * Every function enforces requireParent and only touches the signed-in family's data.
 */
import type { Child, Entitlement, Order, Product, Receipt, Subscription } from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowMs } from "@/lib/demo-db/clock";
import { latency, requireParent, ServiceError } from "./_base";
import { isEntitlementActive, seatInfo } from "./entitlements";

/* Accounts and children are managed through the API: see src/services/parent. */

/* ---------------- What a child can use ---------------- */
export async function getChildAssignments(childId: string) {
  await latency(100, 250);
  const db = getDB();
  const parent = requireParent(db);
  const now = nowMs();
  return db.entitlements
    .filter((e) => e.parentId === parent.id && e.assignedChildIds.includes(childId))
    .map((e) => ({ entitlement: e, product: db.products.find((p) => p.id === e.productId), active: isEntitlementActive(db, e, now) }));
}

/* ---------------- Purchases & assignment (M4.3) ---------------- */
export interface PurchaseRow {
  entitlement: Entitlement;
  product: Product | undefined;
  order: Order | undefined;
  subscription: Subscription | undefined;
  active: boolean;
  seats: ReturnType<typeof seatInfo>;
  unlocks: { courses: string[]; assessments: string[]; workbooks: string[] };
  status: "active" | "ended" | "refunded" | "paused" | "revoked";
}

export async function listPurchases(): Promise<{ rows: PurchaseRow[]; orders: (Order & { product?: Product })[]; children: Child[] }> {
  await latency();
  const db = getDB();
  const parent = requireParent(db);
  const now = nowMs();
  const rows = db.entitlements
    .filter((e) => e.parentId === parent.id)
    .map<PurchaseRow>((e) => {
      const sub = e.subscriptionId ? db.subscriptions.find((s) => s.id === e.subscriptionId) : undefined;
      const active = isEntitlementActive(db, e, now);
      const status: PurchaseRow["status"] = e.revokedAt
        ? e.revokedReason === "Refunded"
          ? "refunded"
          : "revoked"
        : active
          ? "active"
          : sub?.status === "paused"
            ? "paused"
            : "ended";
      return {
        entitlement: e,
        product: db.products.find((p) => p.id === e.productId),
        order: db.orders.find((o) => o.id === e.orderId),
        subscription: sub,
        active,
        seats: seatInfo(e),
        unlocks: {
          courses: e.courseIds.map((id) => db.courses.find((c) => c.id === id)?.title ?? id),
          assessments: e.assessmentIds.map((id) => db.assessments.find((c) => c.id === id)?.title ?? id),
          workbooks: e.workbookIds.map((id) => db.workbooks.find((c) => c.id === id)?.title ?? id),
        },
        status,
      };
    })
    .sort((a, b) => b.entitlement.startsAt.localeCompare(a.entitlement.startsAt));
  const orders = db.orders.filter((o) => o.parentId === parent.id).map((o) => ({ ...o, product: db.products.find((p) => p.id === o.productId) }));
  return { rows, orders, children: db.children.filter((c) => c.parentId === parent.id) };
}

export async function setAssignment(entitlementId: string, childIds: string[]) {
  await latency();
  const db = getDB();
  const parent = requireParent(db);
  const e = db.entitlements.find((x) => x.id === entitlementId && x.parentId === parent.id);
  if (!e) throw new ServiceError("Purchase not found.", "not_found");
  if (e.revokedAt) throw new ServiceError("This purchase is no longer active.", "invalid");
  const own = new Set(db.children.filter((c) => c.parentId === parent.id).map((c) => c.id));
  if (childIds.some((id) => !own.has(id))) throw new ServiceError("You can only assign your own children.", "forbidden");
  if (childIds.length > e.seats)
    throw new ServiceError(`This purchase covers ${e.seats} ${e.seats === 1 ? "child" : "children"}. Add a seat to your plan or buy another copy.`, "invalid");
  mutateDB((d) => {
    d.entitlements.find((x) => x.id === entitlementId)!.assignedChildIds = [...childIds];
  });
}

/* ---------------- Billing ---------------- */
export async function getBilling() {
  await latency();
  const db = getDB();
  const parent = requireParent(db);
  const subs = db.subscriptions
    .filter((s) => s.parentId === parent.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((s) => ({ ...s, product: db.products.find((p) => p.id === s.productId)! }));
  const current = subs.find((s) => s.status !== "cancelled") ?? subs[0];
  const plans = db.products.filter((p) => p.type === "plan" && p.status === "live");
  const receipts = db.receipts.filter((r) => r.parentId === parent.id).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  const payments = db.payments.filter((p) => p.parentId === parent.id).sort((a, b) => b.at.localeCompare(a.at));
  return { parent: { name: parent.name, email: parent.email, card: parent.card }, current, subscriptions: subs, plans, receipts, payments };
}

export async function getReceipt(receiptId: string): Promise<{ receipt: Receipt; parentName: string; parentEmail: string; card?: string; vatRate: number }> {
  await latency(100, 200);
  const db = getDB();
  const parent = requireParent(db);
  const receipt = db.receipts.find((r) => r.id === receiptId && r.parentId === parent.id);
  if (!receipt) throw new ServiceError("Receipt not found.", "not_found");
  const pay = db.payments.find((p) => p.id === receipt.paymentId);
  return { receipt, parentName: parent.name, parentEmail: parent.email, card: pay ? `${pay.cardBrand} •••• ${pay.cardLast4}` : undefined, vatRate: db.settings.vatRatePct };
}

/* ---------------- Shop ---------------- */
export async function getShop() {
  await latency();
  const db = getDB();
  const parent = requireParent(db);
  const now = nowMs();
  const products = db.products.filter((p) => p.status === "live");
  const owned = new Set(db.entitlements.filter((e) => e.parentId === parent.id && isEntitlementActive(db, e, now)).map((e) => e.productId));
  const activePlan = db.subscriptions.find((s) => s.parentId === parent.id && ["active", "past_due_grace", "cancel_at_period_end"].includes(s.status));
  return { products, owned, email: parent.email, activePlan };
}

/* ---------------- Dashboard ---------------- */
export async function getDashboard() {
  await latency();
  const db = getDB();
  const parent = requireParent(db);
  const sub = db.subscriptions
    .filter((s) => s.parentId === parent.id && s.status !== "cancelled")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const alerts: { tone: "warning" | "danger" | "info" | "success"; title: string; body: string; href?: string; cta?: string }[] = [];
  if (sub?.status === "past_due_grace") alerts.push({ tone: "danger", title: "Payment failed", body: `Update your card before ${new Date(sub.graceEndsAt ?? "").toLocaleDateString("en-GB", { day: "numeric", month: "short" })} to keep access.`, href: "/parent/billing", cta: "Update card" });
  if (sub?.status === "paused") alerts.push({ tone: "danger", title: "Access paused", body: "We could not take payment. Update your card to restore access.", href: "/parent/billing", cta: "Fix payment" });
  if (sub?.status === "cancel_at_period_end") alerts.push({ tone: "info", title: "Plan cancelled", body: "Access continues to the end of your paid period.", href: "/parent/billing", cta: "Resume plan" });
  db.children.filter((c) => c.parentId === parent.id && c.locked).forEach((c) => alerts.push({ tone: "warning", title: `${c.nickname}'s profile is locked`, body: "Too many wrong PIN attempts. Reset the PIN to unlock.", href: "/parent/children", cta: "Reset PIN" }));
  return {
    parent: { name: parent.name },
    subscription: sub ? { ...sub, product: db.products.find((p) => p.id === sub.productId)! } : undefined,
    alerts,
    hasPurchases: db.entitlements.some((e) => e.parentId === parent.id),
  };
}
