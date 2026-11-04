import { describe, expect, it } from "vitest";
import {
  canChildOpen,
  childAccess,
  isEntitlementActive,
  productsUnlocking,
  seatInfo,
  subscriptionGivesAccess,
} from "@/lib/services/entitlements";
import type { Entitlement, Subscription } from "@/types";

const NOW = Date.parse("2026-11-05T12:00:00Z");
const DAY = 86_400_000;
const iso = (d: number) => new Date(NOW + d * DAY).toISOString();

const sub = (o: Partial<Subscription>): Subscription => ({
  id: "sub1",
  parentId: "p1",
  productId: "prod-monthly",
  status: "active",
  seats: 1,
  currentPeriodStart: iso(-10),
  currentPeriodEnd: iso(20),
  createdAt: iso(-40),
  ...o,
});

const ent = (o: Partial<Entitlement>): Entitlement => ({
  id: "e1",
  parentId: "p1",
  productId: "prod-x",
  courseIds: [],
  assessmentIds: [],
  workbookIds: [],
  seats: 1,
  assignedChildIds: ["ch1"],
  startsAt: iso(-1),
  source: "purchase",
  ...o,
});

describe("checklist #1: one workbook unlocks only that workbook", () => {
  const db = {
    subscriptions: [],
    lessons: [{ id: "l1", courseId: "c-11plus" }] as never[],
    entitlements: [ent({ workbookIds: ["wb-y5-fractions"] })],
  };
  it("opens the workbook it was bought for", () => {
    expect(canChildOpen(db, "ch1", NOW, { kind: "workbook", id: "wb-y5-fractions" })).toBe(true);
  });
  it("does not open other workbooks, courses, lessons or mocks", () => {
    expect(canChildOpen(db, "ch1", NOW, { kind: "workbook", id: "wb-y3-place-value" })).toBe(false);
    expect(canChildOpen(db, "ch1", NOW, { kind: "course", id: "c-11plus" })).toBe(false);
    expect(canChildOpen(db, "ch1", NOW, { kind: "lesson", id: "l1" })).toBe(false);
    expect(canChildOpen(db, "ch1", NOW, { kind: "assessment", id: "a-mock-45" })).toBe(false);
  });
});

describe("checklist #3: children are separate", () => {
  const db = {
    subscriptions: [],
    entitlements: [ent({ assignedChildIds: ["ch-ayaan"], courseIds: ["c-11plus"] }), ent({ id: "e2", assignedChildIds: ["ch-zara"], courseIds: ["c-y3"] })],
  };
  it("each child sees only their own assignments", () => {
    expect([...childAccess(db, "ch-ayaan", NOW).courseIds]).toEqual(["c-11plus"]);
    expect([...childAccess(db, "ch-zara", NOW).courseIds]).toEqual(["c-y3"]);
    expect(childAccess(db, "ch-stranger", NOW).courseIds.size).toBe(0);
  });
  it("an unassigned purchase gives nobody access", () => {
    const d = { subscriptions: [], entitlements: [ent({ assignedChildIds: [], courseIds: ["c-y5"] })] };
    expect(childAccess(d, "ch1", NOW).courseIds.size).toBe(0);
  });
});

describe("entitlement dates and revocation (M4.4, refunds)", () => {
  it("revoked entitlements give no access", () => {
    expect(isEntitlementActive({ subscriptions: [] }, ent({ revokedAt: iso(-0.5) }), NOW)).toBe(false);
  });
  it("fixed-duration access ends automatically", () => {
    expect(isEntitlementActive({ subscriptions: [] }, ent({ endsAt: iso(1) }), NOW)).toBe(true);
    expect(isEntitlementActive({ subscriptions: [] }, ent({ endsAt: iso(-1) }), NOW)).toBe(false);
  });
  it("future start is not active yet", () => {
    expect(isEntitlementActive({ subscriptions: [] }, ent({ startsAt: iso(1) }), NOW)).toBe(false);
  });
  it("lifetime access has no end", () => {
    expect(isEntitlementActive({ subscriptions: [] }, ent({}), NOW + 3650 * DAY)).toBe(true);
  });
  it("subscription entitlement follows its subscription", () => {
    const e = ent({ subscriptionId: "sub1", source: "subscription" });
    expect(isEntitlementActive({ subscriptions: [sub({})] }, e, NOW)).toBe(true);
    expect(isEntitlementActive({ subscriptions: [sub({ status: "paused" })] }, e, NOW)).toBe(false);
    expect(isEntitlementActive({ subscriptions: [] }, e, NOW)).toBe(false);
  });
});

describe("subscription lifecycle (flow F)", () => {
  it("active gives access", () => expect(subscriptionGivesAccess(sub({}), NOW)).toBe(true));
  it("grace period gives access until graceEndsAt", () => {
    expect(subscriptionGivesAccess(sub({ status: "past_due_grace", graceEndsAt: iso(3) }), NOW)).toBe(true);
    expect(subscriptionGivesAccess(sub({ status: "past_due_grace", graceEndsAt: iso(-1) }), NOW)).toBe(false);
  });
  it("paused and cancelled give no access", () => {
    expect(subscriptionGivesAccess(sub({ status: "paused" }), NOW)).toBe(false);
    expect(subscriptionGivesAccess(sub({ status: "cancelled" }), NOW)).toBe(false);
  });
  it("cancel at period end keeps access until the period ends", () => {
    expect(subscriptionGivesAccess(sub({ status: "cancel_at_period_end", currentPeriodEnd: iso(5) }), NOW)).toBe(true);
    expect(subscriptionGivesAccess(sub({ status: "cancel_at_period_end", currentPeriodEnd: iso(-1) }), NOW)).toBe(false);
  });
});

describe("seats and unlock suggestions", () => {
  it("counts seats", () => {
    expect(seatInfo(ent({ seats: 2, assignedChildIds: ["a"] }))).toEqual({ used: 1, total: 2, free: 1 });
    expect(seatInfo(ent({ seats: 1, assignedChildIds: ["a", "b"] })).free).toBe(0);
  });
  it("suggests the cheapest live product that unlocks a resource", () => {
    const products = [
      { id: "a", status: "live", pricePence: 3900, unlocks: { courseIds: ["c-11plus"], assessmentIds: [], workbookIds: [] } },
      { id: "b", status: "live", pricePence: 1999, unlocks: { courseIds: ["c-11plus"], assessmentIds: [], workbookIds: [] } },
      { id: "c", status: "draft", pricePence: 100, unlocks: { courseIds: ["c-11plus"], assessmentIds: [], workbookIds: [] } },
    ] as never[];
    expect(productsUnlocking({ products }, { courseId: "c-11plus" }).map((p) => p.id)).toEqual(["b", "a"]);
  });
});
