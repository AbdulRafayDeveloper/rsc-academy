"use client";
/**
 * Admin Console services. Phase 1 has a single Admin role: every call checks that an admin
 * is signed in and writes an audit entry for every change.
 */
import type {
  AuditLogEntry,
  Child,
  Entitlement,
  Order,
  Parent,
  Product,
  RefundRequest,
  StaffUser,
  Subscription,
} from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO, nowMs } from "@/lib/demo-db/clock";
import { formatGBP, uid } from "@/lib/utils";
import { latency, requireStaff, ServiceError } from "./_base";
import { writeAudit } from "./audit";
import { sendEmail } from "./email";
import { isEntitlementActive } from "./entitlements";
import { refundOrder } from "./webhooks";

/* ---------------- guard helper ---------------- */
export function requireAdmin() {
  return requireStaff();
}

/** Current signed-in admin (for UI decisions). */
export function currentStaff(): StaffUser | undefined {
  const s = getDB().session;
  return s.kind === "staff" ? getDB().staff.find((u) => u.id === s.staffId) : undefined;
}

/* ======================================================================
   Products & Plans
   ====================================================================== */
export async function listProducts() {
  await latency();
  requireAdmin();
  const db = getDB();
  return db.products.map((p) => ({
    ...p,
    sales: db.orders.filter((o) => o.productId === p.id && o.status === "paid").length,
  }));
}

export async function getProduct(id: string) {
  await latency();
  requireAdmin();
  const p = getDB().products.find((x) => x.id === id);
  if (!p) throw new ServiceError("Product not found.", "not_found");
  return p;
}

export function catalogueOptions() {
  const db = getDB();
  return {
    courses: db.courses.map((c) => ({ id: c.id, label: c.title })),
    assessments: db.assessments
      .filter((a) => a.status === "published")
      .map((a) => ({ id: a.id, label: a.title, kind: a.kind, courseId: a.courseId })),
    workbooks: db.workbooks.map((w) => ({ id: w.id, label: w.title })),
  };
}

export type ProductInput = Omit<Product, "id" | "slug" | "demoPrice"> & { id?: string; slug?: string };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export async function saveProduct(input: ProductInput) {
  await latency();
  requireAdmin();
  if (!input.title.trim()) throw new ServiceError("Title is required.");
  if (!Number.isInteger(input.pricePence) || input.pricePence < 0) throw new ServiceError("Price must be zero or more.");
  if (input.accessType === "fixed_days" && (!input.fixedDays || input.fixedDays < 1))
    throw new ServiceError("Fixed-duration access needs a number of days.");
  if (input.accessType === "subscription" && !input.interval) throw new ServiceError("Choose a billing interval.");
  const unlockCount = input.unlocks.courseIds.length + input.unlocks.assessmentIds.length + input.unlocks.workbookIds.length;
  if (input.status === "live" && unlockCount === 0)
    throw new ServiceError("A live product must unlock at least one course, assessment or workbook.");
  let id = input.id;
  mutateDB((db) => {
    if (id) {
      const p = db.products.find((x) => x.id === id);
      if (!p) throw new ServiceError("Product not found.", "not_found");
      const before = `${formatGBP(p.pricePence)}, ${p.status}`;
      Object.assign(p, {
        ...input,
        id: p.id,
        slug: input.slug?.trim() || p.slug,
        fixedDays: input.accessType === "fixed_days" ? input.fixedDays : undefined,
        interval: input.accessType === "subscription" ? input.interval : undefined,
      });
      writeAudit(db, "product.update", `Product ${p.id}`, `${before} → ${formatGBP(p.pricePence)}, ${p.status}`);
    } else {
      id = uid("prod");
      const slug = input.slug?.trim() || slugify(input.title);
      if (db.products.some((x) => x.slug === slug)) throw new ServiceError("Another product already uses this URL slug.", "conflict");
      db.products.push({
        ...input,
        id,
        slug,
        demoPrice: true,
        fixedDays: input.accessType === "fixed_days" ? input.fixedDays : undefined,
        interval: input.accessType === "subscription" ? input.interval : undefined,
      });
      writeAudit(db, "product.create", `Product ${id}`, `${input.title} (${input.type}) ${formatGBP(input.pricePence)}, ${input.status}`);
    }
  });
  return id!;
}

export async function setProductStatus(id: string, status: Product["status"]) {
  await latency();
  requireAdmin();
  mutateDB((db) => {
    const p = db.products.find((x) => x.id === id);
    if (!p) return;
    p.status = status;
    writeAudit(db, status === "live" ? "product.publish" : "product.unpublish", `Product ${id}`, p.title);
  });
}

/* ======================================================================
   Orders & payments
   ====================================================================== */
export async function listOrders() {
  await latency();
  requireAdmin();
  const db = getDB();
  return db.orders
    .map((o) => ({
      ...o,
      parentName: db.parents.find((p) => p.id === o.parentId)?.name ?? "Unknown",
      parentEmail: db.parents.find((p) => p.id === o.parentId)?.email ?? "",
      productTitle: db.products.find((p) => p.id === o.productId)?.title ?? o.productId,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOrder(id: string) {
  await latency();
  requireAdmin();
  const db = getDB();
  const order = db.orders.find((o) => o.id === id);
  if (!order) throw new ServiceError("Order not found.", "not_found");
  const payments = db.payments.filter((p) => p.orderId === id);
  return {
    order,
    parent: db.parents.find((p) => p.id === order.parentId),
    product: db.products.find((p) => p.id === order.productId),
    payments,
    receipts: db.receipts.filter((r) => payments.some((p) => p.id === r.paymentId)),
    entitlements: db.entitlements.filter((e) => e.orderId === id),
    refunds: db.refunds.filter((r) => r.orderId === id),
    webhookEvents: db.webhookEvents.filter((e) => JSON.stringify(e.payload).includes(id)),
  };
}

/** Failed/renewal payments that are not tied to an order (subscription invoices). */
export async function listPayments() {
  await latency();
  requireAdmin();
  const db = getDB();
  return db.payments
    .map((p) => ({ ...p, parentName: db.parents.find((x) => x.id === p.parentId)?.name ?? "Unknown" }))
    .sort((a, b) => b.at.localeCompare(a.at));
}

/* ======================================================================
   Subscriptions
   ====================================================================== */
export async function listSubscriptions() {
  await latency();
  requireAdmin();
  const db = getDB();
  return db.subscriptions.map((s) => ({
    ...s,
    parentName: db.parents.find((p) => p.id === s.parentId)?.name ?? "Unknown",
    parentEmail: db.parents.find((p) => p.id === s.parentId)?.email ?? "",
    productTitle: db.products.find((p) => p.id === s.productId)?.title ?? s.productId,
    amountPence: (() => {
      const p = db.products.find((x) => x.id === s.productId);
      return p ? p.pricePence + Math.max(0, s.seats - p.childSeats) * (p.extraChildPricePence ?? 0) : 0;
    })(),
  }));
}

export async function adminSetCancelAtPeriodEnd(subId: string, cancel: boolean, reason: string) {
  await latency();
  requireAdmin();
  if (reason.trim().length < 5) throw new ServiceError("Please give a reason (at least 5 characters).");
  mutateDB((db) => {
    const s = db.subscriptions.find((x) => x.id === subId);
    if (!s) throw new ServiceError("Subscription not found.", "not_found");
    const parent = db.parents.find((p) => p.id === s.parentId);
    if (cancel) {
      if (s.status !== "active" && s.status !== "past_due_grace") throw new ServiceError("Only active subscriptions can be cancelled.");
      s.status = "cancel_at_period_end";
      s.cancelledAt = nowISO();
      if (parent)
        sendEmail(db, {
          template: "cancellation",
          to: parent.email,
          trigger: "Cancelled by support",
          data: { name: parent.name.split(" ")[0], date: s.currentPeriodEnd },
        });
    } else {
      if (s.status !== "cancel_at_period_end") throw new ServiceError("This subscription is not set to cancel.");
      s.status = "active";
      s.cancelledAt = undefined;
    }
    writeAudit(db, cancel ? "subscription.cancel_at_period_end" : "subscription.resume", `Subscription ${subId}`, `Reason: ${reason}`);
  });
}

/* ======================================================================
   Refunds
   ====================================================================== */
export async function listRefunds() {
  await latency();
  requireAdmin();
  const db = getDB();
  return db.refunds
    .map((r) => {
      const order = db.orders.find((o) => o.id === r.orderId);
      return {
        ...r,
        parentName: db.parents.find((p) => p.id === r.parentId)?.name ?? "Unknown",
        orderNumber: order?.number ?? r.orderId,
        amountPence: order?.amountPence ?? 0,
        productTitle: db.products.find((p) => p.id === order?.productId)?.title ?? "",
        decidedByName: db.staff.find((s) => s.id === r.decidedBy)?.name,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function approveRefund(refundId: string, note: string) {
  const user = requireAdmin();
  const r = getDB().refunds.find((x) => x.id === refundId);
  if (!r) throw new ServiceError("Refund request not found.", "not_found");
  if (r.status !== "pending") throw new ServiceError("This request has already been decided.", "conflict");
  // refundOrder handles the Stripe (demo) refund webhook, immediate access removal, email,
  // order events, approving the pending request and the audit entry.
  await refundOrder(r.orderId, note || r.reason);
  mutateDB((db) => {
    const x = db.refunds.find((y) => y.id === refundId)!;
    x.status = "approved";
    x.decidedAt ??= nowISO();
    x.decidedBy = user.id;
    x.note = note || r.reason;
  });
}

export async function declineRefund(refundId: string, note: string) {
  await latency();
  const user = requireAdmin();
  if (note.trim().length < 5) throw new ServiceError("Please explain why (at least 5 characters). The parent will see this.");
  mutateDB((db) => {
    const r = db.refunds.find((x) => x.id === refundId);
    if (!r) throw new ServiceError("Refund request not found.", "not_found");
    if (r.status !== "pending") throw new ServiceError("This request has already been decided.", "conflict");
    r.status = "declined";
    r.decidedAt = nowISO();
    r.decidedBy = user.id;
    r.note = note;
    db.notifications.unshift({
      id: uid("n"),
      parentId: r.parentId,
      kind: "payment",
      title: "Refund request declined",
      body: note,
      at: nowISO(),
      read: false,
      href: "/parent/support",
    });
    writeAudit(db, "refund.decline", `Refund ${refundId}`, note);
  });
}

/* ======================================================================
   Parents & learners
   ====================================================================== */
export async function listParents() {
  await latency();
  requireAdmin();
  const db = getDB();
  const now = nowMs();
  return db.parents.map((p) => {
    const subs = db.subscriptions.filter((s) => s.parentId === p.id);
    return {
      ...p,
      childCount: db.children.filter((c) => c.parentId === p.id).length,
      orderCount: db.orders.filter((o) => o.parentId === p.id).length,
      spentPence: db.orders.filter((o) => o.parentId === p.id && o.status === "paid").reduce((a, o) => a + o.amountPence, 0),
      subscriptionStatus: subs[0]?.status as Subscription["status"] | undefined,
      activeEntitlements: db.entitlements.filter((e) => e.parentId === p.id && isEntitlementActive(db, e, now)).length,
    };
  });
}

export async function getParentDetail(id: string) {
  await latency();
  requireAdmin();
  const db = getDB();
  const parent = db.parents.find((p) => p.id === id);
  if (!parent) throw new ServiceError("Parent not found.", "not_found");
  const now = nowMs();
  return {
    parent,
    children: db.children.filter((c) => c.parentId === id),
    orders: db.orders.filter((o) => o.parentId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    subscriptions: db.subscriptions.filter((s) => s.parentId === id),
    entitlements: db.entitlements
      .filter((e) => e.parentId === id)
      .map((e) => ({
        ...e,
        active: isEntitlementActive(db, e, now),
        productTitle: db.products.find((p) => p.id === e.productId)?.title ?? e.productId,
      })),
    loginActivity: db.loginActivity.filter((l) => l.parentId === id).slice(0, 20),
    products: db.products.filter((p) => p.status === "live"),
  };
}

export async function grantAccess(input: { parentId: string; productId: string; childIds: string[]; reason: string; days?: number }) {
  await latency();
  requireAdmin();
  if (input.reason.trim().length < 5) throw new ServiceError("A reason is required (at least 5 characters). It is saved in the audit log.");
  const db0 = getDB();
  const product = db0.products.find((p) => p.id === input.productId);
  const parent = db0.parents.find((p) => p.id === input.parentId);
  if (!product || !parent) throw new ServiceError("Parent or product not found.", "not_found");
  const owned = db0.children.filter((c) => c.parentId === parent.id).map((c) => c.id);
  if (input.childIds.some((c) => !owned.includes(c))) throw new ServiceError("You can only assign this family's own children.", "forbidden");
  mutateDB((db) => {
    const e: Entitlement = {
      id: uid("ent"),
      parentId: parent.id,
      productId: product.id,
      courseIds: [...product.unlocks.courseIds],
      assessmentIds: [...product.unlocks.assessmentIds],
      workbookIds: [...product.unlocks.workbookIds],
      seats: Math.max(1, input.childIds.length, product.childSeats),
      assignedChildIds: input.childIds,
      startsAt: nowISO(),
      endsAt: input.days ? new Date(nowMs() + input.days * 86_400_000).toISOString() : undefined,
      source: "manual_grant",
      reason: input.reason.trim(),
    };
    db.entitlements.push(e);
    db.notifications.unshift({
      id: uid("n"),
      parentId: parent.id,
      kind: "account",
      title: `${product.title} added to your account`,
      body: "Our team has given you access. You can assign it to a child in My Purchases.",
      at: nowISO(),
      read: false,
      href: "/parent/purchases",
    });
    writeAudit(db, "access.grant", `Parent ${parent.name}`, `${product.title}. Reason: ${input.reason.trim()}`);
  });
}

export async function revokeAccess(entitlementId: string, reason: string) {
  await latency();
  requireAdmin();
  if (reason.trim().length < 5) throw new ServiceError("A reason is required (at least 5 characters). It is saved in the audit log.");
  mutateDB((db) => {
    const e = db.entitlements.find((x) => x.id === entitlementId);
    if (!e) throw new ServiceError("Access record not found.", "not_found");
    if (e.revokedAt) throw new ServiceError("Access has already been removed.", "conflict");
    e.revokedAt = nowISO();
    e.revokedReason = reason.trim();
    const parent = db.parents.find((p) => p.id === e.parentId);
    const product = db.products.find((p) => p.id === e.productId);
    writeAudit(db, "access.revoke", `Parent ${parent?.name ?? e.parentId}`, `${product?.title ?? e.productId}. Reason: ${reason.trim()}`);
  });
}

export async function listLearners() {
  await latency();
  requireAdmin();
  const db = getDB();
  const now = nowMs();
  return db.children.map((c) => {
    const ents = db.entitlements.filter((e) => e.assignedChildIds.includes(c.id) && isEntitlementActive(db, e, now));
    const lastLogin = db.loginActivity.find((l) => l.childId === c.id && l.outcome === "success");
    return {
      ...c,
      parentName: db.parents.find((p) => p.id === c.parentId)?.name ?? "Unknown",
      assigned: ents.map((e) => db.products.find((p) => p.id === e.productId)?.title ?? e.productId),
      attempts: db.attempts.filter((a) => a.childId === c.id).length,
      lessonsDone: db.lessonProgress.filter((l) => l.childId === c.id && l.completedAt).length,
      lastLoginAt: lastLogin?.at,
    };
  });
}

export async function unlockLearner(childId: string, reason: string) {
  await latency();
  requireAdmin();
  if (reason.trim().length < 5) throw new ServiceError("A reason is required (at least 5 characters).");
  mutateDB((db) => {
    const c = db.children.find((x) => x.id === childId);
    if (!c) throw new ServiceError("Learner not found.", "not_found");
    c.lockedAt = undefined;
    c.failedPinAttempts = 0;
    db.loginActivity.unshift({ id: uid("la"), childId, parentId: c.parentId, at: nowISO(), outcome: "unlocked", method: "parent" });
    writeAudit(db, "learner.unlock", `Learner ${c.nickname}`, `Reason: ${reason.trim()}`);
  });
}

/* ======================================================================
   Audit log
   ====================================================================== */
export interface AuditFilter {
  q?: string;
  actorId?: string;
  action?: string;
  from?: string;
  to?: string;
}

export async function queryAudit(f: AuditFilter = {}): Promise<{ entries: AuditLogEntry[]; actors: { id: string; name: string }[]; actions: string[] }> {
  await latency();
  requireAdmin();
  const db = getDB();
  const q = f.q?.toLowerCase().trim();
  const entries = db.auditLog
    .filter((e) => !f.actorId || e.actorId === f.actorId)
    .filter((e) => !f.action || e.action.startsWith(f.action))
    .filter((e) => !f.from || e.at >= f.from)
    .filter((e) => !f.to || e.at <= f.to + "T23:59:59")
    .filter((e) => !q || `${e.actorName} ${e.action} ${e.record} ${e.detail ?? ""}`.toLowerCase().includes(q))
    .sort((a, b) => b.at.localeCompare(a.at));
  const actors = [...new Map(db.auditLog.map((e) => [e.actorId, { id: e.actorId, name: e.actorName }])).values()];
  const actions = [...new Set(db.auditLog.map((e) => e.action.split(".")[0]))].sort();
  return { entries, actors, actions };
}

/* ---------------- small lookups used by several admin pages ---------------- */
export function lookupNames() {
  const db = getDB();
  return {
    parent: (id?: string) => db.parents.find((p) => p.id === id),
    child: (id?: string): Child | undefined => db.children.find((c) => c.id === id),
    product: (id?: string): Product | undefined => db.products.find((p) => p.id === id),
    order: (id?: string): Order | undefined => db.orders.find((o) => o.id === id),
  };
}

export type { Parent, RefundRequest };
