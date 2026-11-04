"use client";
/**
 * Version history (M10.4, M7.5): who changed what and when; view any past version;
 * which test attempts used which answer-key version.
 */
import type { ContentKind, VersionEntry } from "@/types";
import { getDB } from "@/lib/demo-db/store";
import { latency, requireStaff, ServiceError } from "./_base";
import { itemTitle } from "./content-workflow";

export interface VersionTimelineEntry {
  entry: VersionEntry;
  title: string;
  byName: string;
}

export async function listVersionHistory(filter: { kind?: ContentKind; itemId?: string; q?: string } = {}): Promise<VersionTimelineEntry[]> {
  await latency();
  requireStaff(["teacher", "approver"]);
  const db = getDB();
  const q = filter.q?.trim().toLowerCase();
  return db.versionLog
    .filter((v) => !filter.kind || v.kind === filter.kind)
    .filter((v) => !filter.itemId || v.itemId === filter.itemId)
    .map((entry) => ({
      entry,
      title: itemTitle(db, entry.kind, entry.itemId),
      byName: db.staff.find((s) => s.id === entry.by)?.name ?? "System",
    }))
    .filter((r) => !q || r.title.toLowerCase().includes(q) || r.entry.itemId.toLowerCase().includes(q) || r.entry.summary.toLowerCase().includes(q))
    .sort((a, b) => b.entry.at.localeCompare(a.entry.at));
}

/** Every version of a question with how many attempts were marked against each. */
export async function getQuestionVersions(questionId: string) {
  await latency();
  requireStaff(["teacher", "approver"]);
  const db = getDB();
  const q = db.questions.find((x) => x.id === questionId);
  if (!q) throw new ServiceError("Question not found.", "not_found");
  const attempts = db.attempts.filter((a) => a.questionOrder.includes(questionId));
  return {
    question: q,
    versions: [...q.versions]
      .sort((a, b) => b.version - a.version)
      .map((v) => {
        const used = attempts.filter((a) => (a.answerKeyVersions[questionId] ?? 1) === v.version);
        return {
          version: v,
          editorName: db.staff.find((s) => s.id === v.editedBy)?.name ?? "Unknown",
          isLive: q.publishedVersion === v.version,
          isPending: q.currentVersion === v.version && q.publishedVersion !== v.version,
          attemptCount: used.length,
          attempts: used.slice(0, 20).map((a) => {
            const child = db.children.find((c) => c.id === a.childId);
            const assessment = db.assessments.find((x) => x.id === a.assessmentId);
            return {
              id: a.id,
              child: child?.nickname ?? "Learner",
              assessment: assessment?.title ?? a.assessmentId,
              at: a.submittedAt ?? a.startedAt,
              correct: a.perQuestion?.[questionId]?.correct,
            };
          }),
        };
      }),
  };
}

export async function getAssessmentVersions(assessmentId: string) {
  await latency();
  requireStaff(["teacher", "approver"]);
  const db = getDB();
  const a = db.assessments.find((x) => x.id === assessmentId);
  if (!a) throw new ServiceError("Assessment not found.", "not_found");
  return {
    assessment: a,
    versions: [...a.versions]
      .sort((x, y) => y.version - x.version)
      .map((v) => ({
        version: v,
        editorName: db.staff.find((s) => s.id === v.editedBy)?.name ?? "Unknown",
        isLive: a.publishedVersion === v.version,
        attemptCount: db.attempts.filter((t) => t.assessmentId === a.id && t.assessmentVersion === v.version).length,
      })),
  };
}

/** Summary used in the Versions page sidebar: items that have more than one version. */
export async function listVersionedItems() {
  await latency();
  requireStaff(["teacher", "approver"]);
  const db = getDB();
  const qs = db.questions
    .filter((q) => q.versions.length > 1)
    .map((q) => ({ kind: "question" as ContentKind, id: q.id, title: itemTitle(db, "question", q.id), versions: q.versions.length, live: q.publishedVersion }));
  const as = db.assessments
    .filter((a) => a.versions.length > 1)
    .map((a) => ({ kind: "assessment" as ContentKind, id: a.id, title: a.title, versions: a.versions.length, live: a.publishedVersion }));
  return [...qs, ...as];
}
