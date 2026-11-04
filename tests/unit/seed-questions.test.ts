import { describe, expect, it } from "vitest";
import { seedQuestions } from "@/lib/demo-db/seed/questions";
import { buildContent } from "@/lib/demo-db/seed/content";

describe("seed questions", () => {
  const content = buildContent();
  const topicIds = new Set(content.topics.map((t) => t.id));

  it("has at least 80 questions with unique IDs", () => {
    expect(seedQuestions.length).toBeGreaterThanOrEqual(80);
    expect(new Set(seedQuestions.map((q) => q.id)).size).toBe(seedQuestions.length);
  });

  it("keeps Q-0036 as the 18/24 simplification (referenced by the seed)", () => {
    expect(seedQuestions.find((x) => x.id === "Q-0036")?.prompt).toContain("18/24");
  });

  it("every question belongs to an existing topic", () => {
    for (const q of seedQuestions) expect(topicIds.has(q.topicId), `${q.id} -> ${q.topicId}`).toBe(true);
  });

  it("every topic has at least 2 questions", () => {
    for (const t of content.topics) {
      expect(seedQuestions.filter((q) => q.topicId === t.id).length, t.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("covers all three question types and all difficulties", () => {
    expect(new Set(seedQuestions.map((q) => q.type))).toEqual(new Set(["single", "multiple", "numeric"]));
    expect(new Set(seedQuestions.map((q) => q.difficulty))).toEqual(new Set([1, 2, 3]));
  });

  const numeric = seedQuestions.filter((q) => q.type === "numeric");
  it.each(numeric.map((q) => [q.id, q] as const))("%s numeric answer is recomputed correctly", (_id, q) => {
    expect(q.numericAnswer).toBeTypeOf("number");
    expect(q.check, `${q.id} needs a check()`).toBeTypeOf("function");
    expect(Math.abs(q.check!() - q.numericAnswer!)).toBeLessThanOrEqual((q.tolerance ?? 0) + 1e-9);
  });

  const choice = seedQuestions.filter((q) => q.type !== "numeric");
  it.each(choice.map((q) => [q.id, q] as const))("%s has valid option indexes", (_id, q) => {
    expect(q.options!.length).toBeGreaterThanOrEqual(2);
    if (q.type === "single") expect(q.correct!.length).toBe(1);
    if (q.type === "multiple") expect(q.correct!.length).toBeGreaterThanOrEqual(2);
    for (const i of q.correct!) {
      expect(Number.isInteger(i)).toBe(true);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThan(q.options!.length);
    }
    expect(new Set(q.options).size).toBe(q.options!.length);
  });

  it("every question has a child-friendly explanation", () => {
    for (const q of seedQuestions) expect(q.explanation.length, q.id).toBeGreaterThan(10);
  });
});

describe("content structure", () => {
  const c = buildContent();
  it("has the four courses", () => {
    expect(c.courses.map((x) => x.id).sort()).toEqual(["c-11plus", "c-y3", "c-y4", "c-y5"]);
  });
  it("has 3 timed 11+ mocks including a 3-minute demo mock", () => {
    const mocks = c.assessments.filter((a) => a.kind === "mock");
    expect(mocks).toHaveLength(3);
    expect(mocks.map((m) => m.versions[0].settings.timeLimitMin).sort((a, b) => a! - b!)).toEqual([3, 20, 45]);
  });
  it("has a diagnostic per year group and at least 2 topic quizzes per topic", () => {
    expect(c.assessments.filter((a) => a.kind === "diagnostic")).toHaveLength(3);
    for (const t of c.topics) {
      const quizzes = c.assessments.filter((a) => a.kind === "quiz" && !a.isRevision && a.topicIds.includes(t.id));
      expect(quizzes.length, t.id).toBeGreaterThanOrEqual(2);
    }
  });
  it("every assessment references existing questions", () => {
    const ids = new Set(c.questions.map((q) => q.id));
    for (const a of c.assessments) {
      expect(a.versions[0].questionRefs.length, a.id).toBeGreaterThan(0);
      for (const r of a.versions[0].questionRefs) expect(ids.has(r.questionId)).toBe(true);
    }
  });
  it("has 4 workbooks and one 60% revision rule per topic", () => {
    expect(c.workbooks).toHaveLength(4);
    expect(c.revisionRules.length).toBe(c.topics.length);
    for (const r of c.revisionRules) expect(r.versions[0].thresholdPct).toBe(60);
  });
  it("has at least 3 lessons per topic, each with captions and a transcript", () => {
    for (const t of c.topics) expect(c.lessons.filter((l) => l.topicId === t.id).length, t.id).toBeGreaterThanOrEqual(3);
    for (const l of c.lessons) {
      expect(l.captionsUrl).toMatch(/\.vtt$/);
      expect(l.transcript.length).toBeGreaterThan(20);
    }
  });
});
