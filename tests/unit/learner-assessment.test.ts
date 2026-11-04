/**
 * Learner flows against the demo store: entitlement-scoped attempts, deadline auto-submit,
 * offline answers made in time, reveal rules, revision recommendations, cross-child access.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { useDemoStore, getDB, mutateDB } from "@/lib/demo-db/store";
import { demoSignIn } from "@/lib/services/auth";
import {
  canReveal,
  getAttemptView,
  getResult,
  saveAnswer,
  startAttempt,
  submitAttempt,
} from "@/lib/services/assessment";
import { evaluateRevision } from "@/lib/services/revision";
import { createWorkbookLink, getMyCourses, resolveWorkbookDownload } from "@/lib/services/library";

beforeEach(() => {
  useDemoStore.getState().reset();
});

describe("learner assessment engine", () => {
  it("pins the answer-key version and auto-submits after the deadline with saved + in-time offline answers", async () => {
    await demoSignIn({ kind: "child", childId: "ch-ayaan" });
    const id = await startAttempt("a-mock-demo");
    const a = getDB().attempts.find((x) => x.id === id)!;
    expect(a.deadlineAt).toBeDefined();
    expect(Object.keys(a.answerKeyVersions).length).toBe(a.questionOrder.length);

    const q0 = a.questionOrder[0];
    const q1 = a.questionOrder[1];
    await saveAnswer(id, q0, "39");
    const madeOfflineAt = Date.now() + getDB().clockOffsetMs + 1000;

    // jump past the deadline (3-minute mock)
    mutateDB((d) => {
      d.clockOffsetMs += 4 * 60_000;
    });
    await expect(saveAnswer(id, q1, "1")).rejects.toThrow();

    const view = await getAttemptView(id, { [q1]: { value: "24", at: madeOfflineAt } });
    expect(view.attempt.status).toBe("auto_submitted");
    expect(view.attempt.answers[q0]).toBe("39");
    expect(view.attempt.answers[q1]).toBe("24");
    expect(view.attempt.scorePct).toBeDefined();
  });

  it("never lets a child open another child's result (checklist #7)", async () => {
    await demoSignIn({ kind: "child", childId: "ch-zara" });
    const ayaanAttempt = getDB().attempts.find((a) => a.childId === "ch-ayaan" && a.status !== "in_progress")!;
    await expect(getResult(ayaanAttempt.id)).rejects.toThrow(/access/i);
  });

  it("low diagnostic score assigns entitled revision (checklist #5)", async () => {
    await demoSignIn({ kind: "child", childId: "ch-zara" });
    // Zara has used both diagnostic tries? seed has 1; start another and answer nothing → 0%
    const id = await startAttempt("a-diag-y3");
    await submitAttempt(id);
    const res = await getResult(id);
    expect(res.attempt.scorePct).toBe(0);
    expect(res.revisionTopics.length).toBeGreaterThan(0);
    const recs = getDB().recommendations.filter((r) => r.fromAttemptId === id);
    expect(recs.every((r) => r.assessmentIds.every((x) => x.startsWith("a-rev-")))).toBe(true);
    // parent notified
    expect(getDB().notifications.some((n) => n.parentId === "p-sarah" && n.title.includes("Zara"))).toBe(true);
  });

  it("evaluateRevision suggests nothing the child is not entitled to", () => {
    const db = getDB();
    const out = evaluateRevision(
      { ...db, entitlements: [] },
      { id: "x", childId: "ch-ayaan", topicBreakdown: [{ topicId: "t-11plus-fractions", pct: 10, awarded: 0, max: 1 }] },
      Date.now(),
      () => "rec_x",
    );
    expect(out.recommendations).toHaveLength(0);
    expect(out.lockedTopicIds).toEqual(["t-11plus-fractions"]);
  });

  it("reveal rules", () => {
    const base = { attemptLimit: 2, passMarkPct: 60, randomise: false, partialCredit: true };
    expect(canReveal({ ...base, reveal: "never" }, 2)).toBe(false);
    expect(canReveal({ ...base, reveal: "after_submit" }, 1)).toBe(true);
    expect(canReveal({ ...base, reveal: "after_final_attempt" }, 1)).toBe(false);
    expect(canReveal({ ...base, reveal: "after_final_attempt" }, 2)).toBe(true);
  });
});

describe("learner library", () => {
  it("only lists entitled courses; workbook links expire", async () => {
    await demoSignIn({ kind: "child", childId: "ch-ayaan" });
    const courses = await getMyCourses();
    expect(courses.length).toBeGreaterThan(0);
    const link = await createWorkbookLink("wb-y5-fractions");
    const token = new URL(link.url, "http://x").searchParams.get("token")!;
    expect((await resolveWorkbookDownload(token)).ok).toBe(true);
    mutateDB((d) => {
      d.clockOffsetMs += 6 * 60_000;
    });
    const r = await resolveWorkbookDownload(token);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("expired");
  });
});
