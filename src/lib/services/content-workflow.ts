"use client";
/**
 * Content authoring & approval (M10). Draft → In Review → Published (or Rejected).
 * - Editing a PUBLISHED question/assessment creates a new version; children keep the
 *   published version until a second person approves the new one (M10.3, M10.4, 3.8).
 * - An author can never approve or publish their own work.
 * - Every action writes a VersionEntry and an audit log entry.
 */
import { z } from "zod";
import type {
  Assessment,
  AssessmentSettings,
  AssessmentKind,
  ContentKind,
  ContentReview,
  Course,
  DemoDB,
  Lesson,
  Question,
  QuestionType,
  QuestionVersion,
  StaffUser,
  YearGroup,
} from "@/types";
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowISO } from "@/lib/demo-db/clock";
import { uid } from "@/lib/utils";
import { can } from "@/lib/permissions";
import { latency, requireStaff, ServiceError } from "./_base";
import { writeAudit } from "./audit";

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
    changeNote: z.string().optional(),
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
const STUDIO_READ = ["teacher", "approver"] as const;

function me(): StaffUser {
  return requireStaff([...STUDIO_READ]);
}
function requireAuthor(): StaffUser {
  const u = requireStaff(["teacher"]);
  if (!can(u.roles, "studio.author")) throw new ServiceError("Only content editors can do this.", "forbidden");
  return u;
}
function requireReviewer(): StaffUser {
  const u = requireStaff(["approver"]);
  if (!can(u.roles, "studio.review")) throw new ServiceError("Only Academic Approvers can review content.", "forbidden");
  return u;
}

export const latestVersion = (q: Question): QuestionVersion => q.versions.find((v) => v.version === q.currentVersion) ?? q.versions[q.versions.length - 1];
export const publishedQuestionVersion = (q: Question): QuestionVersion | undefined =>
  q.publishedVersion ? q.versions.find((v) => v.version === q.publishedVersion) : undefined;

function pushVE(
  db: DemoDB,
  action: "created" | "edited" | "submitted" | "approved" | "rejected" | "published",
  e: { kind: ContentKind; itemId: string; version: number; by: string; summary: string },
) {
  db.versionLog.unshift({ id: uid("ve"), at: nowISO(), action, ...e });
}

const KIND_LABEL: Record<ContentKind, string> = { question: "Question", lesson: "Lesson", assessment: "Assessment", course: "Course" };

/** Who last edited the current (pending) version of an item — that person is its author for review. */
export function currentEditorOf(db: DemoDB, kind: ContentKind, itemId: string): string | undefined {
  if (kind === "question") {
    const q = db.questions.find((x) => x.id === itemId);
    return q ? latestVersion(q).editedBy : undefined;
  }
  if (kind === "assessment") {
    const a = db.assessments.find((x) => x.id === itemId);
    return a ? (a.versions.find((v) => v.version === a.currentVersion) ?? a.versions[a.versions.length - 1]).editedBy : undefined;
  }
  if (kind === "lesson") {
    const l = db.lessons.find((x) => x.id === itemId);
    return l ? (l.pendingDraft?.editedBy ?? l.authorId) : undefined;
  }
  const c = db.courses.find((x) => x.id === itemId);
  return c ? (c.authorId ?? "staff-shola") : undefined;
}

export function itemTitle(db: DemoDB, kind: ContentKind, itemId: string): string {
  if (kind === "question") {
    const q = db.questions.find((x) => x.id === itemId);
    return q ? `${q.id} · ${latestVersion(q).prompt}` : itemId;
  }
  if (kind === "assessment") return db.assessments.find((x) => x.id === itemId)?.title ?? itemId;
  if (kind === "lesson") {
    const l = db.lessons.find((x) => x.id === itemId);
    return l ? (l.pendingDraft?.title ?? l.title) : itemId;
  }
  return db.courses.find((x) => x.id === itemId)?.title ?? itemId;
}

function setItemStatus(db: DemoDB, kind: ContentKind, itemId: string, status: Question["status"]) {
  const coll = kind === "question" ? db.questions : kind === "assessment" ? db.assessments : kind === "lesson" ? db.lessons : db.courses;
  const item = (coll as { id: string; status: Question["status"] }[]).find((x) => x.id === itemId);
  if (!item) throw new ServiceError("Item not found.", "not_found");
  item.status = status;
}

function pendingVersionOf(db: DemoDB, kind: ContentKind, itemId: string): number {
  if (kind === "question") return db.questions.find((x) => x.id === itemId)?.currentVersion ?? 1;
  if (kind === "assessment") return db.assessments.find((x) => x.id === itemId)?.currentVersion ?? 1;
  if (kind === "lesson") {
    const l = db.lessons.find((x) => x.id === itemId);
    return l ? (l.pendingDraft ? l.version + 1 : l.version) : 1;
  }
  return 1;
}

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
      authorName: db.staff.find((s) => s.id === q.authorId)?.name ?? "Unknown",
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
  const review = [...db.reviews].reverse().find((r) => r.kind === "question" && r.itemId === id);
  return { question: q, latest: latestVersion(q), published: publishedQuestionVersion(q), review };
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
    changeNote: input.changeNote?.trim() || undefined,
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
  const u = requireAuthor();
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
  pushVE(db, "created", { kind: "question", itemId: id, version: 1, by, summary: "Draft created" });
  return id;
}

/** Bulk create (bulk import). All-or-nothing: validates every row first. */
export async function createQuestionsBulk(inputs: QuestionInput[]): Promise<string[]> {
  await latency(300, 600);
  const u = requireAuthor();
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
 * Save edits. Published current version → new version (draft) is created; the published
 * version stays live for children until approval. Draft/rejected → edit in place.
 */
export async function updateQuestion(id: string, input: QuestionInput): Promise<{ version: number; newVersion: boolean }> {
  await latency();
  const u = requireAuthor();
  const data = parseQuestionInput(input);
  const q0 = getDB().questions.find((x) => x.id === id);
  if (!q0) throw new ServiceError("Question not found.", "not_found");
  if (q0.status === "in_review") throw new ServiceError("This question is in review. Withdraw it from review before editing.", "conflict");
  let result = { version: q0.currentVersion, newVersion: false };
  mutateDB((db) => {
    const q = db.questions.find((x) => x.id === id)!;
    const editingPublished = q.publishedVersion !== undefined && q.currentVersion === q.publishedVersion;
    q.yearGroup = toYear(data.yearGroup);
    q.topicId = data.topicId;
    q.type = data.type;
    q.difficulty = data.difficulty as 1 | 2 | 3;
    q.marks = data.marks;
    if (editingPublished) {
      const v = q.currentVersion + 1;
      q.versions.push(versionFromInput(data, v, u.id));
      q.currentVersion = v;
      q.status = "draft";
      result = { version: v, newVersion: true };
      pushVE(db, "edited", { kind: "question", itemId: id, version: v, by: u.id, summary: data.changeNote?.trim() || `New version v${v} created from published v${q.publishedVersion}` });
    } else {
      const idx = q.versions.findIndex((x) => x.version === q.currentVersion);
      q.versions[idx] = versionFromInput(data, q.currentVersion, u.id);
      if (q.status === "rejected") q.status = "draft";
      result = { version: q.currentVersion, newVersion: false };
      pushVE(db, "edited", { kind: "question", itemId: id, version: q.currentVersion, by: u.id, summary: data.changeNote?.trim() || "Draft edited" });
    }
    writeAudit(db, "content.edit", `Question ${id}`, `v${result.version}`);
  });
  return result;
}

export async function deleteDraftQuestion(id: string) {
  await latency();
  const u = requireAuthor();
  const q = getDB().questions.find((x) => x.id === id);
  if (!q) throw new ServiceError("Question not found.", "not_found");
  if (q.publishedVersion) throw new ServiceError("Published questions cannot be deleted; they keep old results traceable.", "conflict");
  if (q.authorId !== u.id && !u.roles.includes("super_admin")) throw new ServiceError("You can only delete your own drafts.", "forbidden");
  mutateDB((db) => {
    db.questions = db.questions.filter((x) => x.id !== id);
    db.reviews = db.reviews.filter((r) => !(r.kind === "question" && r.itemId === id));
    writeAudit(db, "content.delete", `Question ${id}`, "Draft deleted");
  });
}

/* =====================================================================
   Review workflow (generic across kinds)
   ===================================================================== */
export async function submitForReview(kind: ContentKind, itemId: string, note?: string) {
  await latency();
  const u = requireAuthor();
  mutateDB((db) => {
    submitInternal(db, kind, itemId, u, note);
    writeAudit(db, "content.submit", `${KIND_LABEL[kind]} ${itemId}`);
  });
}

function submitInternal(db: DemoDB, kind: ContentKind, itemId: string, u: StaffUser, note?: string) {
  const coll = (kind === "question" ? db.questions : kind === "assessment" ? db.assessments : kind === "lesson" ? db.lessons : db.courses) as {
    id: string;
    status: Question["status"];
  }[];
  const item = coll.find((x) => x.id === itemId);
  if (!item) throw new ServiceError("Item not found.", "not_found");
  if (item.status === "in_review") throw new ServiceError("Already in review.", "conflict");
  if (kind === "lesson") {
    const l = item as unknown as Lesson;
    if (l.status === "published" && !l.pendingDraft) throw new ServiceError("No changes to submit.", "conflict");
  } else if (item.status === "published") {
    throw new ServiceError("No changes to submit. Edit the item to create a new version first.", "conflict");
  }
  const version = pendingVersionOf(db, kind, itemId);
  if (kind === "lesson") {
    const l = item as unknown as Lesson;
    if (l.pendingDraft) l.pendingDraft.inReview = true;
    else l.status = "in_review";
  } else {
    item.status = "in_review";
  }
  const review: ContentReview = {
    id: uid("rev"),
    kind,
    itemId,
    version,
    authorId: currentEditorOf(db, kind, itemId) ?? u.id,
    status: "in_review",
    submittedAt: nowISO(),
    comments: note?.trim() ? [{ by: u.id, at: nowISO(), text: note.trim() }] : [],
  };
  db.reviews.push(review);
  pushVE(db, "submitted", { kind, itemId, version, by: u.id, summary: "Submitted for review" });
}

export async function submitManyForReview(items: { kind: ContentKind; itemId: string }[]) {
  await latency();
  const u = requireAuthor();
  const skipped: string[] = [];
  let ok = 0;
  mutateDB((db) => {
    for (const it of items) {
      try {
        submitInternal(db, it.kind, it.itemId, u);
        ok++;
      } catch (e) {
        skipped.push(`${it.itemId}: ${(e as Error).message}`);
      }
    }
    if (ok) writeAudit(db, "content.submit", `${ok} items`, "Bulk submit for review");
  });
  return { submitted: ok, skipped };
}

export async function withdrawFromReview(reviewId: string) {
  await latency();
  const u = requireAuthor();
  mutateDB((db) => {
    const r = db.reviews.find((x) => x.id === reviewId);
    if (!r || r.status !== "in_review") throw new ServiceError("Nothing to withdraw.", "conflict");
    if (r.authorId !== u.id && !u.roles.includes("super_admin")) throw new ServiceError("Only the author can withdraw.", "forbidden");
    db.reviews = db.reviews.filter((x) => x.id !== reviewId);
    if (r.kind === "lesson") {
      const l = db.lessons.find((x) => x.id === r.itemId)!;
      if (l.pendingDraft) l.pendingDraft.inReview = false;
      else l.status = "draft";
    } else setItemStatus(db, r.kind, r.itemId, "draft");
    writeAudit(db, "content.withdraw", `${KIND_LABEL[r.kind]} ${r.itemId}`);
  });
}

/** Can the current user decide this review? Returns a reason if not. */
export function reviewBlockReason(review: ContentReview, user: StaffUser | undefined): string | null {
  if (!user) return "Sign in as an Academic Approver.";
  if (!can(user.roles, "studio.review")) return "Only Academic Approvers can approve or publish.";
  if (review.authorId === user.id) return "You wrote this version. A second person must approve it (no content goes live without a second check).";
  return null;
}

function decideGuard(db: DemoDB, reviewId: string) {
  const u = requireReviewer();
  const r = db.reviews.find((x) => x.id === reviewId);
  if (!r) throw new ServiceError("Review not found.", "not_found");
  const reason = reviewBlockReason(r, u);
  if (reason) throw new ServiceError(reason, "forbidden");
  return { u, r };
}

export async function approveReview(reviewId: string, comment?: string) {
  await latency();
  const { u } = decideGuard(getDB(), reviewId);
  mutateDB((db) => {
    const r = db.reviews.find((x) => x.id === reviewId)!;
    if (r.status !== "in_review") throw new ServiceError("This review has already been decided.", "conflict");
    r.status = "approved";
    r.reviewerId = u.id;
    r.decidedAt = nowISO();
    if (comment?.trim()) r.comments.push({ by: u.id, at: nowISO(), text: comment.trim() });
    pushVE(db, "approved", { kind: r.kind, itemId: r.itemId, version: r.version, by: u.id, summary: comment?.trim() || "Approved" });
    writeAudit(db, "content.approve", `${KIND_LABEL[r.kind]} ${r.itemId}`, `v${r.version}`);
  });
}

export async function publishReview(reviewId: string, comment?: string) {
  await latency();
  const { u } = decideGuard(getDB(), reviewId);
  mutateDB((db) => {
    const r = db.reviews.find((x) => x.id === reviewId)!;
    if (r.status !== "in_review" && r.status !== "approved") throw new ServiceError("This review has already been decided.", "conflict");
    if (r.status === "in_review") pushVE(db, "approved", { kind: r.kind, itemId: r.itemId, version: r.version, by: u.id, summary: "Approved" });
    r.status = "published";
    r.reviewerId = u.id;
    r.decidedAt = nowISO();
    if (comment?.trim()) r.comments.push({ by: u.id, at: nowISO(), text: comment.trim() });
    publishItem(db, r.kind, r.itemId, r.version);
    pushVE(db, "published", { kind: r.kind, itemId: r.itemId, version: r.version, by: u.id, summary: `Published v${r.version}` });
    writeAudit(db, "content.publish", `${KIND_LABEL[r.kind]} ${r.itemId}`, `v${r.version}`);
  });
}

function publishItem(db: DemoDB, kind: ContentKind, itemId: string, version: number) {
  if (kind === "question") {
    const q = db.questions.find((x) => x.id === itemId)!;
    q.publishedVersion = version;
    q.status = "published";
    // Live quizzes now serve the newly published answer key; old attempts keep their stored version (M7.5).
    for (const a of db.assessments) {
      const av = a.versions.find((v) => v.version === a.currentVersion);
      av?.questionRefs.forEach((ref) => {
        if (ref.questionId === itemId) ref.version = version;
      });
    }
  } else if (kind === "assessment") {
    const a = db.assessments.find((x) => x.id === itemId)!;
    a.publishedVersion = version;
    a.status = "published";
  } else if (kind === "lesson") {
    const l = db.lessons.find((x) => x.id === itemId)!;
    if (l.pendingDraft) {
      const { title, summary, durationMin, transcript, videoUrl, captionsUrl, workbookId } = l.pendingDraft;
      Object.assign(l, { title, summary, durationMin, transcript, videoUrl, captionsUrl, workbookId });
      l.version += 1;
      l.pendingDraft = undefined;
    }
    l.status = "published";
  } else {
    const c = db.courses.find((x) => x.id === itemId)!;
    c.status = "published";
  }
}

export async function rejectReview(reviewId: string, comment: string) {
  await latency();
  if (!comment.trim()) throw new ServiceError("Add a comment so the author knows what to change.", "invalid");
  const { u } = decideGuard(getDB(), reviewId);
  mutateDB((db) => {
    const r = db.reviews.find((x) => x.id === reviewId)!;
    if (r.status !== "in_review" && r.status !== "approved") throw new ServiceError("This review has already been decided.", "conflict");
    r.status = "rejected";
    r.reviewerId = u.id;
    r.decidedAt = nowISO();
    r.comments.push({ by: u.id, at: nowISO(), text: comment.trim() });
    if (r.kind === "lesson") {
      const l = db.lessons.find((x) => x.id === r.itemId)!;
      if (l.pendingDraft) {
        l.pendingDraft.inReview = false;
        l.pendingDraft.rejected = true;
      } else l.status = "rejected";
    } else setItemStatus(db, r.kind, r.itemId, "rejected");
    pushVE(db, "rejected", { kind: r.kind, itemId: r.itemId, version: r.version, by: u.id, summary: `Rejected: ${comment.trim()}` });
    writeAudit(db, "content.reject", `${KIND_LABEL[r.kind]} ${r.itemId}`, comment.trim());
  });
}

export interface ReviewItem {
  review: ContentReview;
  title: string;
  authorName: string;
  reviewerName?: string;
}

export async function listReviews(filter: { status?: ContentReview["status"] | "open"; mine?: boolean } = {}): Promise<ReviewItem[]> {
  await latency();
  const u = me();
  const db = getDB();
  return [...db.reviews]
    .filter((r) => {
      if (filter.status === "open") return r.status === "in_review" || r.status === "approved";
      return !filter.status || r.status === filter.status;
    })
    .filter((r) => !filter.mine || r.authorId === u.id)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .map((r) => ({
      review: r,
      title: itemTitle(db, r.kind, r.itemId),
      authorName: db.staff.find((s) => s.id === r.authorId)?.name ?? "Unknown",
      reviewerName: r.reviewerId ? db.staff.find((s) => s.id === r.reviewerId)?.name : undefined,
    }));
}

export interface DiffField {
  label: string;
  before: string;
  after: string;
  changed: boolean;
}

function questionFields(q: Question, v: QuestionVersion | undefined, db: DemoDB): Record<string, string> {
  if (!v) return {};
  const topic = db.topics.find((t) => t.id === q.topicId)?.title ?? q.topicId;
  return {
    Prompt: v.prompt,
    Options: v.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`).join("\n"),
    "Correct answer":
      q.type === "numeric"
        ? `${v.numericAnswer}${v.unit ? ` ${v.unit}` : ""}${v.tolerance ? ` (± ${v.tolerance})` : ""}`
        : v.correct.map((i) => `${String.fromCharCode(65 + i)}. ${v.options[i]}`).join(", "),
    Explanation: v.explanation,
    Topic: topic,
    Type: q.type,
  };
}

/** Review detail: the item, author, comments and a side-by-side diff (published vs proposed). */
export async function getReviewDetail(reviewId: string) {
  await latency();
  const u = me();
  const db = getDB();
  const review = db.reviews.find((x) => x.id === reviewId);
  if (!review) throw new ServiceError("Review not found.", "not_found");
  let before: Record<string, string> = {};
  let after: Record<string, string> = {};
  let beforeLabel = "No earlier version (new item)";
  let preview: { question?: Question; version?: QuestionVersion } = {};

  if (review.kind === "question") {
    const q = db.questions.find((x) => x.id === review.itemId);
    if (q) {
      const proposed = q.versions.find((v) => v.version === review.version) ?? latestVersion(q);
      const prev = q.versions.filter((v) => v.version < review.version).pop();
      const base = q.publishedVersion && q.publishedVersion !== review.version ? q.versions.find((v) => v.version === q.publishedVersion) : prev;
      if (base) {
        before = questionFields(q, base, db);
        beforeLabel = `v${base.version}${q.publishedVersion === base.version ? " (live)" : ""}`;
      }
      after = questionFields(q, proposed, db);
      preview = { question: q, version: proposed };
    }
  } else if (review.kind === "lesson") {
    const l = db.lessons.find((x) => x.id === review.itemId);
    if (l) {
      const live = { Title: l.title, Summary: l.summary, Duration: `${l.durationMin} min`, Video: l.videoUrl, Captions: l.captionsUrl, Transcript: l.transcript };
      if (l.pendingDraft) {
        before = live;
        beforeLabel = `v${l.version} (live)`;
        const d = l.pendingDraft;
        after = { Title: d.title, Summary: d.summary, Duration: `${d.durationMin} min`, Video: d.videoUrl, Captions: d.captionsUrl, Transcript: d.transcript };
      } else after = live;
    }
  } else if (review.kind === "assessment") {
    const a = db.assessments.find((x) => x.id === review.itemId);
    if (a) {
      const fmt = (v: Assessment["versions"][number]) => ({
        Questions: v.questionRefs.map((r) => `${r.questionId} (v${r.version})`).join(", "),
        "Time limit": v.settings.timeLimitMin ? `${v.settings.timeLimitMin} min` : "Untimed",
        "Attempt limit": String(v.settings.attemptLimit),
        "Pass mark": `${v.settings.passMarkPct}%`,
        "Reveal answers": v.settings.reveal.replace(/_/g, " "),
        Randomise: v.settings.randomise ? "Yes" : "No",
        "Partial credit": v.settings.partialCredit ? "Yes" : "No",
      });
      const proposed = a.versions.find((v) => v.version === review.version) ?? a.versions[a.versions.length - 1];
      const base = a.publishedVersion && a.publishedVersion !== review.version ? a.versions.find((v) => v.version === a.publishedVersion) : undefined;
      if (base) {
        before = fmt(base);
        beforeLabel = `v${base.version} (live)`;
      }
      after = fmt(proposed);
    }
  } else {
    const c = db.courses.find((x) => x.id === review.itemId);
    if (c) after = { Title: c.title, Description: c.description };
  }

  const labels = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
  const diff: DiffField[] = labels.map((label) => ({
    label,
    before: before[label] ?? "",
    after: after[label] ?? "",
    changed: (before[label] ?? "") !== (after[label] ?? ""),
  }));

  return {
    review,
    title: itemTitle(db, review.kind, review.itemId),
    authorName: db.staff.find((s) => s.id === review.authorId)?.name ?? "Unknown",
    reviewerName: review.reviewerId ? db.staff.find((s) => s.id === review.reviewerId)?.name : undefined,
    commentAuthors: Object.fromEntries(db.staff.map((s) => [s.id, s.name])),
    beforeLabel,
    afterLabel: `v${review.version} (proposed)`,
    hasBefore: Object.keys(before).length > 0,
    diff,
    preview,
    blockReason: reviewBlockReason(review, u),
  };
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
  const u = requireAuthor();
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
    pushVE(db, "created", { kind: "course", itemId: id, version: 1, by: u.id, summary: "Course created" });
    writeAudit(db, "content.create", `Course ${course.title}`);
  });
  return id;
}

export async function createStrand(courseId: string, title: string) {
  await latency();
  requireAuthor();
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
  requireAuthor();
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
  const u = requireAuthor();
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
    pushVE(db, "created", { kind: "lesson", itemId: id, version: 1, by: u.id, summary: "Lesson draft created" });
    writeAudit(db, "content.create", `Lesson ${title.trim()}`);
  });
  return id;
}

/** Reorder siblings. `orderedIds` is the full new order. */
export async function reorder(kind: "strand" | "topic" | "lesson", parentId: string, orderedIds: string[]) {
  await latency(80, 160);
  requireAuthor();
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
  const review = [...db.reviews].reverse().find((r) => r.kind === "lesson" && r.itemId === id);
  return { lesson, topic, course, review, workbooks: db.workbooks };
}

export const lessonInputSchema = z.object({
  title: z.string().trim().min(3, "Title is required"),
  summary: z.string().trim().min(10, "Add a short summary (10+ characters)"),
  durationMin: z.coerce.number().int().min(1, "At least 1 minute").max(60, "Keep lessons under 60 minutes"),
  transcript: z.string().trim().min(10, "Add a transcript (needed for accessibility)"),
  videoUrl: z.string().min(1, "Upload a video"),
  captionsUrl: z.string().min(1, "Upload a captions (.vtt) file"),
  workbookId: z.string().optional(),
});
export type LessonInput = z.input<typeof lessonInputSchema>;

/** Draft lessons are edited in place; a published lesson gets a pending draft (v+1) that needs approval. */
export async function updateLesson(id: string, input: LessonInput) {
  await latency();
  const u = requireAuthor();
  const r = lessonInputSchema.safeParse(input);
  if (!r.success) throw new ServiceError(r.error.issues[0]?.message ?? "Please fix the form.", "invalid");
  const data = r.data;
  mutateDB((db) => {
    const l = db.lessons.find((x) => x.id === id);
    if (!l) throw new ServiceError("Lesson not found.", "not_found");
    if (l.status === "in_review" || l.pendingDraft?.inReview) throw new ServiceError("This lesson is in review. Withdraw it before editing.", "conflict");
    const fields = { ...data, workbookId: data.workbookId || undefined };
    if (l.status === "published") {
      l.pendingDraft = { ...fields, editedBy: u.id, editedAt: nowISO() };
      pushVE(db, "edited", { kind: "lesson", itemId: id, version: l.version + 1, by: u.id, summary: `Changes drafted for v${l.version + 1}` });
    } else {
      Object.assign(l, fields);
      if (l.status === "rejected") l.status = "draft";
      pushVE(db, "edited", { kind: "lesson", itemId: id, version: l.version, by: u.id, summary: "Draft edited" });
    }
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
      authorName: db.staff.find((s) => s.id === a.authorId)?.name ?? "Unknown",
    };
  });
}

export async function getAssessment(id: string) {
  await latency();
  me();
  const db = getDB();
  const a = db.assessments.find((x) => x.id === id);
  if (!a) throw new ServiceError("Assessment not found.", "not_found");
  const review = [...db.reviews].reverse().find((r) => r.kind === "assessment" && r.itemId === id);
  return { assessment: a, current: a.versions.find((v) => v.version === a.currentVersion) ?? a.versions[a.versions.length - 1], review };
}

export async function saveAssessment(id: string | null, input: AssessmentInput): Promise<string> {
  await latency();
  const u = requireAuthor();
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
      pushVE(db, "created", { kind: "assessment", itemId: outId, version: 1, by: u.id, summary: "Assessment draft created" });
      writeAudit(db, "content.create", `Assessment ${data.title}`);
      return;
    }
    const a = db.assessments.find((x) => x.id === id);
    if (!a) throw new ServiceError("Assessment not found.", "not_found");
    if (a.status === "in_review") throw new ServiceError("This assessment is in review. Withdraw it before editing.", "conflict");
    a.title = data.title;
    a.description = data.description;
    a.kind = data.kind as AssessmentKind;
    a.yearGroup = toYear(data.yearGroup);
    a.topicIds = topicIds;
    const editingPublished = a.publishedVersion !== undefined && a.currentVersion === a.publishedVersion;
    if (editingPublished) {
      const v = a.currentVersion + 1;
      a.versions.push({ version: v, questionRefs: refs, settings, editedBy: u.id, editedAt: nowISO() });
      a.currentVersion = v;
      a.status = "draft";
      pushVE(db, "edited", { kind: "assessment", itemId: id, version: v, by: u.id, summary: `New version v${v} drafted` });
    } else {
      const idx = a.versions.findIndex((x) => x.version === a.currentVersion);
      a.versions[idx] = { version: a.currentVersion, questionRefs: refs, settings, editedBy: u.id, editedAt: nowISO() };
      if (a.status === "rejected") a.status = "draft";
      pushVE(db, "edited", { kind: "assessment", itemId: id, version: a.currentVersion, by: u.id, summary: "Draft edited" });
    }
    writeAudit(db, "content.edit", `Assessment ${id}`);
  });
  return outId;
}

/* =====================================================================
   Dashboard & drafts
   ===================================================================== */
export interface WorkItem {
  kind: ContentKind;
  id: string;
  title: string;
  status: Question["status"];
  version: number;
  updatedAt: string;
  href: string;
  review?: ContentReview;
}

function allWorkItems(db: DemoDB): (WorkItem & { editor: string })[] {
  const lastReview = (kind: ContentKind, id: string) => [...db.reviews].reverse().find((r) => r.kind === kind && r.itemId === id);
  const qs = db.questions.map((q) => {
    const v = latestVersion(q);
    return { kind: "question" as const, id: q.id, title: `${q.id} · ${v.prompt}`, status: q.status, version: q.currentVersion, updatedAt: v.editedAt, href: `/studio/questions/${q.id}`, editor: v.editedBy, review: lastReview("question", q.id) };
  });
  const ls = db.lessons.map((l) => {
    const st: Question["status"] = l.pendingDraft ? (l.pendingDraft.inReview ? "in_review" : l.pendingDraft.rejected ? "rejected" : "draft") : l.status;
    return { kind: "lesson" as const, id: l.id, title: l.pendingDraft?.title ?? l.title, status: st, version: l.pendingDraft ? l.version + 1 : l.version, updatedAt: l.pendingDraft?.editedAt ?? "", href: `/studio/lessons/${l.id}`, editor: l.pendingDraft?.editedBy ?? l.authorId, review: lastReview("lesson", l.id) };
  });
  const as = db.assessments.map((a) => {
    const v = a.versions.find((x) => x.version === a.currentVersion) ?? a.versions[a.versions.length - 1];
    return { kind: "assessment" as const, id: a.id, title: a.title, status: a.status, version: a.currentVersion, updatedAt: v.editedAt, href: `/studio/builder/${a.id}`, editor: v.editedBy, review: lastReview("assessment", a.id) };
  });
  return [...qs, ...ls, ...as];
}

export async function getStudioDashboard() {
  await latency();
  const u = me();
  const db = getDB();
  const items = allWorkItems(db);
  const mine = items.filter((i) => i.editor === u.id);
  const published = db.versionLog
    .filter((v) => v.action === "published")
    .slice(0, 8)
    .map((v) => ({ entry: v, title: itemTitle(db, v.kind, v.itemId), byName: db.staff.find((s) => s.id === v.by)?.name ?? "Unknown" }));
  const queue = db.reviews.filter((r) => r.status === "in_review" || r.status === "approved");
  return {
    user: u,
    drafts: mine.filter((i) => i.status === "draft"),
    inReview: (can(u.roles, "studio.review") ? items.filter((i) => i.status === "in_review") : mine.filter((i) => i.status === "in_review")),
    rejected: mine.filter((i) => i.status === "rejected"),
    published,
    reviewQueueCount: queue.filter((r) => r.authorId !== u.id).length,
    totals: {
      questions: db.questions.length,
      publishedQuestions: db.questions.filter((q) => q.publishedVersion).length,
      lessons: db.lessons.length,
      assessments: db.assessments.length,
    },
  };
}

export async function listMyDrafts() {
  await latency();
  const u = me();
  const db = getDB();
  return allWorkItems(db).filter((i) => i.editor === u.id && (i.status === "draft" || i.status === "rejected" || i.status === "in_review"));
}

/* ---- Reference data for forms ---- */
export function topicOptions(db: DemoDB = getDB()) {
  return db.topics.map((t) => {
    const c = db.courses.find((x) => x.id === t.courseId);
    return { id: t.id, title: t.title, courseTitle: c?.title ?? "", yearGroup: c?.yearGroup ?? 3 };
  });
}
