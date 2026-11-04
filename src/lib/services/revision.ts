/**
 * Revision recommendations (M8). Pure functions so they can be unit-tested and reused
 * inside mutateDB. Only resources the child is entitled to are suggested (M8.2).
 */
import type { Attempt, DemoDB, Recommendation, RevisionRule } from "@/types";
import { childAccess } from "./entitlements";

export function currentRuleVersion(rule: RevisionRule) {
  return rule.versions.find((v) => v.version === rule.currentVersion) ?? rule.versions[rule.versions.length - 1];
}

export interface RevisionOutcome {
  /** New or refreshed recommendations (already filtered to entitled items). */
  recommendations: Recommendation[];
  /** Weak topics where the child has nothing entitled to revise with (parent sees "Unlock with…"). */
  lockedTopicIds: string[];
  /** Topics now at or above threshold (open recommendations for these can be closed). */
  recoveredTopicIds: string[];
}

/**
 * Evaluate the active revision rules against a marked attempt.
 * Rule: topic score < threshold → assign the rule's lesson(s) + quiz(zes).
 */
export function evaluateRevision(
  db: Pick<DemoDB, "revisionRules" | "entitlements" | "subscriptions" | "lessons" | "recommendations">,
  attempt: Pick<Attempt, "id" | "childId" | "topicBreakdown" | "submittedAt">,
  nowMs: number,
  makeId: () => string,
): RevisionOutcome {
  const out: RevisionOutcome = { recommendations: [], lockedTopicIds: [], recoveredTopicIds: [] };
  const access = childAccess(db, attempt.childId, nowMs);
  for (const tb of attempt.topicBreakdown ?? []) {
    const rule = db.revisionRules.find((r) => r.topicId === tb.topicId && r.active);
    if (!rule) continue;
    const v = currentRuleVersion(rule);
    if (tb.pct >= v.thresholdPct) {
      out.recoveredTopicIds.push(tb.topicId);
      continue;
    }
    const lessonIds = v.lessonIds.filter((id) => {
      const l = db.lessons.find((x) => x.id === id);
      return !!l && access.courseIds.has(l.courseId);
    });
    const assessmentIds = v.assessmentIds.filter((id) => access.assessmentIds.has(id));
    if (lessonIds.length === 0 && assessmentIds.length === 0) {
      out.lockedTopicIds.push(tb.topicId);
      continue;
    }
    const existing = db.recommendations.find((r) => r.childId === attempt.childId && r.topicId === tb.topicId && !r.completedAt);
    out.recommendations.push({
      id: existing?.id ?? makeId(),
      childId: attempt.childId,
      topicId: tb.topicId,
      ruleId: rule.id,
      ruleVersion: v.version,
      fromAttemptId: attempt.id,
      lessonIds,
      assessmentIds,
      createdAt: attempt.submittedAt ?? new Date(nowMs).toISOString(),
    });
  }
  return out;
}

/** Apply an outcome to the db (call inside mutateDB). */
export function applyRevision(db: DemoDB, outcome: RevisionOutcome, childId: string, nowIso: string) {
  for (const rec of outcome.recommendations) {
    const i = db.recommendations.findIndex((r) => r.id === rec.id);
    if (i >= 0) db.recommendations[i] = rec;
    else db.recommendations.unshift(rec);
  }
  for (const topicId of outcome.recoveredTopicIds) {
    db.recommendations
      .filter((r) => r.childId === childId && r.topicId === topicId && !r.completedAt)
      .forEach((r) => (r.completedAt = nowIso));
  }
}
