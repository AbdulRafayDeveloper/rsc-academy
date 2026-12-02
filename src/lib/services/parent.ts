"use client";
/**
 * Parent Portal services (3.6 Parent Portal, M3, M4.3, M9, M12.4 parent side).
 * Every function enforces requireParent and only touches the signed-in family's data.
 */
import type { AvatarId, Child, Entitlement, Order, Product, Receipt, Subscription, YearGroup } from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO, nowMs } from "@/lib/demo-db/clock";
import { hashSecret, verifySecret } from "@/lib/demo-db/hash";
import { uid } from "@/lib/utils";
import { latency, requireParent, ServiceError } from "./_base";
import { isEntitlementActive, seatInfo } from "./entitlements";
import { sendEmail } from "./email";

/* ---------------- Account ---------------- */
export async function getParentAccount() {
  await latency(100, 200);
  const db = getDB();
  const parent = requireParent(db);
  const { passwordHash: _omit, ...safe } = parent;
  void _omit;
  return {
    parent: safe,
    loginActivity: db.loginActivity.filter((l) => l.parentId === parent.id).slice(0, 50),
    children: db.children.filter((c) => c.parentId === parent.id),
    dataRequests: db.dataRequests.filter((r) => r.parentId === parent.id),
  };
}

export async function updateProfile(input: { name: string; email: string }) {
  await latency();
  const parent = requireParent();
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim()) throw new ServiceError("Enter your name.", "invalid");
  if (getDB().parents.some((p) => p.email === email && p.id !== parent.id)) throw new ServiceError("That email is already in use.", "conflict");
  mutateDB((d) => {
    const p = d.parents.find((x) => x.id === parent.id)!;
    p.name = input.name.trim();
    p.email = email;
  });
}

export async function changePassword(current: string, next: string) {
  await latency();
  const parent = requireParent();
  if (!verifySecret(current, parent.passwordHash)) throw new ServiceError("Your current password is not right.", "invalid");
  if (next.length < 8) throw new ServiceError("Use at least 8 characters.", "invalid");
  mutateDB((d) => {
    d.parents.find((x) => x.id === parent.id)!.passwordHash = hashSecret(next);
  });
}

/** Builds a JSON export of everything we hold for this family (UK GDPR access request). */
/** Deletion request: recorded and acknowledged by email; ops completes it within 30 days. */
export async function requestDataDeletion(confirmPassword: string) {
  await latency();
  const parent = requireParent();
  if (!verifySecret(confirmPassword, parent.passwordHash)) throw new ServiceError("Your password is not right.", "invalid");
  const pending = getDB().dataRequests.find((r) => r.parentId === parent.id && r.kind === "deletion" && r.status === "received");
  if (pending) throw new ServiceError("You already have a deletion request in progress.", "conflict");
  mutateDB((d) => {
    d.dataRequests.unshift({ id: uid("dr"), parentId: parent.id, kind: "deletion", status: "received", createdAt: nowISO() });
    sendEmail(d, {
      template: "account_message",
      to: parent.email,
      trigger: "Data deletion request",
      subject: "We've received your data deletion request",
      data: { name: parent.name.split(" ")[0], body: "We will delete your account and your children's learning data within 30 days, and confirm by email. Payment records we must keep by law are retained for 6 years." },
    });
  });
}

/* ---------------- Children ---------------- */
export interface ChildInput {
  nickname: string;
  yearGroup: YearGroup;
  avatarId: AvatarId;
  pin?: string;
}

function ownChild(childId: string) {
  const parent = requireParent();
  const child = getDB().children.find((c) => c.id === childId && c.parentId === parent.id);
  if (!child) throw new ServiceError("Child not found.", "not_found");
  return { parent, child };
}

export async function listChildren() {
  await latency(100, 250);
  const db = getDB();
  const parent = requireParent(db);
  return {
    familyCode: parent.familyCode,
    children: db.children.filter((c) => c.parentId === parent.id),
    activity: db.loginActivity.filter((l) => l.parentId === parent.id),
  };
}

export async function getChild(childId: string) {
  await latency(100, 250);
  const { child } = ownChild(childId);
  const db = getDB();
  const now = nowMs();
  const ents = db.entitlements.filter((e) => e.parentId === child.parentId && e.assignedChildIds.includes(child.id));
  return {
    child,
    assigned: ents.map((e) => ({ entitlement: e, product: db.products.find((p) => p.id === e.productId), active: isEntitlementActive(db, e, now) })),
    activity: db.loginActivity.filter((l) => l.childId === child.id),
  };
}

const PIN_RE = /^\d{4}$/;

export async function addChild(input: ChildInput) {
  await latency();
  const parent = requireParent();
  if (!input.nickname.trim() || input.nickname.trim().length > 20) throw new ServiceError("Use a first name or nickname up to 20 letters.", "invalid");
  if (!input.pin || !PIN_RE.test(input.pin)) throw new ServiceError("Choose a 4-digit PIN.", "invalid");
  const id = uid("ch");
  mutateDB((d) => {
    const c: Child = {
      id,
      parentId: parent.id,
      nickname: input.nickname.trim(),
      yearGroup: input.yearGroup,
      avatarId: input.avatarId,
      pinHash: hashSecret(input.pin!),
      failedPinAttempts: 0,
      createdAt: nowISO(),
    };
    d.children.push(c);
    // auto-assign free plan seats
    d.entitlements
      .filter((e) => e.parentId === parent.id && e.subscriptionId && !e.revokedAt && e.assignedChildIds.length < e.seats)
      .forEach((e) => e.assignedChildIds.push(id));
  });
  return id;
}

export async function updateChild(childId: string, input: Omit<ChildInput, "pin">) {
  await latency();
  ownChild(childId);
  if (!input.nickname.trim()) throw new ServiceError("Enter a nickname.", "invalid");
  mutateDB((d) => {
    const c = d.children.find((x) => x.id === childId)!;
    c.nickname = input.nickname.trim();
    c.yearGroup = input.yearGroup;
    c.avatarId = input.avatarId;
  });
}

export async function removeChild(childId: string) {
  await latency();
  ownChild(childId);
  mutateDB((d) => {
    d.children = d.children.filter((c) => c.id !== childId);
    d.entitlements.forEach((e) => (e.assignedChildIds = e.assignedChildIds.filter((x) => x !== childId)));
    d.attempts = d.attempts.filter((a) => a.childId !== childId);
    d.lessonProgress = d.lessonProgress.filter((a) => a.childId !== childId);
    d.recommendations = d.recommendations.filter((a) => a.childId !== childId);
  });
}

/** Set or reset the PIN; also unlocks a locked profile (M3.4). */
export async function resetChildPin(childId: string, pin: string) {
  await latency();
  const { parent } = ownChild(childId);
  if (!PIN_RE.test(pin)) throw new ServiceError("The PIN must be 4 digits.", "invalid");
  mutateDB((d) => {
    const c = d.children.find((x) => x.id === childId)!;
    const wasLocked = !!c.lockedAt;
    c.pinHash = hashSecret(pin);
    c.failedPinAttempts = 0;
    c.lockedAt = undefined;
    d.loginActivity.unshift({ id: uid("la"), childId, parentId: parent.id, at: nowISO(), outcome: wasLocked ? "unlocked" : "pin_reset", method: "parent" });
  });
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
  return { parent: { name: parent.name, email: parent.email, card: parent.card, verified: parent.verified }, current, subscriptions: subs, plans, receipts, payments };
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
  return { products, owned, verified: parent.verified, email: parent.email, activePlan };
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
  if (!parent.verified) alerts.push({ tone: "warning", title: "Please verify your email", body: "You need to verify your email before you can buy.", href: "/parent/settings#verify", cta: "Verify now" });
  if (sub?.status === "past_due_grace") alerts.push({ tone: "danger", title: "Payment failed", body: `Update your card before ${new Date(sub.graceEndsAt ?? "").toLocaleDateString("en-GB", { day: "numeric", month: "short" })} to keep access.`, href: "/parent/billing", cta: "Update card" });
  if (sub?.status === "paused") alerts.push({ tone: "danger", title: "Access paused", body: "We could not take payment. Update your card to restore access.", href: "/parent/billing", cta: "Fix payment" });
  if (sub?.status === "cancel_at_period_end") alerts.push({ tone: "info", title: "Plan cancelled", body: "Access continues to the end of your paid period.", href: "/parent/billing", cta: "Resume plan" });
  db.children.filter((c) => c.parentId === parent.id && c.lockedAt).forEach((c) => alerts.push({ tone: "warning", title: `${c.nickname}'s profile is locked`, body: "Too many wrong PIN attempts. Reset the PIN to unlock.", href: "/parent/children", cta: "Reset PIN" }));
  return {
    parent: { name: parent.name, verified: parent.verified },
    subscription: sub ? { ...sub, product: db.products.find((p) => p.id === sub.productId)! } : undefined,
    alerts,
    hasPurchases: db.entitlements.some((e) => e.parentId === parent.id),
  };
}
