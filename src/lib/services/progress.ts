"use client";
/**
 * Progress & reports (M9): per child, fully separate. Readable by the child's parent
 * (and by the child themself / ops staff via requireChildAccess).
 */
import type { Assessment, Attempt, Child, DemoDB, Product, Topic } from "@/types";
import { getDB } from "@/lib/demo-db/store";
import { nowMs } from "@/lib/demo-db/clock";
import { latency, requireChildAccess, requireParent } from "./_base";
import { canChildOpen, productsUnlocking } from "./entitlements";

export interface TopicScore {
  topic: Topic;
  courseTitle: string;
  pct: number;
  attempts: number;
  awarded: number;
  max: number;
}

export interface RecommendationView {
  id: string;
  topic: Topic;
  createdAt: string;
  completedAt?: string;
  fromAssessment?: string;
  items: { kind: "lesson" | "assessment"; id: string; title: string; entitled: boolean; unlockWith?: Product }[];
}

export interface ChildProgress {
  child: Child;
  attempts: (Attempt & { assessment: Assessment })[];
  topicScores: TopicScore[];
  mockTrend: { date: string; pct: number; title: string; attemptId: string }[];
  lessonsCompleted: number;
  lessonsStarted: number;
  courseProgress: { courseId: string; title: string; done: number; total: number; entitled: boolean }[];
  latest?: Attempt & { assessment: Assessment };
  recommendations: RecommendationView[];
  weakTopics: TopicScore[];
  nextStep: { label: string; detail: string };
  activity: { date: string; count: number }[];
}

/** Pure computation so it can be reused by reports and tests. */
export function computeChildProgress(db: DemoDB, childId: string, now: number): ChildProgress {
  const child = db.children.find((c) => c.id === childId)!;
  const attempts = db.attempts
    .filter((a) => a.childId === childId && a.status !== "in_progress")
    .map((a) => ({ ...a, assessment: db.assessments.find((x) => x.id === a.assessmentId)! }))
    .filter((a) => a.assessment)
    .sort((a, b) => (b.submittedAt ?? b.startedAt).localeCompare(a.submittedAt ?? a.startedAt));

  // Topic scores: weighted by marks, most recent 3 attempts per topic dominate
  const agg = new Map<string, { awarded: number; max: number; attempts: number }>();
  for (const a of attempts) {
    for (const t of a.topicBreakdown ?? []) {
      const cur = agg.get(t.topicId) ?? { awarded: 0, max: 0, attempts: 0 };
      if (cur.attempts < 3) {
        cur.awarded += t.awarded;
        cur.max += t.max;
        cur.attempts += 1;
      }
      agg.set(t.topicId, cur);
    }
  }
  const topicScores: TopicScore[] = [...agg.entries()]
    .map(([topicId, v]) => {
      const topic = db.topics.find((t) => t.id === topicId);
      if (!topic) return null;
      const course = db.courses.find((c) => c.id === topic.courseId);
      return { topic, courseTitle: course?.title ?? "", pct: v.max ? Math.round((v.awarded / v.max) * 100) : 0, attempts: v.attempts, awarded: v.awarded, max: v.max };
    })
    .filter((x): x is TopicScore => !!x)
    .sort((a, b) => a.courseTitle.localeCompare(b.courseTitle) || a.topic.order - b.topic.order);

  const mockTrend = attempts
    .filter((a) => a.assessment.kind === "mock" || a.assessment.kind === "diagnostic")
    .map((a) => ({ date: a.submittedAt ?? a.startedAt, pct: a.scorePct ?? 0, title: a.assessment.title, attemptId: a.id }))
    .reverse();

  const progress = db.lessonProgress.filter((p) => p.childId === childId);
  const completed = progress.filter((p) => p.completedAt);
  const courseProgress = db.courses.map((c) => {
    const lessons = db.lessons.filter((l) => l.courseId === c.id && l.status === "published");
    const done = lessons.filter((l) => completed.some((p) => p.lessonId === l.id)).length;
    return { courseId: c.id, title: c.title, done, total: lessons.length, entitled: canChildOpen(db, childId, now, { kind: "course", id: c.id }) };
  });

  const recommendations: RecommendationView[] = db.recommendations
    .filter((r) => r.childId === childId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => {
      const topic = db.topics.find((t) => t.id === r.topicId)!;
      const from = db.attempts.find((a) => a.id === r.fromAttemptId);
      const items: RecommendationView["items"] = [
        ...r.lessonIds.map((id) => {
          const l = db.lessons.find((x) => x.id === id);
          const entitled = canChildOpen(db, childId, now, { kind: "lesson", id });
          return { kind: "lesson" as const, id, title: l?.title ?? id, entitled, unlockWith: entitled ? undefined : productsUnlocking(db, { courseId: l?.courseId })[0] };
        }),
        ...r.assessmentIds.map((id) => {
          const a = db.assessments.find((x) => x.id === id);
          const entitled = canChildOpen(db, childId, now, { kind: "assessment", id });
          return { kind: "assessment" as const, id, title: a?.title ?? id, entitled, unlockWith: entitled ? undefined : productsUnlocking(db, { assessmentId: id })[0] };
        }),
      ];
      return { id: r.id, topic, createdAt: r.createdAt, completedAt: r.completedAt, fromAssessment: from ? db.assessments.find((x) => x.id === from.assessmentId)?.title : undefined, items };
    });

  const weakTopics = topicScores.filter((t) => t.pct < db.settings.defaultRevisionThreshold).sort((a, b) => a.pct - b.pct);

  let nextStep = { label: "Start the Starting Point Check", detail: "A short diagnostic so we know where to begin." };
  const openRec = recommendations.find((r) => !r.completedAt && r.items.some((i) => i.entitled));
  if (openRec) nextStep = { label: `Revise ${openRec.topic.title}`, detail: openRec.items.filter((i) => i.entitled).map((i) => i.title).join(" · ") };
  else if (attempts.length > 0) {
    const inProgress = courseProgress.find((c) => c.entitled && c.done < c.total && c.done > 0) ?? courseProgress.find((c) => c.entitled && c.done < c.total);
    if (inProgress) nextStep = { label: `Continue ${inProgress.title}`, detail: `${inProgress.done} of ${inProgress.total} lessons done` };
    else nextStep = { label: "Try a new quiz", detail: "Keep the momentum going." };
  }

  // activity per day for last 28 days
  const activity: { date: string; count: number }[] = [];
  for (let i = 27; i >= 0; i--) {
    const day = new Date(now - i * 86_400_000).toISOString().slice(0, 10);
    const count = attempts.filter((a) => (a.submittedAt ?? "").slice(0, 10) === day).length + progress.filter((p) => (p.completedAt ?? "").slice(0, 10) === day).length;
    activity.push({ date: day, count });
  }

  return {
    child,
    attempts,
    topicScores,
    mockTrend,
    lessonsCompleted: completed.length,
    lessonsStarted: progress.length,
    courseProgress,
    latest: attempts[0],
    recommendations,
    weakTopics,
    nextStep,
    activity,
  };
}

export async function getChildProgress(childId: string): Promise<ChildProgress> {
  await latency();
  const db = getDB();
  requireChildAccess(childId, db);
  return computeChildProgress(db, childId, nowMs());
}

export async function getFamilyProgress(): Promise<ChildProgress[]> {
  await latency();
  const db = getDB();
  const parent = requireParent(db);
  const now = nowMs();
  return db.children.filter((c) => c.parentId === parent.id).map((c) => computeChildProgress(db, c.id, now));
}

/** A single attempt's detail for the parent's report view. */
export async function getAttemptForParent(attemptId: string) {
  await latency();
  const db = getDB();
  const a = db.attempts.find((x) => x.id === attemptId);
  if (!a) throw new Error("Not found");
  requireChildAccess(a.childId, db);
  return { attempt: a, assessment: db.assessments.find((x) => x.id === a.assessmentId)!, topics: db.topics };
}
