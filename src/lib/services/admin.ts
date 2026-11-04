"use client";
/**
 * Admin Console services (M4.1, M12.1 – M12.6). Every call checks the staff permission
 * matrix and writes an audit entry for every change.
 */
import type {
  AppSettings,
  AuditLogEntry,
  Child,
  Entitlement,
  Order,
  Parent,
  Product,
  RefundRequest,
  RevisionRule,
  StaffRole,
  StaffUser,
  Subscription,
  Ticket,
} from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO, nowMs } from "@/lib/demo-db/clock";
import { hashSecret } from "@/lib/demo-db/hash";
import { can, type Permission } from "@/lib/permissions";
import { formatGBP, uid } from "@/lib/utils";
import { latency, requireStaff, ServiceError } from "./_base";
import { writeAudit } from "./audit";
import { sendEmail } from "./email";
import { isEntitlementActive } from "./entitlements";
import { refundOrder } from "./webhooks";

/* ---------------- permission helper ---------------- */
export function requirePerm(perm: Permission) {
  const user = requireStaff();
  if (!can(user.roles, perm)) throw new ServiceError("You do not have permission to do this.", "forbidden");
  return user;
}

/** Current staff user + their roles (for UI decisions such as disabled buttons). */
export function currentStaff(): StaffUser | undefined {
  const s = getDB().session;
  return s.kind === "staff" ? getDB().staff.find((u) => u.id === s.staffId) : undefined;
}
export function staffCan(perm: Permission): boolean {
  const u = currentStaff();
  return !!u && can(u.roles, perm);
}

/* ======================================================================
   Products & Plans
   ====================================================================== */
export async function listProducts() {
  await latency();
  requirePerm("admin.products");
  const db = getDB();
  return db.products.map((p) => ({
    ...p,
    sales: db.orders.filter((o) => o.productId === p.id && o.status === "paid").length,
  }));
}

export async function getProduct(id: string) {
  await latency();
  requirePerm("admin.products");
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
  requirePerm("admin.products");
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
  requirePerm("admin.products");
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
  requirePerm("admin.orders");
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
  requirePerm("admin.orders");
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
  requirePerm("admin.orders");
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
  requirePerm("admin.orders");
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
  requirePerm("admin.orders");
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
  requirePerm("admin.refunds");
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
  const user = requirePerm("admin.refunds");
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
  const user = requirePerm("admin.refunds");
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
  requirePerm("admin.users");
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
  requirePerm("admin.users");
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
    tickets: db.tickets.filter((t) => t.parentId === id),
    loginActivity: db.loginActivity.filter((l) => l.parentId === id).slice(0, 20),
    products: db.products.filter((p) => p.status === "live"),
  };
}

export async function grantAccess(input: { parentId: string; productId: string; childIds: string[]; reason: string; days?: number }) {
  await latency();
  requirePerm("admin.users");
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
  requirePerm("admin.users");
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
  requirePerm("admin.users");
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
  requirePerm("admin.users");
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
   Staff & roles (only Super Admin changes roles)
   ====================================================================== */
export async function listStaff() {
  await latency();
  requirePerm("admin.users");
  return getDB().staff;
}

export async function inviteStaff(input: { name: string; email: string; roles: StaffRole[] }) {
  await latency();
  requirePerm("admin.staff.roles");
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim()) throw new ServiceError("Name is required.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new ServiceError("Enter a valid email address.");
  if (input.roles.length === 0) throw new ServiceError("Pick at least one role.");
  if (getDB().staff.some((s) => s.email === email)) throw new ServiceError("This person is already on the team.", "conflict");
  mutateDB((db) => {
    db.staff.push({
      id: uid("staff"),
      name: input.name.trim(),
      email,
      passwordHash: hashSecret(uid("invite")),
      roles: input.roles,
      mfaEnabled: false,
      status: "invited",
    });
    writeAudit(db, "staff.invite", `Staff ${input.name.trim()}`, `Roles: ${input.roles.join(", ")}`);
  });
}

export async function setStaffRoles(staffId: string, roles: StaffRole[]) {
  await latency();
  const me = requirePerm("admin.staff.roles");
  const db0 = getDB();
  const target = db0.staff.find((s) => s.id === staffId);
  if (!target) throw new ServiceError("Staff member not found.", "not_found");
  if (roles.length === 0) throw new ServiceError("A staff member needs at least one role. Disable the account instead.");
  const supersAfter = db0.staff.filter((s) => s.status === "active" && (s.id === staffId ? roles : s.roles).includes("super_admin"));
  if (supersAfter.length === 0) throw new ServiceError("There must always be at least one Super Admin.", "conflict");
  if (supersAfter.length > 2) throw new ServiceError("Keep Super Admin to 1 or 2 people (least privilege).", "conflict");
  if (staffId === me.id && !roles.includes("super_admin")) throw new ServiceError("You cannot remove your own Super Admin role.", "conflict");
  mutateDB((db) => {
    const t = db.staff.find((s) => s.id === staffId)!;
    const before = t.roles.join(", ");
    t.roles = roles;
    writeAudit(db, "staff.role_change", `Staff ${t.name}`, `${before} → ${roles.join(", ")}`);
  });
}

export async function setStaffStatus(staffId: string, status: StaffUser["status"]) {
  await latency();
  const me = requirePerm("admin.staff.roles");
  if (staffId === me.id) throw new ServiceError("You cannot disable your own account.", "conflict");
  mutateDB((db) => {
    const t = db.staff.find((s) => s.id === staffId);
    if (!t) return;
    t.status = status;
    writeAudit(db, status === "disabled" ? "staff.disable" : "staff.enable", `Staff ${t.name}`);
  });
}

/* ======================================================================
   Revision rules (versioned, editable without code)
   ====================================================================== */
export async function listRevisionRules() {
  await latency();
  requirePerm("admin.revision_rules");
  const db = getDB();
  return {
    rules: db.revisionRules.map((r) => {
      const topic = db.topics.find((t) => t.id === r.topicId);
      const v = r.versions.find((x) => x.version === r.currentVersion) ?? r.versions[r.versions.length - 1];
      return {
        ...r,
        topicTitle: topic?.title ?? r.topicId,
        courseTitle: db.courses.find((c) => c.id === topic?.courseId)?.title ?? "",
        current: v,
        lessonTitles: v.lessonIds.map((id) => db.lessons.find((l) => l.id === id)?.title ?? id),
        assessmentTitles: v.assessmentIds.map((id) => db.assessments.find((a) => a.id === id)?.title ?? id),
        editorNames: Object.fromEntries(r.versions.map((x) => [x.version, db.staff.find((s) => s.id === x.editedBy)?.name ?? x.editedBy])),
      };
    }),
    topics: db.topics.map((t) => ({ id: t.id, title: t.title, courseTitle: db.courses.find((c) => c.id === t.courseId)?.title ?? "" })),
    lessons: db.lessons.filter((l) => l.status === "published").map((l) => ({ id: l.id, title: l.title, topicId: l.topicId })),
    assessments: db.assessments
      .filter((a) => a.status === "published" && a.kind === "quiz")
      .map((a) => ({ id: a.id, title: a.title, topicIds: a.topicIds })),
  };
}

export async function saveRevisionRule(input: {
  id?: string;
  topicId: string;
  thresholdPct: number;
  lessonIds: string[];
  assessmentIds: string[];
}) {
  await latency();
  const user = requirePerm("admin.revision_rules");
  if (input.thresholdPct < 1 || input.thresholdPct > 100) throw new ServiceError("Threshold must be between 1 and 100%.");
  if (input.lessonIds.length + input.assessmentIds.length === 0) throw new ServiceError("Pick at least one lesson or quiz to assign.");
  let id = input.id;
  mutateDB((db) => {
    const topic = db.topics.find((t) => t.id === input.topicId);
    if (id) {
      const r = db.revisionRules.find((x) => x.id === id);
      if (!r) throw new ServiceError("Rule not found.", "not_found");
      const version = Math.max(...r.versions.map((v) => v.version)) + 1;
      r.versions.push({ version, thresholdPct: input.thresholdPct, lessonIds: input.lessonIds, assessmentIds: input.assessmentIds, editedBy: user.id, editedAt: nowISO() });
      r.currentVersion = version;
      writeAudit(db, "revision_rule.update", `Rule ${r.id}`, `v${version}: ${topic?.title} < ${input.thresholdPct}%`);
    } else {
      if (db.revisionRules.some((r) => r.topicId === input.topicId))
        throw new ServiceError("This topic already has a rule. Edit it instead.", "conflict");
      id = uid("rr");
      const rule: RevisionRule = {
        id,
        topicId: input.topicId,
        active: true,
        currentVersion: 1,
        versions: [{ version: 1, thresholdPct: input.thresholdPct, lessonIds: input.lessonIds, assessmentIds: input.assessmentIds, editedBy: user.id, editedAt: nowISO() }],
      };
      db.revisionRules.push(rule);
      writeAudit(db, "revision_rule.create", `Rule ${id}`, `${topic?.title} < ${input.thresholdPct}%`);
    }
  });
  return id!;
}

export async function setRevisionRuleActive(id: string, active: boolean) {
  await latency();
  requirePerm("admin.revision_rules");
  mutateDB((db) => {
    const r = db.revisionRules.find((x) => x.id === id);
    if (!r) return;
    r.active = active;
    writeAudit(db, active ? "revision_rule.activate" : "revision_rule.deactivate", `Rule ${id}`);
  });
}

/* ======================================================================
   Support tickets
   ====================================================================== */
export async function listTickets() {
  await latency();
  requirePerm("admin.support");
  return [...getDB().tickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getTicket(id: string) {
  await latency();
  requirePerm("admin.support");
  const db = getDB();
  const t = db.tickets.find((x) => x.id === id);
  if (!t) throw new ServiceError("Ticket not found.", "not_found");
  return { ticket: t, parent: db.parents.find((p) => p.id === t.parentId) };
}

export async function replyTicket(id: string, text: string, close: boolean) {
  await latency();
  const user = requirePerm("admin.support");
  if (text.trim().length < 2) throw new ServiceError("Write a reply first.");
  mutateDB((db) => {
    const t = db.tickets.find((x) => x.id === id);
    if (!t) throw new ServiceError("Ticket not found.", "not_found");
    t.messages.push({ id: uid("m"), from: "staff", authorName: `${user.name.split(" ")[0]} (Support)`, at: nowISO(), text: text.trim() });
    t.status = close ? "closed" : "awaiting_parent";
    sendEmail(db, {
      template: "ticket_reply",
      to: t.contactEmail,
      trigger: `Reply on ${t.number}`,
      subject: `Re: ${t.subject} [${t.number}]`,
      data: { name: t.contactName.split(" ")[0], ticket: t.number, subject: t.subject, reply: text.trim() },
      actionUrl: t.parentId ? `/parent/support/${t.id}` : undefined,
    });
    if (t.parentId)
      db.notifications.unshift({
        id: uid("n"),
        parentId: t.parentId,
        kind: "support",
        title: `New reply on ${t.number}`,
        body: text.trim().slice(0, 120),
        at: nowISO(),
        read: false,
        href: `/parent/support/${t.id}`,
      });
    writeAudit(db, close ? "ticket.reply_close" : "ticket.reply", `Ticket ${t.number}`, t.subject);
  });
}

export async function setTicketStatus(id: string, status: Ticket["status"]) {
  await latency();
  requirePerm("admin.support");
  mutateDB((db) => {
    const t = db.tickets.find((x) => x.id === id);
    if (!t) return;
    t.status = status;
    writeAudit(db, status === "closed" ? "ticket.close" : "ticket.reopen", `Ticket ${t.number}`);
  });
}

/* ======================================================================
   Settings, backups, security
   ====================================================================== */
export async function getSettings() {
  await latency();
  requirePerm("admin.settings");
  const db = getDB();
  return { settings: db.settings, webhookEvents: db.webhookEvents.slice(-50).reverse() };
}

export async function updateSettings(patch: Partial<Pick<AppSettings, "vatRatePct" | "gracePeriodDays" | "pinLockoutCount">>) {
  await latency();
  requirePerm("admin.settings");
  if (patch.vatRatePct !== undefined && (patch.vatRatePct < 0 || patch.vatRatePct > 50)) throw new ServiceError("VAT must be between 0 and 50%.");
  if (patch.gracePeriodDays !== undefined && (patch.gracePeriodDays < 1 || patch.gracePeriodDays > 30)) throw new ServiceError("Grace period must be 1 to 30 days.");
  if (patch.pinLockoutCount !== undefined && (patch.pinLockoutCount < 3 || patch.pinLockoutCount > 10)) throw new ServiceError("PIN lockout must be 3 to 10 attempts.");
  mutateDB((db) => {
    const changes = Object.entries(patch)
      .filter(([k, v]) => db.settings[k as keyof AppSettings] !== v)
      .map(([k, v]) => `${k}: ${String(db.settings[k as keyof AppSettings])} → ${String(v)}`);
    Object.assign(db.settings, patch);
    if (changes.length) writeAudit(db, "settings.update", "Settings", changes.join("; "));
  });
}

export async function updateSecurity(patch: Pick<AppSettings, "mfaRequiredForStaff">) {
  await latency();
  requirePerm("admin.security");
  mutateDB((db) => {
    db.settings.mfaRequiredForStaff = patch.mfaRequiredForStaff;
    writeAudit(db, "security.update", "Security", `MFA required for staff: ${patch.mfaRequiredForStaff ? "on" : "off"}`);
  });
}

export async function runBackup() {
  await latency(500, 900);
  requirePerm("admin.settings");
  mutateDB((db) => {
    db.settings.lastBackupAt = nowISO();
    writeAudit(db, "backup.run", "Backups", "Manual backup completed (demo)");
  });
}

/** Demo restore test: snapshots the db, "restores" it into a scratch copy and verifies record counts. */
export async function testRestore() {
  await latency(800, 1400);
  requirePerm("admin.settings");
  const snapshot = JSON.stringify(getDB());
  const restored = JSON.parse(snapshot) as ReturnType<typeof getDB>;
  const db = getDB();
  const checks = (["parents", "children", "orders", "entitlements", "attempts", "questions", "auditLog"] as const).map((k) => ({
    table: k,
    expected: db[k].length,
    restored: restored[k].length,
  }));
  const passed = checks.every((c) => c.expected === c.restored);
  mutateDB((d) => {
    d.settings.lastRestoreTestAt = nowISO();
    d.settings.lastRestoreTestResult = passed ? "passed" : "failed";
    writeAudit(d, "backup.restore_test", "Backups", `Restore test ${passed ? "passed" : "failed"} (${checks.length} tables checked)`);
  });
  return { passed, checks, bytes: snapshot.length };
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
  requirePerm("admin.audit");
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
