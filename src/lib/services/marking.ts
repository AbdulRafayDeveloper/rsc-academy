/**
 * Pure, deterministic marking functions (M7.1, M7.6). No AI, objective questions only.
 */
import type { AnswerValue, Attempt, Question, QuestionVersion } from "@/types";

/** Accepts "1,000", " 1000 ", "£48", "0.7", "-3". Returns NaN if not a number. */
export function parseNumeric(raw: string): number {
  const cleaned = raw.trim().replace(/[,\s£%°]/g, "").replace(/(cm²|cm|kg|g|m)$/i, "");
  if (cleaned === "" || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

export function markSingle(answer: AnswerValue | undefined, key: QuestionVersion): boolean {
  return Array.isArray(answer) && answer.length === 1 && key.correct.length === 1 && answer[0] === key.correct[0];
}

/**
 * Multiple choice. All-or-nothing by default.
 * With partial credit: (correct picks − wrong picks) / total correct, floored at 0.
 * Returns a fraction 0..1.
 */
export function markMultiple(answer: AnswerValue | undefined, key: QuestionVersion, partialCredit: boolean): number {
  if (!Array.isArray(answer) || answer.length === 0) return 0;
  const correct = new Set(key.correct);
  const picked = new Set(answer);
  const hits = [...picked].filter((x) => correct.has(x)).length;
  const wrong = picked.size - hits;
  if (!partialCredit) return hits === correct.size && wrong === 0 ? 1 : 0;
  return Math.max(0, (hits - wrong) / correct.size);
}

export function markNumeric(answer: AnswerValue | undefined, key: QuestionVersion): boolean {
  if (typeof answer !== "string" || key.numericAnswer === undefined) return false;
  const v = parseNumeric(answer);
  if (Number.isNaN(v)) return false;
  const tol = key.tolerance ?? 0;
  return Math.abs(v - key.numericAnswer) <= tol + 1e-9;
}

export interface MarkedQuestion {
  awarded: number;
  max: number;
  correct: boolean;
}

export function markQuestion(
  q: Pick<Question, "type" | "marks">,
  key: QuestionVersion,
  answer: AnswerValue | undefined,
  partialCredit: boolean,
): MarkedQuestion {
  const max = q.marks;
  switch (q.type) {
    case "single": {
      const ok = markSingle(answer, key);
      return { awarded: ok ? max : 0, max, correct: ok };
    }
    case "multiple": {
      const frac = markMultiple(answer, key, partialCredit);
      return { awarded: Math.round(frac * max * 100) / 100, max, correct: frac === 1 };
    }
    case "numeric": {
      const ok = markNumeric(answer, key);
      return { awarded: ok ? max : 0, max, correct: ok };
    }
  }
}

/** Marks a whole attempt against the exact question versions it stored (M7.5). */
export function markAttempt(
  attempt: Pick<Attempt, "answers" | "answerKeyVersions" | "questionOrder">,
  questions: Question[],
  partialCredit: boolean,
): Pick<Attempt, "scorePct" | "marksAwarded" | "marksTotal" | "perQuestion" | "topicBreakdown"> {
  const perQuestion: NonNullable<Attempt["perQuestion"]> = {};
  const topicAgg: Record<string, { awarded: number; max: number }> = {};
  let awarded = 0;
  let total = 0;
  for (const qid of attempt.questionOrder) {
    const q = questions.find((x) => x.id === qid);
    if (!q) continue;
    const v = attempt.answerKeyVersions[qid] ?? q.currentVersion;
    const key = q.versions.find((x) => x.version === v) ?? q.versions[q.versions.length - 1];
    const m = markQuestion(q, key, attempt.answers[qid], partialCredit);
    perQuestion[qid] = m;
    awarded += m.awarded;
    total += m.max;
    topicAgg[q.topicId] ??= { awarded: 0, max: 0 };
    topicAgg[q.topicId].awarded += m.awarded;
    topicAgg[q.topicId].max += m.max;
  }
  const topicBreakdown = Object.entries(topicAgg).map(([topicId, a]) => ({
    topicId,
    awarded: a.awarded,
    max: a.max,
    pct: a.max === 0 ? 0 : Math.round((a.awarded / a.max) * 100),
  }));
  return {
    marksAwarded: Math.round(awarded * 100) / 100,
    marksTotal: total,
    scorePct: total === 0 ? 0 : Math.round((awarded / total) * 100),
    perQuestion,
    topicBreakdown,
  };
}

/** Stars for children: 1–3 stars, never zero (encouraging feedback). */
export function starsFor(pct: number): 1 | 2 | 3 {
  if (pct >= 80) return 3;
  if (pct >= 50) return 2;
  return 1;
}

/** Remaining time is always deadline − now (M7.3). */
export function remainingMs(deadlineAt: string | undefined, nowMs: number): number {
  if (!deadlineAt) return Infinity;
  return Math.max(0, new Date(deadlineAt).getTime() - nowMs);
}
