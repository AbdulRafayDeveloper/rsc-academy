import { describe, expect, it } from "vitest";
import { can, hasAdmin, hasStudio } from "@/lib/permissions";
import { buildSeed, DEMO_PASSWORD } from "@/lib/demo-db/seed";
import { hashSecret, sha256, verifySecret } from "@/lib/demo-db/hash";
import { childAccess } from "@/lib/services/entitlements";
import { adminNav, requiredPermFor, studioNav } from "@/config/navigation";

describe("permission matrix (M2.3, M12.2)", () => {
  it("teacher can author but not review/publish or reach admin", () => {
    expect(can(["teacher"], "studio.author")).toBe(true);
    expect(can(["teacher"], "studio.review")).toBe(false);
    expect(can(["teacher"], "studio.publish")).toBe(false);
    expect(hasAdmin(["teacher"])).toBe(false);
  });
  it("approver reviews and publishes, no payments", () => {
    expect(can(["approver"], "studio.review")).toBe(true);
    expect(can(["approver"], "studio.publish")).toBe(true);
    expect(can(["approver"], "admin.refunds")).toBe(false);
    expect(can(["approver"], "admin.orders")).toBe(false);
  });
  it("ops admin: no CSV export, no security, no role changes, no studio", () => {
    expect(can(["ops_admin"], "admin.products")).toBe(true);
    expect(can(["ops_admin"], "admin.refunds")).toBe(true);
    expect(can(["ops_admin"], "admin.reports.export")).toBe(false);
    expect(can(["ops_admin"], "admin.security")).toBe(false);
    expect(can(["ops_admin"], "admin.staff.roles")).toBe(false);
    expect(hasStudio(["ops_admin"])).toBe(false);
  });
  it("super admin can do everything", () => {
    for (const p of ["admin.reports.export", "admin.security", "admin.staff.roles", "studio.review", "admin.audit"] as const) {
      expect(can(["super_admin"], p)).toBe(true);
    }
  });
  it("multi-role staff merge permissions (Shola = approver + teacher)", () => {
    expect(can(["approver", "teacher"], "studio.author")).toBe(true);
    expect(can(["approver", "teacher"], "studio.review")).toBe(true);
  });
  it("direct URLs map to the right permission", () => {
    expect(requiredPermFor("/studio/review/rev_2", studioNav)).toBe("studio.review");
    expect(requiredPermFor("/admin/settings", adminNav)).toBe("admin.settings");
    expect(requiredPermFor("/admin/products/prod-monthly", adminNav)).toBe("admin.products");
    expect(requiredPermFor("/admin", adminNav)).toBe("admin.view");
  });
});

describe("hashing", () => {
  it("sha256 matches a known vector", () => {
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(sha256("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("verifies secrets", () => {
    expect(verifySecret("1234", hashSecret("1234"))).toBe(true);
    expect(verifySecret("1235", hashSecret("1234"))).toBe(false);
  });
});

describe("seed integrity", () => {
  const NOW = Date.parse("2026-11-05T12:00:00Z");
  const db = buildSeed(NOW);

  it("Sarah has two children: Ayaan (fox, Y5) and Zara (panda, Y3), family code FAM-7K2Q", () => {
    const sarah = db.parents.find((p) => p.email === "sarah@demo.rsc-academy.test")!;
    expect(sarah.familyCode).toBe("FAM-7K2Q");
    const kids = db.children.filter((c) => c.parentId === sarah.id);
    expect(kids.map((k) => k.nickname).sort()).toEqual(["Ayaan", "Zara"]);
    expect(kids.find((k) => k.nickname === "Ayaan")).toMatchObject({ avatarId: "fox", yearGroup: 5 });
    expect(kids.find((k) => k.nickname === "Zara")).toMatchObject({ avatarId: "panda", yearGroup: 3 });
  });

  it("no plain-text PINs or passwords are stored", () => {
    for (const c of db.children) {
      expect(c.pinHash).toMatch(/^[0-9a-f]{64}$/);
      expect(Object.values(c)).not.toContain("1234");
    }
    for (const p of db.parents) {
      expect(p.passwordHash).not.toBe(DEMO_PASSWORD);
      expect(verifySecret(DEMO_PASSWORD, p.passwordHash)).toBe(true);
    }
    expect(JSON.stringify(db)).not.toContain(DEMO_PASSWORD);
    expect(verifySecret("1234", db.children.find((c) => c.id === "ch-ayaan")!.pinHash)).toBe(true);
    expect(verifySecret("5678", db.children.find((c) => c.id === "ch-zara")!.pinHash)).toBe(true);
  });

  it("no full card numbers are stored (only brand + last 4)", () => {
    const json = JSON.stringify(db);
    expect(json).not.toMatch(/4242\s?4242/);
    expect(json).not.toMatch(/4000\s?0000/);
  });

  it("Ayaan has a weak 11+ fractions topic and a revision recommendation", () => {
    const rec = db.recommendations.find((r) => r.childId === "ch-ayaan" && r.topicId === "t-11plus-fractions");
    expect(rec).toBeDefined();
    expect(rec!.assessmentIds.length + rec!.lessonIds.length).toBeGreaterThan(0);
    const from = db.attempts.find((a) => a.id === rec!.fromAttemptId)!;
    expect(from.topicBreakdown!.find((t) => t.topicId === "t-11plus-fractions")!.pct).toBeLessThan(60);
  });

  it("Ayaan has at least 4 mock attempts for the trend chart", () => {
    const mocks = db.attempts.filter((a) => a.childId === "ch-ayaan" && a.assessmentId.startsWith("a-mock"));
    expect(mocks.length).toBeGreaterThanOrEqual(4);
  });

  it("demo accounts exist with the right states", () => {
    expect(db.parents.find((p) => p.email === "unverified@demo.rsc-academy.test")!.verified).toBe(false);
    expect(db.subscriptions.find((s) => s.parentId === "p-late")!.status).toBe("past_due_grace");
    const newParent = db.parents.find((p) => p.email === "new@demo.rsc-academy.test")!;
    expect(db.orders.filter((o) => o.parentId === newParent.id)).toHaveLength(0);
    expect(db.staff.find((s) => s.email === "shola@demo.rsc-academy.test")!.roles.sort()).toEqual(["approver", "teacher"]);
  });

  it("Sarah's two children both have plan access, a stranger has none", () => {
    expect(childAccess(db, "ch-ayaan", NOW).courseIds.has("c-11plus")).toBe(true);
    expect(childAccess(db, "ch-zara", NOW).courseIds.has("c-y3")).toBe(true);
    expect(childAccess(db, "ch-unknown", NOW).courseIds.size).toBe(0);
  });

  it("refunded order has revoked access (Emma's mock pack)", () => {
    const e = db.entitlements.find((x) => x.id === "ent_emma_mock")!;
    expect(e.revokedAt).toBeDefined();
  });

  it("only live products are public, all demo-priced in GBP pence", () => {
    expect(db.products.some((p) => p.status === "draft")).toBe(true);
    for (const p of db.products) {
      expect(Number.isInteger(p.pricePence)).toBe(true);
      expect(p.demoPrice).toBe(true);
    }
  });

  it("question Q-0036 has a pending v2 while v1 stays published (checklist #6)", () => {
    const q = db.questions.find((x) => x.id === "Q-0036")!;
    expect(q.currentVersion).toBe(2);
    expect(q.publishedVersion).toBe(1);
    expect(q.status).toBe("in_review");
  });

  it("is deterministic for the same clock", () => {
    const again = buildSeed(NOW);
    expect(again.attempts.map((a) => a.scorePct)).toEqual(db.attempts.map((a) => a.scorePct));
  });
});
