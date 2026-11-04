"use client";
/**
 * Assessment engine for learners (M7): start, autosave, resume, deadline timer,
 * auto-submit, marking against the stored answer-key versions, reveal rules, revision.
 */
import type { AnswerValue, Assessment, AssessmentSettings, Attempt, DemoDB, Question, QuestionVersion } from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO, nowMs } from "@/lib/demo-db/clock";
import { uid } from "@/lib/utils";
import { latency, requireChild, requireChildAccess, ServiceError } from "./_base";
import { childAccess } from "./entitlements";
import { markAttempt, starsFor } from "./marking";
import { applyRevision, evaluateRevision } from "./revision";

/* ---------------- helpers ---------------- */
export function publishedVersion(a: Assessment) {
  const v = a.publishedVersion ?? a.currentVersion;
  return a.versions.find((x) => x.version === v) ?? a.versions[a.versions.length - 1];
}

export function settingsFor(a: Assessment, version?: number): AssessmentSettings {
  const v = version ? a.versions.find((x) => x.version === version) : undefined;
  return (v ?? publishedVersion(a)).settings;
}

function questionVersion(q: Question, version: number): QuestionVersion {
  return q.versions.find((v) => v.version === version) ?? q.versions[q.versions.length - 1];
}

function attemptsUsed(db: DemoDB, childId: string, assessmentId: string) {
  return db.attempts.filter((x) => x.childId === childId && x.assessmentId === assessmentId).length;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** May the reveal rule show answers and explanations for this attempt? (M7.4) */
export function canReveal(settings: AssessmentSettings, used: number): boolean {
  if (settings.reveal === "never") return false;
  if (settings.reveal === "after_submit") return true;
  return used >= settings.attemptLimit;
}

/* ---------------- Listing ---------------- */
export interface AssessmentCard {
  assessment: Assessment;
  questionCount: number;
  timeLimitMin?: number;
  attemptLimit: number;
  attemptsUsed: number;
  attemptsLeft: number;
  inProgressAttemptId?: string;
  bestPct?: number;
  lastPct?: number;
  topicTitles: string[];
}

export async function listMyAssessments() {
  await latency();
  const child = requireChild();
  const db = getDB();
  const access = childAccess(db, child.id, nowMs());
  const cards: AssessmentCard[] = db.assessments
    .filter((a) => access.assessmentIds.has(a.id) && a.status === "published")
    .map((a) => {
      const v = publishedVersion(a);
      const mine = db.attempts.filter((x) => x.childId === child.id && x.assessmentId === a.id);
      const done = mine.filter((x) => x.status !== "in_progress").sort((x, y) => (y.submittedAt ?? "").localeCompare(x.submittedAt ?? ""));
      return {
        assessment: a,
        questionCount: v.questionRefs.length,
        timeLimitMin: v.settings.timeLimitMin,
        attemptLimit: v.settings.attemptLimit,
        attemptsUsed: mine.length,
        attemptsLeft: Math.max(0, v.settings.attemptLimit - mine.length),
        inProgressAttemptId: mine.find((x) => x.status === "in_progress")?.id,
        bestPct: done.length ? Math.max(...done.map((x) => x.scorePct ?? 0)) : undefined,
        lastPct: done[0]?.scorePct,
        topicTitles: a.topicIds.map((t) => db.topics.find((x) => x.id === t)?.title).filter((x): x is string => !!x),
      };
    });
  const yearRank = (c: AssessmentCard) =>
    c.assessment.yearGroup === child.yearGroup ? 0 : c.assessment.yearGroup === "11plus" ? 1 : 2;
  cards.sort((a, b) => yearRank(a) - yearRank(b));
  return {
    child,
    diagnostics: cards.filter((c) => c.assessment.kind === "diagnostic"),
    mocks: cards.filter((c) => c.assessment.kind === "mock"),
    quizzes: cards.filter((c) => c.assessment.kind === "quiz" && !c.assessment.isRevision),
    revision: cards.filter((c) => c.assessment.kind === "quiz" && c.assessment.isRevision),
  };
}

/* ---------------- Start / resume ---------------- */
export async function startAttempt(assessmentId: string): Promise<string> {
  await latency();
  const child = requireChild();
  const db = getDB();
  const a = db.assessments.find((x) => x.id === assessmentId);
  if (!a || a.status !== "published" || !childAccess(db, child.id, nowMs()).assessmentIds.has(assessmentId))
    throw new ServiceError("This quiz isn't in your learning space.", "forbidden");
  const existing = db.attempts.find((x) => x.childId === child.id && x.assessmentId === assessmentId && x.status === "in_progress");
  if (existing) return existing.id;
  const v = publishedVersion(a);
  if (attemptsUsed(db, child.id, assessmentId) >= v.settings.attemptLimit)
    throw new ServiceError("You've used all your tries for this one. Great effort!", "conflict");

  // Pin the answer-key version used (M7.5): the question's published version at start time.
  const answerKeyVersions: Record<string, number> = {};
  const ids: string[] = [];
  for (const ref of v.questionRefs) {
    const q = db.questions.find((x) => x.id === ref.questionId);
    if (!q) continue;
    answerKeyVersions[q.id] = q.publishedVersion ?? ref.version;
    ids.push(q.id);
  }
  const start = nowMs();
  const id = uid("att");
  mutateDB((d) => {
    d.attempts.push({
      id,
      childId: child.id,
      assessmentId,
      assessmentVersion: v.version,
      answerKeyVersions,
      questionOrder: v.settings.randomise ? shuffle(ids) : ids,
      startedAt: new Date(start).toISOString(),
      deadlineAt: v.settings.timeLimitMin ? new Date(start + v.settings.timeLimitMin * 60_000).toISOString() : undefined,
      answers: {},
      flagged: [],
      status: "in_progress",
    });
  });
  return id;
}

/* ---------------- Player view (never includes answer keys) ---------------- */
export interface PlayerQuestion {
  id: string;
  type: Question["type"];
  marks: number;
  prompt: string;
  options: string[];
  unit?: string;
  topicTitle: string;
}

export interface PlayerView {
  attempt: Attempt;
  assessment: Assessment;
  settings: AssessmentSettings;
  questions: PlayerQuestion[];
}

function ownAttempt(attemptId: string) {
  const child = requireChild();
  const db = getDB();
  const attempt = db.attempts.find((a) => a.id === attemptId);
  if (!attempt || attempt.childId !== child.id) throw new ServiceError("This quiz belongs to someone else.", "forbidden");
  return { db, attempt, child };
}

type Pending = Record<string, { value: AnswerValue; at: number }>;

/** Merge answers that were saved locally while offline, if they were made before the deadline. */
function mergePending(attempt: Attempt, pending: Pending | undefined): Record<string, AnswerValue> {
  const answers = { ...attempt.answers };
  if (!pending) return answers;
  const deadline = attempt.deadlineAt ? new Date(attempt.deadlineAt).getTime() : Infinity;
  for (const [qid, p] of Object.entries(pending)) {
    if (p.at <= deadline && attempt.questionOrder.includes(qid)) answers[qid] = p.value;
  }
  return answers;
}

/**
 * Load an attempt for the player. If the deadline has passed (e.g. the child closed the tab),
 * the attempt is auto-submitted with the saved answers (plus any queued offline answers made in time).
 */
export async function getAttemptView(attemptId: string, pending?: Pending): Promise<PlayerView> {
  await latency(120, 250);
  const { db, attempt } = ownAttempt(attemptId);
  if (attempt.status === "in_progress" && attempt.deadlineAt && new Date(attempt.deadlineAt).getTime() <= nowMs()) {
    finalise(attemptId, mergePending(attempt, pending), true);
  }
  const fresh = getDB().attempts.find((a) => a.id === attemptId)!;
  const assessment = db.assessments.find((a) => a.id === fresh.assessmentId)!;
  const settings = settingsFor(assessment, fresh.assessmentVersion);
  const questions = fresh.questionOrder.map((qid) => {
    const q = db.questions.find((x) => x.id === qid)!;
    const v = questionVersion(q, fresh.answerKeyVersions[qid] ?? q.currentVersion);
    return {
      id: q.id,
      type: q.type,
      marks: q.marks,
      prompt: v.prompt,
      options: v.options,
      unit: v.unit,
      topicTitle: db.topics.find((t) => t.id === q.topicId)?.title ?? "",
    };
  });
  return { attempt: fresh, assessment, settings, questions };
}

/** Autosave a single answer (M7.3). `answeredAt` lets queued offline answers count if made in time. */
export async function saveAnswer(attemptId: string, questionId: string, value: AnswerValue, answeredAt = nowMs()) {
  await latency(60, 140);
  const { attempt } = ownAttempt(attemptId);
  if (attempt.status !== "in_progress") throw new ServiceError("This quiz has already been handed in.", "conflict");
  if (!attempt.questionOrder.includes(questionId)) throw new ServiceError("Unknown question.", "invalid");
  if (attempt.deadlineAt && answeredAt > new Date(attempt.deadlineAt).getTime())
    throw new ServiceError("Time is up, so this answer could not be saved.", "conflict");
  mutateDB((d) => {
    const a = d.attempts.find((x) => x.id === attemptId)!;
    a.answers[questionId] = value;
  });
  return { savedAt: nowISO() };
}

export async function saveAnswers(attemptId: string, pending: Pending) {
  for (const [qid, p] of Object.entries(pending)) {
    try {
      await saveAnswer(attemptId, qid, p.value, p.at);
    } catch (e) {
      if ((e as ServiceError).code !== "conflict") throw e;
    }
  }
}

export async function toggleFlag(attemptId: string, questionId: string) {
  const { attempt } = ownAttempt(attemptId);
  if (attempt.status !== "in_progress") return;
  mutateDB((d) => {
    const a = d.attempts.find((x) => x.id === attemptId)!;
    a.flagged = a.flagged.includes(questionId) ? a.flagged.filter((x) => x !== questionId) : [...a.flagged, questionId];
  });
}

/** Marks, stores the result, evaluates revision rules, tells the parent. */
function finalise(attemptId: string, answers: Record<string, AnswerValue>, auto: boolean) {
  mutateDB((d) => {
    const a = d.attempts.find((x) => x.id === attemptId);
    if (!a || a.status !== "in_progress") return;
    const assessment = d.assessments.find((x) => x.id === a.assessmentId)!;
    const settings = settingsFor(assessment, a.assessmentVersion);
    a.answers = answers;
    a.status = auto ? "auto_submitted" : "submitted";
    const deadline = a.deadlineAt ? new Date(a.deadlineAt).getTime() : Infinity;
    a.submittedAt = new Date(Math.min(nowMs(), deadline)).toISOString();
    Object.assign(a, markAttempt(a, d.questions, settings.partialCredit));

    const outcome = evaluateRevision(d, a, nowMs(), () => uid("rec"));
    applyRevision(d, outcome, a.childId, nowISO());

    const child = d.children.find((c) => c.id === a.childId);
    if (child) {
      const weak = outcome.recommendations.map((r) => d.topics.find((t) => t.id === r.topicId)?.title).filter(Boolean);
      const locked = outcome.lockedTopicIds.map((id) => d.topics.find((t) => t.id === id)?.title).filter(Boolean);
      const bits = [
        weak.length ? `${weak.join(", ")} needs practice, so revision has been added.` : "",
        locked.length ? `${locked.join(", ")} needs practice (revision available to unlock).` : "",
      ].filter(Boolean);
      d.notifications.unshift({
        id: uid("n"),
        parentId: child.parentId,
        kind: "result",
        title: `${child.nickname} finished ${assessment.title}`,
        body: `Scored ${a.scorePct}%${auto ? " (handed in automatically when time ran out)" : ""}. ${bits.join(" ")}`.trim(),
        at: nowISO(),
        read: false,
        href: `/parent/progress/${child.id}`,
      });
    }
  });
}

export async function submitAttempt(attemptId: string, opts: { auto?: boolean; pending?: Pending } = {}) {
  await latency();
  const { attempt } = ownAttempt(attemptId);
  if (attempt.status !== "in_progress") return attemptId;
  finalise(attemptId, mergePending(attempt, opts.pending), !!opts.auto);
  return attemptId;
}

/* ---------------- Results ---------------- */
export interface ResultItem {
  questionId: string;
  prompt: string;
  type: Question["type"];
  options: string[];
  unit?: string;
  topicTitle: string;
  answer?: AnswerValue;
  awarded: number;
  max: number;
  correct: boolean;
  /** Only present when the reveal rule allows. */
  reveal?: { correctOptions: number[]; numericAnswer?: number; explanation: string };
  versionUsed: number;
}

export async function getResult(attemptId: string) {
  await latency();
  const db = getDB();
  const attempt = db.attempts.find((a) => a.id === attemptId);
  if (!attempt) throw new ServiceError("We couldn't find that result.", "not_found");
  requireChildAccess(attempt.childId); // checklist #7
  if (attempt.status === "in_progress") throw new ServiceError("This quiz hasn't been handed in yet.", "conflict");
  const assessment = db.assessments.find((a) => a.id === attempt.assessmentId)!;
  const settings = settingsFor(assessment, attempt.assessmentVersion);
  const used = attemptsUsed(db, attempt.childId, assessment.id);
  const reveal = canReveal(settings, used);
  const items: ResultItem[] = attempt.questionOrder.map((qid) => {
    const q = db.questions.find((x) => x.id === qid)!;
    const vNum = attempt.answerKeyVersions[qid] ?? q.currentVersion;
    const v = questionVersion(q, vNum);
    const m = attempt.perQuestion?.[qid] ?? { awarded: 0, max: q.marks, correct: false };
    return {
      questionId: qid,
      prompt: v.prompt,
      type: q.type,
      options: v.options,
      unit: v.unit,
      topicTitle: db.topics.find((t) => t.id === q.topicId)?.title ?? "",
      answer: attempt.answers[qid],
      ...m,
      reveal: reveal ? { correctOptions: v.correct, numericAnswer: v.numericAnswer, explanation: v.explanation } : undefined,
      versionUsed: vNum,
    };
  });
  const topics = (attempt.topicBreakdown ?? []).map((t) => ({
    ...t,
    title: db.topics.find((x) => x.id === t.topicId)?.title ?? t.topicId,
  }));
  const recs = db.recommendations.filter((r) => r.fromAttemptId === attempt.id && (r.lessonIds.length || r.assessmentIds.length));
  return {
    attempt,
    assessment,
    settings,
    stars: starsFor(attempt.scorePct ?? 0),
    reveal,
    revealRule: settings.reveal,
    attemptsLeft: Math.max(0, settings.attemptLimit - used),
    items,
    topics,
    revisionTopics: recs.map((r) => db.topics.find((t) => t.id === r.topicId)?.title ?? ""),
    passed: (attempt.scorePct ?? 0) >= settings.passMarkPct,
  };
}

export async function listMyResults() {
  await latency();
  const child = requireChild();
  const db = getDB();
  return db.attempts
    .filter((a) => a.childId === child.id && a.status !== "in_progress")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""))
    .map((a) => {
      const assessment = db.assessments.find((x) => x.id === a.assessmentId)!;
      return { attempt: a, assessment, stars: starsFor(a.scorePct ?? 0) };
    });
}

/* ---------------- Revision for Me ---------------- */
export async function getMyRevision() {
  await latency();
  const child = requireChild();
  const db = getDB();
  const access = childAccess(db, child.id, nowMs());
  return db.recommendations
    .filter((r) => r.childId === child.id)
    .map((r) => {
      const lessons = r.lessonIds
        .map((id) => db.lessons.find((l) => l.id === id))
        .filter((l): l is NonNullable<typeof l> => !!l && access.courseIds.has(l.courseId))
        .map((l) => ({ lesson: l, done: db.lessonProgress.some((p) => p.childId === child.id && p.lessonId === l.id && p.completedAt) }));
      const quizzes = r.assessmentIds
        .filter((id) => access.assessmentIds.has(id))
        .map((id) => db.assessments.find((a) => a.id === id))
        .filter((a): a is Assessment => !!a)
        .map((a) => {
          const v = publishedVersion(a);
          const used = attemptsUsed(db, child.id, a.id);
          return { assessment: a, attemptsLeft: Math.max(0, v.settings.attemptLimit - used) };
        });
      return { rec: r, topic: db.topics.find((t) => t.id === r.topicId), lessons, quizzes };
    })
    .filter((x) => x.lessons.length > 0 || x.quizzes.length > 0)
    .sort((a, b) => Number(!!a.rec.completedAt) - Number(!!b.rec.completedAt) || b.rec.createdAt.localeCompare(a.rec.createdAt));
}
