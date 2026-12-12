"use client";
/**
 * Learning library for the Learner Portal (M6). Every function requires a child session and
 * only returns what the child is entitled to (M4.3). Not entitled = not shown.
 */
import type { Course, Lesson, Strand, Topic, Workbook } from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO, nowMs } from "@/lib/demo-db/clock";
import { sha256 } from "@/lib/demo-db/hash";
import { getFamilySession } from "@/lib/auth/session-store";
import { latency, requireChild, ServiceError } from "./_base";
import { canChildOpen, childAccess } from "./entitlements";

const SIGNING_SECRET = "rsc-demo-signing-key";
export const WORKBOOK_LINK_TTL_MS = 5 * 60_000;
export const VIDEO_LINK_TTL_MS = 60 * 60_000;

/* ---------------- Signed links (demo of private storage / secure streaming) ---------------- */
function sign(payload: string) {
  return sha256(SIGNING_SECRET + payload).slice(0, 24);
}

function b64(s: string) {
  return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64(s: string) {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/");
  return decodeURIComponent(escape(atob(pad + "===".slice((pad.length + 3) % 4))));
}

export function signedVideoUrl(lesson: Lesson, childId: string) {
  const exp = nowMs() + VIDEO_LINK_TTL_MS;
  const sig = sign(`${lesson.id}:${childId}:${exp}`);
  return { url: `${lesson.videoUrl}?exp=${exp}&sig=${sig}`, expiresAt: new Date(exp).toISOString() };
}

/* ---------------- Types returned to pages ---------------- */
export interface CourseProgress {
  course: Course;
  totalLessons: number;
  doneLessons: number;
  pct: number;
}

export interface ContinueItem {
  lesson: Lesson;
  course: Course;
  topic: Topic;
  positionSec: number;
}

function lessonsOfCourse(courseId: string) {
  const db = getDB();
  const strands = db.strands.filter((s) => s.courseId === courseId).sort((a, b) => a.order - b.order);
  const out: Lesson[] = [];
  for (const s of strands) {
    for (const tid of s.topicIds) {
      const t = db.topics.find((x) => x.id === tid);
      if (!t) continue;
      for (const lid of t.lessonIds) {
        const l = db.lessons.find((x) => x.id === lid && x.status === "published");
        if (l) out.push(l);
      }
    }
  }
  return out;
}

function courseProgress(childId: string, course: Course): CourseProgress {
  const db = getDB();
  const lessons = lessonsOfCourse(course.id);
  const done = lessons.filter((l) => db.lessonProgress.some((p) => p.childId === childId && p.lessonId === l.id && p.completedAt)).length;
  return { course, totalLessons: lessons.length, doneLessons: done, pct: lessons.length ? Math.round((done / lessons.length) * 100) : 0 };
}

/* ---------------- Queries ---------------- */
export async function getMyCourses(): Promise<CourseProgress[]> {
  await latency();
  const child = requireChild();
  const db = getDB();
  const access = childAccess(db, child.id, nowMs());
  return db.courses
    .filter((c) => access.courseIds.has(c.id) && c.status === "published")
    .map((c) => courseProgress(child.id, c))
    .sort((a, b) => {
      // Child's own year group first, then 11+
      const rank = (c: Course) => (c.yearGroup === child.yearGroup ? 0 : c.yearGroup === "11plus" ? 1 : 2);
      return rank(a.course) - rank(b.course);
    });
}

/** "Continue where you left off": most recent started-but-not-done lesson, else next undone lesson. */
function findContinue(childId: string): ContinueItem | undefined {
  const db = getDB();
  const access = childAccess(db, childId, nowMs());
  const mine = db.lessonProgress
    .filter((p) => p.childId === childId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  for (const p of mine) {
    if (p.completedAt) continue;
    const lesson = db.lessons.find((l) => l.id === p.lessonId);
    if (!lesson || !access.courseIds.has(lesson.courseId)) continue;
    return {
      lesson,
      course: db.courses.find((c) => c.id === lesson.courseId)!,
      topic: db.topics.find((t) => t.id === lesson.topicId)!,
      positionSec: p.positionSec,
    };
  }
  // next undone lesson in the most recently touched course
  const lastCourse = mine.map((p) => db.lessons.find((l) => l.id === p.lessonId)?.courseId).find((c) => c && access.courseIds.has(c));
  const courseIds = lastCourse ? [lastCourse, ...access.courseIds] : [...access.courseIds];
  for (const cid of courseIds) {
    const next = lessonsOfCourse(cid).find((l) => !db.lessonProgress.some((p) => p.childId === childId && p.lessonId === l.id && p.completedAt));
    if (next)
      return {
        lesson: next,
        course: db.courses.find((c) => c.id === next.courseId)!,
        topic: db.topics.find((t) => t.id === next.topicId)!,
        positionSec: 0,
      };
  }
  return undefined;
}

export interface Suggestion {
  kind: "revision" | "quiz" | "lesson";
  title: string;
  reason: string;
  href: string;
}

export async function getLearnerHome() {
  await latency();
  const child = requireChild();
  const db = getDB();
  const now = nowMs();
  const access = childAccess(db, child.id, now);
  const courses = db.courses.filter((c) => access.courseIds.has(c.id)).map((c) => courseProgress(child.id, c));
  const cont = findContinue(child.id);
  const openRecs = db.recommendations.filter(
    (r) => r.childId === child.id && !r.completedAt && (r.lessonIds.length > 0 || r.assessmentIds.length > 0),
  );

  let suggestion: Suggestion | undefined;
  const rec = openRecs[0];
  if (rec) {
    const topic = db.topics.find((t) => t.id === rec.topicId);
    const aid = rec.assessmentIds.find((id) => access.assessmentIds.has(id));
    const lid = rec.lessonIds[0];
    suggestion = {
      kind: "revision",
      title: aid ? db.assessments.find((a) => a.id === aid)?.title ?? "Revision quiz" : db.lessons.find((l) => l.id === lid)?.title ?? "Revision",
      reason: `A little more practice on ${topic?.title.toLowerCase() ?? "this topic"} will help it click.`,
      href: lid ? `/learn/lessons/${lid}` : `/learn/quizzes?start=${aid}`,
    };
  } else if (cont) {
    const quiz = db.assessments.find(
      (a) => a.kind === "quiz" && !a.isRevision && a.topicIds.includes(cont.topic.id) && access.assessmentIds.has(a.id) && a.status === "published",
    );
    if (quiz && !db.attempts.some((x) => x.childId === child.id && x.assessmentId === quiz.id)) {
      suggestion = { kind: "quiz", title: quiz.title, reason: `Check what you know about ${cont.topic.title.toLowerCase()}.`, href: `/learn/quizzes?start=${quiz.id}` };
    } else {
      suggestion = { kind: "lesson", title: cont.lesson.title, reason: `Next up in ${cont.course.title}.`, href: `/learn/lessons/${cont.lesson.id}` };
    }
  }

  const inProgress = db.attempts.find((a) => a.childId === child.id && a.status === "in_progress");
  return {
    child,
    continueItem: cont,
    suggestion,
    courses,
    revisionCount: openRecs.length,
    inProgressAttempt: inProgress
      ? { id: inProgress.id, title: db.assessments.find((a) => a.id === inProgress.assessmentId)?.title ?? "Quiz" }
      : undefined,
  };
}

export interface CourseMap {
  course: Course;
  progress: CourseProgress;
  strands: {
    strand: Strand;
    topics: { topic: Topic; lessons: { lesson: Lesson; done: boolean; started: boolean }[]; quizIds: string[] }[];
  }[];
}

export async function getCourseMap(courseId: string): Promise<CourseMap> {
  await latency();
  const child = requireChild();
  const db = getDB();
  const now = nowMs();
  const course = db.courses.find((c) => c.id === courseId);
  if (!course || !canChildOpen(db, child.id, now, { kind: "course", id: courseId }))
    throw new ServiceError("This course isn't in your learning space.", "forbidden");
  const access = childAccess(db, child.id, now);
  const strands = db.strands
    .filter((s) => s.courseId === courseId)
    .sort((a, b) => a.order - b.order)
    .map((strand) => ({
      strand,
      topics: strand.topicIds
        .map((tid) => db.topics.find((t) => t.id === tid)!)
        .filter(Boolean)
        .map((topic) => ({
          topic,
          lessons: topic.lessonIds
            .map((lid) => db.lessons.find((l) => l.id === lid && l.status === "published"))
            .filter((l): l is Lesson => !!l)
            .map((lesson) => {
              const p = db.lessonProgress.find((x) => x.childId === child.id && x.lessonId === lesson.id);
              return { lesson, done: !!p?.completedAt, started: !!p };
            }),
          quizIds: db.assessments
            .filter((a) => a.kind === "quiz" && a.topicIds.includes(topic.id) && access.assessmentIds.has(a.id) && a.status === "published" && !a.isRevision)
            .map((a) => a.id),
        })),
    }));
  return { course, progress: courseProgress(child.id, course), strands };
}

export async function getLesson(lessonId: string) {
  await latency();
  const child = requireChild();
  const db = getDB();
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson || !canChildOpen(db, child.id, nowMs(), { kind: "lesson", id: lessonId }))
    throw new ServiceError("This lesson isn't in your learning space.", "forbidden");
  const course = db.courses.find((c) => c.id === lesson.courseId)!;
  const topic = db.topics.find((t) => t.id === lesson.topicId)!;
  const ordered = lessonsOfCourse(course.id);
  const idx = ordered.findIndex((l) => l.id === lesson.id);
  const progress = db.lessonProgress.find((p) => p.childId === child.id && p.lessonId === lesson.id);
  const access = childAccess(db, child.id, nowMs());
  const quiz = db.assessments.find(
    (a) => a.kind === "quiz" && !a.isRevision && a.topicIds.includes(topic.id) && access.assessmentIds.has(a.id) && a.status === "published",
  );
  const workbook = lesson.workbookId && access.workbookIds.has(lesson.workbookId) ? db.workbooks.find((w) => w.id === lesson.workbookId) : undefined;
  return {
    lesson,
    course,
    topic,
    done: !!progress?.completedAt,
    positionSec: progress?.positionSec ?? 0,
    video: signedVideoUrl(lesson, child.id),
    prev: idx > 0 ? ordered[idx - 1] : undefined,
    next: idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : undefined,
    quiz,
    workbook,
  };
}

function touchProgress(childId: string, lessonId: string, patch: { positionSec?: number; complete?: boolean }) {
  mutateDB((d) => {
    let p = d.lessonProgress.find((x) => x.childId === childId && x.lessonId === lessonId);
    if (!p) {
      p = { childId, lessonId, startedAt: nowISO(), positionSec: 0 };
      d.lessonProgress.push(p);
    } else {
      p.startedAt = p.completedAt ? p.startedAt : nowISO();
    }
    if (patch.positionSec !== undefined) p.positionSec = Math.max(0, Math.round(patch.positionSec));
    if (patch.complete && !p.completedAt) p.completedAt = nowISO();
  });
}

export async function startLesson(lessonId: string) {
  const child = requireChild();
  const db = getDB();
  if (!canChildOpen(db, child.id, nowMs(), { kind: "lesson", id: lessonId })) return;
  if (!db.lessonProgress.some((p) => p.childId === child.id && p.lessonId === lessonId)) touchProgress(child.id, lessonId, {});
}

export async function saveLessonPosition(lessonId: string, positionSec: number) {
  const child = requireChild();
  touchProgress(child.id, lessonId, { positionSec });
}

export async function markLessonDone(lessonId: string) {
  await latency(120, 250);
  const child = requireChild();
  if (!canChildOpen(getDB(), child.id, nowMs(), { kind: "lesson", id: lessonId }))
    throw new ServiceError("This lesson isn't in your learning space.", "forbidden");
  touchProgress(child.id, lessonId, { complete: true, positionSec: 0 });
}

/* ---------------- Workbooks (M6.3) ---------------- */
export async function getMyWorkbooks(): Promise<Workbook[]> {
  await latency();
  const child = requireChild();
  const db = getDB();
  const access = childAccess(db, child.id, nowMs());
  return db.workbooks.filter((w) => access.workbookIds.has(w.id));
}

/** Creates a demo signed, time-limited download link (expires in 5 minutes on the demo clock). */
export async function createWorkbookLink(workbookId: string) {
  await latency(120, 250);
  const child = requireChild();
  if (!canChildOpen(getDB(), child.id, nowMs(), { kind: "workbook", id: workbookId }))
    throw new ServiceError("This workbook isn't in your learning space.", "forbidden");
  const exp = nowMs() + WORKBOOK_LINK_TTL_MS;
  const payload = `${workbookId}|${child.id}|${exp}`;
  const token = `${b64(payload)}.${sign(payload)}`;
  return { url: `/learn/workbooks/download?token=${token}`, expiresAt: new Date(exp).toISOString() };
}

export type DownloadResolution =
  | { ok: true; workbook: Workbook; fileUrl: string; expiresAt: string }
  | { ok: false; reason: "invalid" | "expired" | "denied" };

export async function resolveWorkbookDownload(token: string): Promise<DownloadResolution> {
  await latency();
  const session = getFamilySession();
  const [body, sig] = token.split(".");
  let payload = "";
  try {
    payload = unb64(body ?? "");
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (!sig || sign(payload) !== sig) return { ok: false, reason: "invalid" };
  const [workbookId, childId, expStr] = payload.split("|");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < nowMs()) return { ok: false, reason: "expired" };
  if (session?.kind !== "child" || session.child.id !== childId) return { ok: false, reason: "denied" };
  const db = getDB();
  if (!canChildOpen(db, childId, nowMs(), { kind: "workbook", id: workbookId })) return { ok: false, reason: "denied" };
  const workbook = db.workbooks.find((w) => w.id === workbookId);
  if (!workbook) return { ok: false, reason: "invalid" };
  return { ok: true, workbook, fileUrl: workbook.fileUrl, expiresAt: new Date(exp).toISOString() };
}
