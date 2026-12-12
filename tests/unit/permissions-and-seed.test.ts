import { describe, expect, it } from "vitest";
import { buildSeed } from "@/lib/demo-db/seed";
import { ACCOUNT_IDS } from "@/lib/demo-db/seed/account-ids";
import { sha256 } from "@/lib/demo-db/hash";
import { childAccess } from "@/lib/services/entitlements";
import { adminNav } from "@/config/navigation";

describe("Phase 1 admin (single role, no teacher portal)", () => {
  const db = buildSeed(Date.parse("2026-11-05T12:00:00Z"));
  it("demo content is authored by the seeded admin account", () => {
    expect(db.questions.every((q) => q.authorId === ACCOUNT_IDS.admin)).toBe(true);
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
});

describe("seed integrity", () => {
  const NOW = Date.parse("2026-11-05T12:00:00Z");
  const db = buildSeed(NOW);

  it("holds no accounts: parents and children come from the API", () => {
    expect(db.parents).toHaveLength(0);
    expect(db.children).toHaveLength(0);
    const json = JSON.stringify(db);
    for (const secret of ["passwordHash", "pinHash", "familyCode"]) expect(json).not.toContain(secret);
  });

  it("no full card numbers are stored (only brand + last 4)", () => {
    const json = JSON.stringify(db);
    expect(json).not.toMatch(/4242\s?4242/);
    expect(json).not.toMatch(/4000\s?0000/);
  });

  it("Ayaan has a weak 11+ fractions topic and a revision recommendation", () => {
    const rec = db.recommendations.find((r) => r.childId === ACCOUNT_IDS.children.ayaan && r.topicId === "t-11plus-fractions");
    expect(rec).toBeDefined();
    expect(rec!.assessmentIds.length + rec!.lessonIds.length).toBeGreaterThan(0);
    const from = db.attempts.find((a) => a.id === rec!.fromAttemptId)!;
    expect(from.topicBreakdown!.find((t) => t.topicId === "t-11plus-fractions")!.pct).toBeLessThan(60);
  });

  it("Ayaan has at least 4 mock attempts for the trend chart", () => {
    const mocks = db.attempts.filter((a) => a.childId === ACCOUNT_IDS.children.ayaan && a.assessmentId.startsWith("a-mock"));
    expect(mocks.length).toBeGreaterThanOrEqual(4);
  });

  it("demo purchases point at the seeded accounts, with the right states", () => {
    expect(db.subscriptions.find((s) => s.parentId === ACCOUNT_IDS.parents.james)!.status).toBe("past_due_grace");
    expect(db.orders.filter((o) => o.parentId === ACCOUNT_IDS.parents.nadia)).toHaveLength(0);
  });

  it("Sarah's two children both have plan access, a stranger has none", () => {
    expect(childAccess(db, ACCOUNT_IDS.children.ayaan, NOW).courseIds.has("c-11plus")).toBe(true);
    expect(childAccess(db, ACCOUNT_IDS.children.zara, NOW).courseIds.has("c-y3")).toBe(true);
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
