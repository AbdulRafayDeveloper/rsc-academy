"use client";
/**
 * Entitlements (M4.2 – M4.4): access = what was paid for, nothing more.
 * Pure helpers take the db so they are unit-testable and usable inside mutateDB.
 */
import type { DemoDB, Entitlement, Subscription } from "@/types";

/** Is this entitlement currently giving access at time `now`? */
export function isEntitlementActive(db: Pick<DemoDB, "subscriptions">, e: Entitlement, now: number): boolean {
  if (e.revokedAt) return false;
  if (new Date(e.startsAt).getTime() > now) return false;
  if (e.endsAt && new Date(e.endsAt).getTime() <= now) return false;
  if (e.subscriptionId) {
    const sub = db.subscriptions.find((s) => s.id === e.subscriptionId);
    if (!sub) return false;
    return subscriptionGivesAccess(sub, now);
  }
  return true;
}

/** active / grace / cancel-at-period-end (until period end) give access; paused / cancelled don't. */
export function subscriptionGivesAccess(sub: Subscription, now: number): boolean {
  switch (sub.status) {
    case "active":
      return true;
    case "past_due_grace":
      return !sub.graceEndsAt || new Date(sub.graceEndsAt).getTime() > now;
    case "cancel_at_period_end":
      return new Date(sub.currentPeriodEnd).getTime() > now;
    default:
      return false;
  }
}

/** Everything a child can open right now (union of their assigned, active entitlements). */
export function childAccess(db: Pick<DemoDB, "entitlements" | "subscriptions">, childId: string, now: number) {
  const courseIds = new Set<string>();
  const assessmentIds = new Set<string>();
  const workbookIds = new Set<string>();
  for (const e of db.entitlements) {
    if (!e.assignedChildIds.includes(childId)) continue;
    if (!isEntitlementActive(db, e, now)) continue;
    e.courseIds.forEach((x) => courseIds.add(x));
    e.assessmentIds.forEach((x) => assessmentIds.add(x));
    e.workbookIds.forEach((x) => workbookIds.add(x));
  }
  return { courseIds, assessmentIds, workbookIds };
}

export function canChildOpen(
  db: Pick<DemoDB, "entitlements" | "subscriptions" | "lessons">,
  childId: string,
  now: number,
  item: { kind: "course" | "assessment" | "workbook" | "lesson"; id: string },
): boolean {
  const a = childAccess(db, childId, now);
  switch (item.kind) {
    case "course":
      return a.courseIds.has(item.id);
    case "assessment":
      return a.assessmentIds.has(item.id);
    case "workbook":
      return a.workbookIds.has(item.id);
    case "lesson": {
      const l = db.lessons.find((x) => x.id === item.id);
      return !!l && a.courseIds.has(l.courseId);
    }
  }
}

/** Seats used/free on an entitlement (plans cover the number of child seats bought). */
export function seatInfo(e: Entitlement) {
  return { used: e.assignedChildIds.length, total: e.seats, free: Math.max(0, e.seats - e.assignedChildIds.length) };
}

/** Which live product would unlock a resource (for "Unlock with…" on the parent side, M8.2). */
export function productsUnlocking(
  db: Pick<DemoDB, "products">,
  item: { courseId?: string; assessmentId?: string; workbookId?: string },
) {
  return db.products
    .filter((p) => p.status === "live")
    .filter(
      (p) =>
        (item.courseId && p.unlocks.courseIds.includes(item.courseId)) ||
        (item.assessmentId && p.unlocks.assessmentIds.includes(item.assessmentId)) ||
        (item.workbookId && p.unlocks.workbookIds.includes(item.workbookId)),
    )
    .sort((a, b) => a.pricePence - b.pricePence);
}
