"use client";
/**
 * Content management (Phase 1, admin only). Draft → Published. No review step, no version history UI.
 * - The admin creates content as a draft and publishes it in one click, or edits live content directly.
 * - Editing a PUBLISHED question or quiz keeps an internal answer-key snapshot so that results
 *   children already have stay marked against the answers they saw. This is never shown as "versions".
 * - Every change writes an audit log entry.
 */
import { z } from "zod";
import type {
  Assessment,
  AssessmentSettings,
  AssessmentKind,
  ContentKind,
  Course,
  DemoDB,
  Question,
  QuestionType,
  QuestionVersion,
  YearGroup,
} from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO } from "@/lib/demo-db/clock";
import { uid } from "@/lib/utils";
import { latency, requireStaff, ServiceError } from "./_base";
import { writeAudit } from "./audit";
import { getAdmin } from "@/lib/auth/session-store";
import type { AdminDto } from "@/services/admin/auth/auth.types";

/* =====================================================================
   Validation
   ===================================================================== */
export const yearGroupValues = ["3", "4", "5", "11plus"] as const;

export const questionInputSchema = z
  .object({
    yearGroup: z.enum(yearGroupValues, { message: "Choose a year group" }),
    topicId: z.string().min(1, "Choose a topic"),
    type: z.enum(["single", "multiple", "numeric"], { message: "Choose a question type" }),
    difficulty: z.coerce.number().int().min(1).max(3),
    marks: z.coerce.number().int().min(1, "At least 1 mark").max(10, "No more than 10 marks"),
    prompt: z.string().trim().min(5, "Write the question (at least 5 characters)"),
    options: z.array(z.string()),
    correct: z.array(z.number()),
    numericAnswer: z.string().optional(),
    tolerance: z.string().optional(),
    unit: z.string().optional(),
    explanation: z.string().trim().min(5, "Add a child-friendly explanation"),
  })
  .superRefine((v, ctx) => {
    if (v.type === "numeric") {
      if (!v.numericAnswer || v.numericAnswer.trim() === "" || Number.isNaN(Number(v.numericAnswer)))
        ctx.addIssue({ code: "custom", path: ["numericAnswer"], message: "Enter the correct number" });
      if (v.tolerance && (Number.isNaN(Number(v.tolerance)) || Number(v.tolerance) < 0))
        ctx.addIssue({ code: "custom", path: ["tolerance"], message: "Tolerance must be 0 or more" });
      return;
    }
    const filled = v.options.map((o) => o.trim()).filter(Boolean);
    if (filled.length < 2) ctx.addIssue({ code: "custom", path: ["options"], message: "Add at least two answer options" });
    if (v.options.some((o) => o.trim() === "")) ctx.addIssue({ code: "custom", path: ["options"], message: "Remove empty options" });
    if (new Set(filled.map((o) => o.toLowerCase())).size !== filled.length)
      ctx.addIssue({ code: "custom", path: ["options"], message: "Options must be different" });
    if (v.type === "single" && v.correct.length !== 1)
      ctx.addIssue({ code: "custom", path: ["correct"], message: "Mark exactly one correct answer" });
    if (v.type === "multiple" && v.correct.length < 1)
      ctx.addIssue({ code: "custom", path: ["correct"], message: "Mark at least one correct answer" });
    if (v.correct.some((i) => i < 0 || i >= v.options.length))
      ctx.addIssue({ code: "custom", path: ["correct"], message: "Correct answer must be one of the options" });
  });

export type QuestionInput = z.input<typeof questionInputSchema>;

const toYear = (y: string): YearGroup | "11plus" => (y === "11plus" ? "11plus" : (Number(y) as YearGroup));

/* =====================================================================
   Helpers
   ===================================================================== */
/** Phase 1: one Admin role does everything. */
function me(): AdminDto {
  return requireStaff();
}

/** Phase 1 has a single admin, so every author is the signed-in admin or "Admin". */
function authorName(authorId: string) {
  const admin = getAdmin();
  return admin && admin.id === authorId ? admin.name : "Admin";
}

export const latestVersion = (q: Question): QuestionVersion => q.versions.find((v) => v.version === q.currentVersion) ?? q.versions[q.versions.length - 1];

const KIND_LABEL: Record<ContentKind, string> = { question: "Question", lesson: "Lesson", assessment: "Quiz", course: "Course" };

/* =====================================================================
   Questions
   ===================================================================== */
export interface QuestionRow {
  id: string;
  yearGroup: Question["yearGroup"];
  topicId: string;
  topicTitle: string;
  type: QuestionType;
  difficulty: 1 | 2 | 3;
  marks: number;
  status: Question["status"];
  prompt: string;
  authorId: string;
  authorName: string;
  lastEditorId: string;
  currentVersion: number;
  publishedVersion?: number;
  updatedAt: string;
}

export async function listQuestions(): Promise<QuestionRow[]> {
  await latency();
  me();
  const db = getDB();
  return db.questions.map((q) => {
    const v = latestVersion(q);
    return {
      id: q.id,
      yearGroup: q.yearGroup,
      topicId: q.topicId,
      topicTitle: db.topics.find((t) => t.id === q.topicId)?.title ?? q.topicId,
      type: q.type,
      difficulty: q.difficulty,
      marks: q.marks,
      status: q.status,
      prompt: v.prompt,
      authorId: q.authorId,
      authorName: authorName(q.authorId),
      lastEditorId: v.editedBy,
      currentVersion: q.currentVersion,
      publishedVersion: q.publishedVersion,
      updatedAt: v.editedAt,
    };
  });
}

export async function getQuestion(id: string) {
  await latency();
  me();
  const db = getDB();
  const q = db.questions.find((x) => x.id === id);
  if (!q) throw new ServiceError("Question not found.", "not_found");
  return { question: q, latest: latestVersion(q) };
}

function nextQuestionId(db: DemoDB): string {
  const max = db.questions.reduce((m, q) => Math.max(m, Number(q.id.replace(/\D/g, "")) || 0), 0);
  return `Q-${(max + 1).toString().padStart(4, "0")}`;
}

function versionFromInput(input: z.output<typeof questionInputSchema>, version: number, by: string): QuestionVersion {
  const numeric = input.type === "numeric";
  return {
    version,
    prompt: input.prompt.trim(),
    options: numeric ? [] : input.options.map((o) => o.trim()),
    correct: numeric ? [] : [...input.correct].sort((a, b) => a - b),
    numericAnswer: numeric ? Number(input.numericAnswer) : undefined,
    tolerance: numeric ? Number(input.tolerance || 0) : undefined,
    unit: numeric && input.unit?.trim() ? input.unit.trim() : undefined,
    explanation: input.explanation.trim(),
    editedBy: by,
    editedAt: nowISO(),
  };
}

export function parseQuestionInput(input: QuestionInput) {
  const r = questionInputSchema.safeParse(input);
  if (!r.success) {
    const first = r.error.issues[0];
    throw new ServiceError(first?.message ?? "Please fix the highlighted fields.", "invalid");
  }
  return r.data;
}

/** Create one draft question (also used by bulk import). */
export async function createQuestion(input: QuestionInput): Promise<string> {
  await latency();
  const u = me();
  const data = parseQuestionInput(input);
  let id = "";
  mutateDB((db) => {
    id = insertQuestion(db, data, u.id);
    writeAudit(db, "content.create", `Question ${id}`);
  });
  return id;
}

function insertQuestion(db: DemoDB, data: z.output<typeof questionInputSchema>, by: string): string {
  const id = nextQuestionId(db);
  db.questions.push({
    id,
    yearGroup: toYear(data.yearGroup),
    topicId: data.topicId,
    type: data.type,
    difficulty: data.difficulty as 1 | 2 | 3,
    marks: data.marks,
    status: "draft",
    authorId: by,
    currentVersion: 1,
    versions: [versionFromInput(data, 1, by)],
    createdAt: nowISO(),
  });
  return id;
}

/** Bulk create (bulk import). All-or-nothing: validates every row first. */
export async function createQuestionsBulk(inputs: QuestionInput[]): Promise<string[]> {
  await latency(300, 600);
  const u = me();
  const parsed = inputs.map((i, idx) => {
    const r = questionInputSchema.safeParse(i);
    if (!r.success) throw new ServiceError(`Row ${idx + 2}: ${r.error.issues[0]?.message}`, "invalid");
    return r.data;
  });
  const ids: string[] = [];
  mutateDB((db) => {
    parsed.forEach((p) => ids.push(insertQuestion(db, p, u.id)));
    writeAudit(db, "content.bulk_import", `${ids.length} questions`, `${ids[0]} … ${ids[ids.length - 1]}`);
  });
  return ids;
}

/**
 * Save edits. A draft is edited in place. A live question goes live again immediately with the new
 * content; an internal answer-key snapshot keeps children's earlier results marked correctly.
 */
export async function updateQuestion(id: string, input: QuestionInput): Promise<void> {
  await latency();
  const u = me();
  const data = parseQuestionInput(input);
  if (!getDB().questions.some((x) => x.id === id)) throw new ServiceError("Question not found.", "not_found");
  mutateDB((db) => {
    const q = db.questions.find((x) => x.id === id)!;
    q.yearGroup = toYear(data.yearGroup);
    q.topicId = data.topicId;
    q.type = data.type;
    q.difficulty = data.difficulty as 1 | 2 | 3;
    q.marks = data.marks;
    if (q.status === "published") {
      const v = q.currentVersion + 1;
      q.versions.push(versionFromInput(data, v, u.id));
      q.currentVersion = v;
      publishItem(db, "question", id);
    } else {
      const idx = q.versions.findIndex((x) => x.version === q.currentVersion);
      q.versions[idx] = versionFromInput(data, q.currentVersion, u.id);
    }
    writeAudit(db, "content.edit", `Question ${id}`);
  });
}

export async function deleteDraftQuestion(id: string) {
  await latency();
  me();
  const q = getDB().questions.find((x) => x.id === id);
  if (!q) throw new ServiceError("Question not found.", "not_found");
  if (q.publishedVersion) throw new ServiceError("Published questions cannot be deleted; they keep old results traceable.", "conflict");
  mutateDB((db) => {
    db.questions = db.questions.filter((x) => x.id !== id);
    writeAudit(db, "content.delete", `Question ${id}`, "Draft deleted");
  });
}

/* =====================================================================
   Publishing (no review step in Phase 1)
   ===================================================================== */
/** Make a draft live straight away. */
export async function publishContent(kind: ContentKind, itemId: string) {
  await latency();
  me();
  mutateDB((db) => {
    publishItem(db, kind, itemId);
    writeAudit(db, "content.publish", `${KIND_LABEL[kind]} ${itemId}`);
  });
}

/** Publish several drafts at once (question bank bulk action). */
export async function publishMany(items: { kind: ContentKind; itemId: string }[]) {
  await latency();
  me();
  let published = 0;
  mutateDB((db) => {
    for (const it of items) {
      publishItem(db, it.kind, it.itemId);
      published++;
    }
    if (published) writeAudit(db, "content.publish", `${published} items`, "Bulk publish");
  });
  return { published };
}

function publishItem(db: DemoDB, kind: ContentKind, itemId: string) {
  if (kind === "question") {
    const q = db.questions.find((x) => x.id === itemId);
    if (!q) throw new ServiceError("Question not found.", "not_found");
    q.publishedVersion = q.currentVersion;
    q.status = "published";
    // Live quizzes now serve the latest answer key; old attempts keep the one they were marked with.
    for (const a of db.assessments) {
      const av = a.versions.find((v) => v.version === a.currentVersion);
      av?.questionRefs.forEach((ref) => {
        if (ref.questionId === itemId) ref.version = q.currentVersion;
      });
    }
  } else if (kind === "assessment") {
    const a = db.assessments.find((x) => x.id === itemId);
    if (!a) throw new ServiceError("Quiz not found.", "not_found");
    a.publishedVersion = a.currentVersion;
    a.status = "published";
  } else if (kind === "lesson") {
    const l = db.lessons.find((x) => x.id === itemId);
    if (!l) throw new ServiceError("Lesson not found.", "not_found");
    l.status = "published";
  } else {
    const c = db.courses.find((x) => x.id === itemId);
    if (!c) throw new ServiceError("Course not found.", "not_found");
    c.status = "published";
  }
}

/* =====================================================================
   Courses, strands, topics, lessons
   ===================================================================== */
export async function getCourseTree() {
  await latency();
  me();
  const db = getDB();
  return db.courses.map((c) => ({
    course: c,
    strands: db.strands
      .filter((s) => s.courseId === c.id)
      .sort((a, b) => a.order - b.order)
      .map((s) => ({
        strand: s,
        topics: db.topics
          .filter((t) => t.strandId === s.id)
          .sort((a, b) => a.order - b.order)
          .map((t) => ({
            topic: t,
            lessons: db.lessons.filter((l) => l.topicId === t.id).sort((a, b) => a.order - b.order),
          })),
      })),
  }));
}

export async function createCourse(input: { title: string; yearGroup: string; description: string }) {
  await latency();
  const u = me();
  if (input.title.trim().length < 3) throw new ServiceError("Give the course a title.", "invalid");
  const id = uid("c");
  mutateDB((db) => {
    const course: Course = {
      id,
      slug: input.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: input.title.trim(),
      yearGroup: toYear(input.yearGroup),
      subject: "Maths",
      description: input.description.trim(),
      colour: "sky",
      strandIds: [],
      status: "draft",
      authorId: u.id,
    };
    db.courses.push(course);
    writeAudit(db, "content.create", `Course ${course.title}`);
  });
  return id;
}

export async function createStrand(courseId: string, title: string) {
  await latency();
  me();
  if (title.trim().length < 2) throw new ServiceError("Give the strand a title.", "invalid");
  const id = uid("s");
  mutateDB((db) => {
    const c = db.courses.find((x) => x.id === courseId);
    if (!c) throw new ServiceError("Course not found.", "not_found");
    const order = db.strands.filter((s) => s.courseId === courseId).length;
    db.strands.push({ id, courseId, title: title.trim(), order, topicIds: [] });
    c.strandIds.push(id);
    writeAudit(db, "content.create", `Strand ${title.trim()}`, c.title);
  });
  return id;
}

export async function createTopic(strandId: string, title: string) {
  await latency();
  me();
  if (title.trim().length < 2) throw new ServiceError("Give the topic a title.", "invalid");
  const id = uid("t");
  mutateDB((db) => {
    const s = db.strands.find((x) => x.id === strandId);
    if (!s) throw new ServiceError("Strand not found.", "not_found");
    const order = db.topics.filter((t) => t.strandId === strandId).length;
    db.topics.push({ id, strandId, courseId: s.courseId, title: title.trim(), slug: title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"), order, lessonIds: [] });
    s.topicIds.push(id);
    writeAudit(db, "content.create", `Topic ${title.trim()}`);
  });
  return id;
}

export async function createLesson(topicId: string, title: string) {
  await latency();
  const u = me();
  if (title.trim().length < 3) throw new ServiceError("Give the lesson a title.", "invalid");
  const id = uid("l");
  mutateDB((db) => {
    const t = db.topics.find((x) => x.id === topicId);
    if (!t) throw new ServiceError("Topic not found.", "not_found");
    const order = db.lessons.filter((l) => l.topicId === topicId).length;
    db.lessons.push({
      id,
      topicId,
      courseId: t.courseId,
      title: title.trim(),
      summary: "",
      durationMin: 5,
      order,
      videoUrl: "",
      captionsUrl: "",
      transcript: "",
      status: "draft",
      version: 1,
      authorId: u.id,
    });
    t.lessonIds.push(id);
    writeAudit(db, "content.create", `Lesson ${title.trim()}`);
  });
  return id;
}

/** Reorder siblings. `orderedIds` is the full new order. */
export async function reorder(kind: "strand" | "topic" | "lesson", parentId: string, orderedIds: string[]) {
  await latency(80, 160);
  me();
  mutateDB((db) => {
    const list = kind === "strand" ? db.strands : kind === "topic" ? db.topics : db.lessons;
    orderedIds.forEach((id, i) => {
      const it = (list as { id: string; order: number }[]).find((x) => x.id === id);
      if (it) it.order = i;
    });
    if (kind === "strand") {
      const c = db.courses.find((x) => x.id === parentId);
      if (c) c.strandIds = [...orderedIds];
    } else if (kind === "topic") {
      const s = db.strands.find((x) => x.id === parentId);
      if (s) s.topicIds = [...orderedIds];
    } else {
      const t = db.topics.find((x) => x.id === parentId);
      if (t) t.lessonIds = [...orderedIds];
    }
    writeAudit(db, "content.reorder", `${kind} order`, parentId);
  });
}

export async function getLesson(id: string) {
  await latency();
  me();
  const db = getDB();
  const lesson = db.lessons.find((x) => x.id === id);
  if (!lesson) throw new ServiceError("Lesson not found.", "not_found");
  const topic = db.topics.find((t) => t.id === lesson.topicId);
  const course = db.courses.find((c) => c.id === lesson.courseId);
  return { lesson, topic, course, workbooks: db.workbooks };
}

export const lessonInputSchema = z.object({
  title: z.string().trim().min(3, "Title is required"),
  summary: z.string().trim().min(10, "Add a short summary (10+ characters)"),
  durationMin: z.coerce.number().int().min(1, "At least 1 minute").max(60, "Keep lessons under 60 minutes"),
  transcript: z.string().trim().min(10, "Add a transcript (needed for accessibility)"),
  videoUrl: z.string().min(1, "Upload a video"),
  captionsUrl: z.string().min(1, "Upload a captions (.vtt) file"),
  workbookId: z.string().optional(),
  objective: z.string().trim().max(200, "Keep the objective short").optional(),
  content: z.string().max(40_000, "Lesson content is too long").optional(),
});
export type LessonInput = z.input<typeof lessonInputSchema>;

/** Lessons are edited in place. Changes to a live lesson are live as soon as they are saved. */
export async function updateLesson(id: string, input: LessonInput) {
  await latency();
  me();
  const r = lessonInputSchema.safeParse(input);
  if (!r.success) throw new ServiceError(r.error.issues[0]?.message ?? "Please fix the form.", "invalid");
  const data = r.data;
  mutateDB((db) => {
    const l = db.lessons.find((x) => x.id === id);
    if (!l) throw new ServiceError("Lesson not found.", "not_found");
    Object.assign(l, { ...data, workbookId: data.workbookId || undefined });
    if (l.status === "published") l.version += 1;
    writeAudit(db, "content.edit", `Lesson ${id}`);
  });
}

/* ---- Upload validation (demo: nothing is uploaded anywhere) ---- */
export const UPLOAD_RULES = {
  video: { exts: [".mp4"], mimes: ["video/mp4"], maxBytes: 500 * 1024 * 1024, label: "MP4 video, up to 500 MB" },
  captions: { exts: [".vtt"], mimes: ["text/vtt", ""], maxBytes: 1 * 1024 * 1024, label: "WebVTT captions (.vtt), up to 1 MB" },
  pdf: { exts: [".pdf"], mimes: ["application/pdf"], maxBytes: 20 * 1024 * 1024, label: "PDF, up to 20 MB" },
} as const;

export function validateUpload(kind: keyof typeof UPLOAD_RULES, file: { name: string; size: number; type: string }): string | null {
  const rule = UPLOAD_RULES[kind];
  const name = file.name.toLowerCase();
  if (!rule.exts.some((e) => name.endsWith(e))) return `“${file.name}” is not allowed. Expected: ${rule.label}.`;
  if (file.size > rule.maxBytes) return `“${file.name}” is ${(file.size / 1024 / 1024).toFixed(1)} MB. Maximum is ${Math.round(rule.maxBytes / 1024 / 1024)} MB.`;
  if (file.size === 0) return `“${file.name}” is empty.`;
  return null;
}

/* =====================================================================
   Assessments (builder)
   ===================================================================== */
export const assessmentInputSchema = z.object({
  title: z.string().trim().min(3, "Title is required"),
  description: z.string().trim().min(5, "Add a short description"),
  kind: z.enum(["quiz", "diagnostic", "mock"]),
  yearGroup: z.enum(yearGroupValues),
  topicIds: z.array(z.string()),
  questionIds: z.array(z.string()).min(1, "Pick at least one question"),
  settings: z.object({
    timeLimitMin: z.number().int().min(1).max(180).optional(),
    attemptLimit: z.number().int().min(1, "At least 1 attempt").max(99),
    passMarkPct: z.number().int().min(0).max(100),
    reveal: z.enum(["never", "after_submit", "after_final_attempt"]),
    randomise: z.boolean(),
    partialCredit: z.boolean(),
  }),
});
export type AssessmentInput = z.input<typeof assessmentInputSchema>;

export async function listAssessments() {
  await latency();
  me();
  const db = getDB();
  return db.assessments.map((a) => {
    const v = a.versions.find((x) => x.version === a.currentVersion) ?? a.versions[a.versions.length - 1];
    return {
      assessment: a,
      questionCount: v.questionRefs.length,
      settings: v.settings,
      attempts: db.attempts.filter((t) => t.assessmentId === a.id).length,
      authorName: authorName(a.authorId),
    };
  });
}

export async function getAssessment(id: string) {
  await latency();
  me();
  const db = getDB();
  const a = db.assessments.find((x) => x.id === id);
  if (!a) throw new ServiceError("Assessment not found.", "not_found");
  return { assessment: a, current: a.versions.find((v) => v.version === a.currentVersion) ?? a.versions[a.versions.length - 1] };
}

export async function saveAssessment(id: string | null, input: AssessmentInput): Promise<string> {
  await latency();
  const u = me();
  const r = assessmentInputSchema.safeParse(input);
  if (!r.success) throw new ServiceError(r.error.issues[0]?.message ?? "Please fix the form.", "invalid");
  const data = r.data;
  let outId = id ?? "";
  mutateDB((db) => {
    const refs = data.questionIds.map((qid) => {
      const q = db.questions.find((x) => x.id === qid);
      if (!q) throw new ServiceError(`Question ${qid} not found.`, "invalid");
      return { questionId: qid, version: q.publishedVersion ?? q.currentVersion };
    });
    const topicIds = data.topicIds.length
      ? data.topicIds
      : Array.from(new Set(data.questionIds.map((qid) => db.questions.find((x) => x.id === qid)!.topicId)));
    const settings: AssessmentSettings = { ...data.settings };
    if (!id) {
      outId = uid("a");
      const a: Assessment = {
        id: outId,
        kind: data.kind as AssessmentKind,
        title: data.title,
        description: data.description,
        yearGroup: toYear(data.yearGroup),
        topicIds,
        status: "draft",
        authorId: u.id,
        currentVersion: 1,
        versions: [{ version: 1, questionRefs: refs, settings, editedBy: u.id, editedAt: nowISO() }],
      };
      db.assessments.push(a);
      writeAudit(db, "content.create", `Assessment ${data.title}`);
      return;
    }
    const a = db.assessments.find((x) => x.id === id);
    if (!a) throw new ServiceError("Assessment not found.", "not_found");
    a.title = data.title;
    a.description = data.description;
    a.kind = data.kind as AssessmentKind;
    a.yearGroup = toYear(data.yearGroup);
    a.topicIds = topicIds;
    if (a.status === "published") {
      // Live quiz: new settings go live now; attempts already taken stay linked to the old snapshot.
      const v = a.currentVersion + 1;
      a.versions.push({ version: v, questionRefs: refs, settings, editedBy: u.id, editedAt: nowISO() });
      a.currentVersion = v;
      a.publishedVersion = v;
    } else {
      const idx = a.versions.findIndex((x) => x.version === a.currentVersion);
      a.versions[idx] = { version: a.currentVersion, questionRefs: refs, settings, editedBy: u.id, editedAt: nowISO() };
    }
    writeAudit(db, "content.edit", `Assessment ${id}`);
  });
  return outId;
}

/* ---- Reference data for forms ---- */
export function topicOptions(db: DemoDB = getDB()) {
  return db.topics.map((t) => {
    const c = db.courses.find((x) => x.id === t.courseId);
    return { id: t.id, title: t.title, courseTitle: c?.title ?? "", yearGroup: c?.yearGroup ?? 3 };
  });
}
