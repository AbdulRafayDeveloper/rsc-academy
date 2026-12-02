import { describe, expect, it } from "vitest";
import { buildSeed, DEMO_PASSWORD } from "@/lib/demo-db/seed";
import { hashSecret, sha256, verifySecret } from "@/lib/demo-db/hash";
import { childAccess } from "@/lib/services/entitlements";
import { adminNav } from "@/config/navigation";

describe("Phase 1 admin (single role, no teacher portal)", () => {
  const db = buildSeed(Date.parse("2026-11-05T12:00:00Z"));
  it("has exactly one staff account and it is the admin", () => {
    expect(db.staff).toHaveLength(1);
    expect(db.staff[0]).toMatchObject({ email: "admin@demo.rsc-academy.test", status: "active" });
  });
  it("admin menu holds content and operations; removed pages are gone", () => {
    const hrefs = adminNav.map((i) => i.href);
    for (const h of ["/admin/courses", "/admin/questions", "/admin/quizzes", "/admin/import", "/admin/parents", "/admin/learners", "/admin/subscriptions", "/admin/audit-log"]) {
      expect(hrefs).toContain(h);
    }
    for (const h of ["/admin/staff", "/admin/email-templates"]) expect(hrefs).not.toContain(h);
    expect(hrefs.some((h) => h.startsWith("/studio"))).toBe(false);
  });
  it("Year 5 Maths follows the client catalogue: 9 strands, 10 modules, 30 lessons, each with lesson content", () => {
    const strands = db.strands.filter((x) => x.courseId === "c-y5");
    const topics = db.topics.filter((t) => t.courseId === "c-y5");
    const lessons = db.lessons.filter((l) => l.courseId === "c-y5");
    expect(strands).toHaveLength(9);
    expect(topics).toHaveLength(10);
    expect(topics.every((t) => /^BS-Y5-M\d\d$/.test(t.code ?? ""))).toBe(true);
    expect(lessons).toHaveLength(30);
    for (const l of lessons) {
      expect(l.code, l.id).toMatch(/^BS-Y5-M\d\d-L0[1-3]$/);
      expect(l.objective, l.id).toMatch(/^I can /);
      expect(l.content, l.id).toContain("## Check your answers");
    }
  });
  it("content is either draft or published (no review states)", () => {
    const states = new Set([...db.questions, ...db.lessons, ...db.assessments, ...db.courses].map((x) => x.status));
    for (const s of states) expect(["draft", "published"]).toContain(s);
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

  it("is deterministic for the same clock", () => {
    const again = buildSeed(NOW);
    expect(again.attempts.map((a) => a.scorePct)).toEqual(db.attempts.map((a) => a.scorePct));
  });
});
