import { describe, expect, it } from "vitest";
import {
  markAttempt,
  markMultiple,
  markNumeric,
  markQuestion,
  markSingle,
  parseNumeric,
  remainingMs,
  starsFor,
} from "@/lib/services/marking";
import type { Question, QuestionVersion } from "@/types";

const key = (o: Partial<QuestionVersion>): QuestionVersion => ({
  version: 1,
  prompt: "p",
  options: ["a", "b", "c", "d"],
  correct: [],
  explanation: "",
  editedBy: "x",
  editedAt: "2026-01-01T00:00:00Z",
  ...o,
});

describe("parseNumeric", () => {
  it("accepts thousands separators and spaces", () => {
    expect(parseNumeric("1,000")).toBe(1000);
    expect(parseNumeric(" 1000 ")).toBe(1000);
    expect(parseNumeric("1 000")).toBe(1000);
  });
  it("accepts negatives, decimals and currency", () => {
    expect(parseNumeric("-5")).toBe(-5);
    expect(parseNumeric("0.7")).toBe(0.7);
    expect(parseNumeric(".5")).toBe(0.5);
    expect(parseNumeric("£48")).toBe(48);
  });
  it("rejects text", () => {
    expect(parseNumeric("")).toBeNaN();
    expect(parseNumeric("twelve")).toBeNaN();
    expect(parseNumeric("1.2.3")).toBeNaN();
  });
});

describe("single choice", () => {
  const k = key({ correct: [2] });
  it("exact match only", () => {
    expect(markSingle([2], k)).toBe(true);
    expect(markSingle([1], k)).toBe(false);
    expect(markSingle([2, 1], k)).toBe(false);
    expect(markSingle(undefined, k)).toBe(false);
    expect(markSingle("2", k)).toBe(false);
  });
});

describe("multiple choice", () => {
  const k = key({ correct: [0, 2] });
  it("all-or-nothing without partial credit", () => {
    expect(markMultiple([0, 2], k, false)).toBe(1);
    expect(markMultiple([2, 0], k, false)).toBe(1);
    expect(markMultiple([0], k, false)).toBe(0);
    expect(markMultiple([0, 1, 2], k, false)).toBe(0);
  });
  it("partial credit: hits minus wrong picks, floored at 0", () => {
    expect(markMultiple([0], k, true)).toBe(0.5);
    expect(markMultiple([0, 1], k, true)).toBe(0);
    expect(markMultiple([1, 3], k, true)).toBe(0);
    expect(markMultiple([0, 1, 2], k, true)).toBe(0.5);
    expect(markMultiple([], k, true)).toBe(0);
  });
  it("awards marks proportionally", () => {
    const q = { type: "multiple" as const, marks: 2 };
    expect(markQuestion(q, k, [0], true)).toEqual({ awarded: 1, max: 2, correct: false });
    expect(markQuestion(q, k, [0, 2], true)).toEqual({ awarded: 2, max: 2, correct: true });
    expect(markQuestion(q, k, [0], false)).toEqual({ awarded: 0, max: 2, correct: false });
  });
});

describe("numeric", () => {
  it("exact with zero tolerance, comma- and space-insensitive", () => {
    const k = key({ options: [], numericAnswer: 1000, tolerance: 0 });
    expect(markNumeric("1000", k)).toBe(true);
    expect(markNumeric("1,000", k)).toBe(true);
    expect(markNumeric("  1000  ", k)).toBe(true);
    expect(markNumeric("1001", k)).toBe(false);
    expect(markNumeric("abc", k)).toBe(false);
    expect(markNumeric([1], k)).toBe(false);
    expect(markNumeric(undefined, k)).toBe(false);
  });
  it("respects absolute tolerance", () => {
    const k = key({ options: [], numericAnswer: 0.42, tolerance: 0.005 });
    expect(markNumeric("0.42", k)).toBe(true);
    expect(markNumeric("0.417", k)).toBe(true);
    expect(markNumeric("0.43", k)).toBe(false);
  });
  it("handles negative answers", () => {
    const k = key({ options: [], numericAnswer: -5, tolerance: 0 });
    expect(markNumeric("-5", k)).toBe(true);
    expect(markNumeric("5", k)).toBe(false);
  });
});

describe("markAttempt", () => {
  const q = (id: string, topicId: string, versions: QuestionVersion[]): Question => ({
    id,
    yearGroup: 5,
    topicId,
    type: "single",
    difficulty: 1,
    marks: 1,
    status: "published",
    authorId: "a",
    currentVersion: versions.length,
    versions,
    createdAt: "2026-01-01T00:00:00Z",
  });
  const q1 = q("Q1", "t-a", [key({ correct: [0] }), key({ version: 2, correct: [1] })]);
  const q2 = q("Q2", "t-b", [key({ correct: [3] })]);

  it("marks against the stored answer-key version (M7.5)", () => {
    const answers = { Q1: [0], Q2: [3] };
    const v1 = markAttempt({ questionOrder: ["Q1", "Q2"], answers, answerKeyVersions: { Q1: 1, Q2: 1 } }, [q1, q2], false);
    expect(v1.scorePct).toBe(100);
    const v2 = markAttempt({ questionOrder: ["Q1", "Q2"], answers, answerKeyVersions: { Q1: 2, Q2: 1 } }, [q1, q2], false);
    expect(v2.scorePct).toBe(50);
  });
  it("produces a per-topic breakdown", () => {
    const r = markAttempt(
      { questionOrder: ["Q1", "Q2"], answers: { Q1: [0], Q2: [1] }, answerKeyVersions: { Q1: 1, Q2: 1 } },
      [q1, q2],
      false,
    );
    expect(r.topicBreakdown).toEqual(
      expect.arrayContaining([
        { topicId: "t-a", pct: 100, awarded: 1, max: 1 },
        { topicId: "t-b", pct: 0, awarded: 0, max: 1 },
      ]),
    );
    expect(r.marksAwarded).toBe(1);
    expect(r.marksTotal).toBe(2);
  });
  it("unanswered questions score zero", () => {
    const r = markAttempt({ questionOrder: ["Q1", "Q2"], answers: {}, answerKeyVersions: { Q1: 1, Q2: 1 } }, [q1, q2], true);
    expect(r.scorePct).toBe(0);
  });
});

describe("stars and timer", () => {
  it("never gives zero stars", () => {
    expect(starsFor(0)).toBe(1);
    expect(starsFor(55)).toBe(2);
    expect(starsFor(80)).toBe(3);
  });
  it("remaining = deadline − now, never negative", () => {
    const now = Date.parse("2026-11-05T10:00:00Z");
    expect(remainingMs("2026-11-05T10:03:00Z", now)).toBe(180_000);
    expect(remainingMs("2026-11-05T09:59:00Z", now)).toBe(0);
    expect(remainingMs(undefined, now)).toBe(Infinity);
  });
  it("a refresh does not reset the timer (pure function of the stored deadline)", () => {
    const deadline = "2026-11-05T10:45:00Z";
    const t1 = Date.parse("2026-11-05T10:10:00Z");
    const t2 = t1 + 5 * 60_000;
    expect(remainingMs(deadline, t2)).toBe(remainingMs(deadline, t1) - 5 * 60_000);
  });
});
