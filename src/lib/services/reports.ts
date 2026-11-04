"use client";
/**
 * Reports (M12.5): revenue, sign-ups, active subscriptions, usage, completion.
 * CSV export is Super Admin only (Ops Admin sees a disabled button with an explanation).
 */
import { getDB, mutateDB } from "@/lib/demo-db/store";
import { nowMs } from "@/lib/demo-db/clock";
import { latency, ServiceError } from "./_base";
import { writeAudit } from "./audit";
import { requirePerm } from "./admin";
import { subscriptionGivesAccess } from "./entitlements";

const DAY = 86_400_000;

export interface WeekPoint {
  week: string; // "12 Oct"
  start: number;
  revenue: number; // pounds
  signups: number;
  attempts: number;
  lessons: number;
  failed: number;
}

function weekLabel(ms: number) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(ms));
}

export async function getReport(rangeDays = 56) {
  await latency();
  requirePerm("admin.reports");
  const db = getDB();
  const now = nowMs();
  const from = now - rangeDays * DAY;
  const weeks = Math.max(1, Math.ceil(rangeDays / 7));
  const series: WeekPoint[] = Array.from({ length: weeks }, (_, i) => {
    const start = from + i * 7 * DAY;
    return { week: weekLabel(start), start, revenue: 0, signups: 0, attempts: 0, lessons: 0, failed: 0 };
  });
  const bucket = (iso?: string) => {
    if (!iso) return undefined;
    const t = new Date(iso).getTime();
    if (t < from || t > now) return undefined;
    return series[Math.min(weeks - 1, Math.floor((t - from) / (7 * DAY)))];
  };

  db.payments.forEach((p) => {
    const b = bucket(p.at);
    if (!b) return;
    if (p.status === "succeeded") b.revenue += p.amountPence / 100;
    if (p.status === "refunded") b.revenue += 0;
    if (p.status === "failed") b.failed += 1;
  });
  db.orders.filter((o) => o.status === "refunded").forEach((o) => {
    const b = bucket(o.refundedAt);
    if (b) b.revenue -= 0; // refunded payments are excluded above (status refunded)
  });
  db.parents.forEach((p) => {
    const b = bucket(p.createdAt);
    if (b) b.signups += 1;
  });
  db.attempts.forEach((a) => {
    const b = bucket(a.submittedAt ?? a.startedAt);
    if (b) b.attempts += 1;
  });
  db.lessonProgress.forEach((l) => {
    const b = bucket(l.completedAt);
    if (b) b.lessons += 1;
  });
  series.forEach((s) => (s.revenue = Math.round(s.revenue * 100) / 100));

  const inRange = (iso?: string) => !!iso && new Date(iso).getTime() >= from && new Date(iso).getTime() <= now;
  const revenuePence = db.payments.filter((p) => p.status === "succeeded" && inRange(p.at)).reduce((a, p) => a + p.amountPence, 0);
  const refundedPence = db.orders.filter((o) => o.status === "refunded" && inRange(o.refundedAt)).reduce((a, o) => a + o.amountPence, 0);
  const activeSubs = db.subscriptions.filter((s) => subscriptionGivesAccess(s, now)).length;
  const subsByStatus = ["active", "past_due_grace", "cancel_at_period_end", "paused", "cancelled"].map((status) => ({
    status,
    count: db.subscriptions.filter((s) => s.status === status).length,
  }));

  // Sales by product type
  const salesByType = ["plan", "course", "mock_pack", "workbook", "bundle"].map((type) => {
    const orders = db.orders.filter((o) => o.status === "paid" && inRange(o.paidAt) && db.products.find((p) => p.id === o.productId)?.type === type);
    return { type, orders: orders.length, revenue: orders.reduce((a, o) => a + o.amountPence, 0) / 100 };
  });

  // Completion per course: completed lessons / (lessons × children with access-ish = children who started)
  const completion = db.courses.map((c) => {
    const lessonIds = db.lessons.filter((l) => l.courseId === c.id).map((l) => l.id);
    const learners = new Set(db.lessonProgress.filter((l) => lessonIds.includes(l.lessonId)).map((l) => l.childId));
    const done = db.lessonProgress.filter((l) => lessonIds.includes(l.lessonId) && l.completedAt).length;
    const possible = lessonIds.length * Math.max(1, learners.size);
    return { course: c.title, learners: learners.size, pct: learners.size ? Math.round((done / possible) * 100) : 0 };
  });

  return {
    rangeDays,
    series,
    totals: {
      revenuePence,
      refundedPence,
      signups: db.parents.filter((p) => inRange(p.createdAt)).length,
      activeSubs,
      failedPayments: db.payments.filter((p) => p.status === "failed" && inRange(p.at)).length,
      graceSubs: db.subscriptions.filter((s) => s.status === "past_due_grace").length,
      openTickets: db.tickets.filter((t) => t.status !== "closed").length,
      attempts: db.attempts.filter((a) => inRange(a.submittedAt ?? a.startedAt)).length,
      lessonsCompleted: db.lessonProgress.filter((l) => inRange(l.completedAt)).length,
      pendingRefunds: db.refunds.filter((r) => r.status === "pending").length,
      inReview: db.reviews.filter((r) => r.status === "in_review").length,
    },
    subsByStatus,
    salesByType,
    completion,
  };
}

export type ReportKind = "sales" | "signups" | "subscriptions" | "usage" | "completion";

const csvCell = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (rows: Record<string, unknown>[]) => {
  if (rows.length === 0) return "";
  const head = Object.keys(rows[0]);
  return [head.join(","), ...rows.map((r) => head.map((h) => csvCell(r[h])).join(","))].join("\n");
};

/** CSV export: Super Admin only (unrestricted exports are not allowed for Ops Admin). */
export async function exportReportCsv(kind: ReportKind): Promise<{ filename: string; csv: string }> {
  await latency();
  const user = requirePerm("admin.reports");
  if (!user.roles.includes("super_admin")) {
    mutateDB((db) => writeAudit(db, "report.export_denied", `Report ${kind}`, "CSV export is Super Admin only"));
    throw new ServiceError("Only a Super Admin can export CSV files.", "forbidden");
  }
  const db = getDB();
  let rows: Record<string, unknown>[] = [];
  switch (kind) {
    case "sales":
      rows = db.orders.map((o) => ({
        order: o.number,
        date: o.createdAt.slice(0, 10),
        product: db.products.find((p) => p.id === o.productId)?.title ?? o.productId,
        amount_gbp: (o.amountPence / 100).toFixed(2),
        status: o.status,
      }));
      break;
    case "signups":
      rows = db.parents.map((p) => ({ parent_id: p.id, signed_up: p.createdAt.slice(0, 10), verified: p.verified, children: db.children.filter((c) => c.parentId === p.id).length }));
      break;
    case "subscriptions":
      rows = db.subscriptions.map((s) => ({ id: s.id, parent_id: s.parentId, status: s.status, seats: s.seats, period_end: s.currentPeriodEnd.slice(0, 10) }));
      break;
    case "usage":
      rows = db.attempts.map((a) => ({ attempt: a.id, child_id: a.childId, assessment: a.assessmentId, version: a.assessmentVersion, score_pct: a.scorePct ?? "", submitted: a.submittedAt?.slice(0, 10) ?? "" }));
      break;
    case "completion": {
      const r = await getReport(365);
      rows = r.completion;
      break;
    }
  }
  mutateDB((d) => writeAudit(d, "report.export", `Report ${kind}`, `${rows.length} rows (pseudonymised IDs)`));
  return { filename: `rsc-${kind}-${new Date(nowMs()).toISOString().slice(0, 10)}.csv`, csv: toCsv(rows) };
}

export function downloadText(filename: string, text: string, mime = "text/csv") {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
