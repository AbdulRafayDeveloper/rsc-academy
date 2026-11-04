"use client";
import * as React from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { useService } from "@/lib/hooks";
import { downloadText, exportReportCsv, getReport, type ReportKind } from "@/lib/services/reports";
import { staffCan } from "@/lib/services/admin";
import { Button, DisabledReason, ErrorState, Figure, FigureRow, NativeSelect, PageHeader, PageSkeleton, Progress, SectionTitle } from "@/components/ui";
import { MultiLine, RevenueArea, SimpleBars } from "@/components/admin/lazy-charts";
import { RestrictedNote, SUB_STATUS_LABEL } from "@/components/admin/common";
import { TYPE_LABEL } from "@/components/admin/labels";
import { formatGBP } from "@/lib/utils";
import type { Product, SubscriptionStatus } from "@/types";

const EXPORTS: { kind: ReportKind; label: string }[] = [
  { kind: "sales", label: "Sales" },
  { kind: "signups", label: "Sign-ups" },
  { kind: "subscriptions", label: "Subscriptions" },
  { kind: "usage", label: "Usage" },
  { kind: "completion", label: "Completion" },
];

export default function ReportsPage() {
  const [range, setRange] = React.useState(56);
  const { data, error, loading, reload } = useService(() => getReport(range), [range]);
  const canExport = staffCan("admin.reports.export");
  const [busy, setBusy] = React.useState<ReportKind | null>(null);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton rows={6} />;

  const doExport = async (kind: ReportKind) => {
    setBusy(kind);
    try {
      const { filename, csv } = await exportReportCsv(kind);
      downloadText(filename, csv);
      toast.success(`Exported ${filename}`, { description: "Recorded in the audit log." });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Reports"
        description="Sales, sign-ups, active subscriptions, usage and completion. Demo data."
        actions={
          <NativeSelect aria-label="Date range" value={range} onChange={(e) => setRange(Number(e.target.value))} className="h-10 w-auto">
            <option value={28}>Last 4 weeks</option>
            <option value={56}>Last 8 weeks</option>
            <option value={91}>Last 13 weeks</option>
          </NativeSelect>
        }
      />

      <FigureRow className="mb-10">
        <Figure label="Revenue" value={formatGBP(data.totals.revenuePence)} hint="incl. VAT" />
        <Figure label="Sign-ups" value={data.totals.signups} />
        <Figure label="Active subs" value={data.totals.activeSubs} tone="good" />
        <Figure label="Quiz attempts" value={data.totals.attempts} />
        <Figure label="Lessons completed" value={data.totals.lessonsCompleted} />
      </FigureRow>

      <div className="grid gap-12 xl:grid-cols-2">
        <section aria-labelledby="sales-h">
          <SectionTitle>
            <span id="sales-h">Sales by week</span>
          </SectionTitle>
          <RevenueArea data={data.series} height={220} />
        </section>
        <section aria-labelledby="type-h">
          <SectionTitle>
            <span id="type-h">Revenue by product type</span>
          </SectionTitle>
          <SimpleBars
            label="Revenue by product type"
            data={data.salesByType.map((s) => ({ type: TYPE_LABEL[s.type as Product["type"]], revenue: s.revenue }))}
            xKey="type"
            yKey="revenue"
            name="Revenue"
            money
            color="#FF7A59"
          />
        </section>
        <section aria-labelledby="usage-h">
          <SectionTitle>
            <span id="usage-h">Usage and sign-ups</span>
          </SectionTitle>
          <MultiLine
            label="Sign-ups, attempts and lessons per week"
            data={data.series}
            lines={[
              { key: "signups", name: "Sign-ups", color: "#FF7A59" },
              { key: "attempts", name: "Attempts", color: "#3D3BBE" },
              { key: "lessons", name: "Lessons", color: "#0F7F5C" },
            ]}
          />
        </section>
        <section aria-labelledby="subs-h">
          <SectionTitle>
            <span id="subs-h">Subscriptions by status</span>
          </SectionTitle>
          <SimpleBars
            label="Subscriptions by status"
            data={data.subsByStatus.map((s) => ({ status: SUB_STATUS_LABEL[s.status as SubscriptionStatus], count: s.count }))}
            xKey="status"
            yKey="count"
            name="Subscriptions"
          />
        </section>
      </div>

      <section className="mt-12" aria-labelledby="comp-h">
        <SectionTitle>
          <span id="comp-h">Course completion</span>
        </SectionTitle>
        <ul className="divide-y divide-line">
          {data.completion.map((c) => (
            <li key={c.course} className="grid items-center gap-3 py-3 sm:grid-cols-[14rem_1fr_6rem]">
              <span className="font-semibold">{c.course}</span>
              <Progress value={c.pct} tone="mint" label={`${c.course} completion`} />
              <span className="text-sm text-slate tabular sm:text-right">
                {c.pct}% · {c.learners} learner{c.learners === 1 ? "" : "s"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="export-h">
        <SectionTitle>
          <span id="export-h">Export CSV</span>
        </SectionTitle>
        {!canExport && <RestrictedNote className="mb-4">CSV export is limited to Super Admins to prevent unrestricted data exports. Ask a Super Admin if you need a file.</RestrictedNote>}
        <div className="flex flex-wrap gap-2">
          {EXPORTS.map((e) =>
            canExport ? (
              <Button key={e.kind} variant="outline" loading={busy === e.kind} onClick={() => doExport(e.kind)}>
                <Download className="size-4" aria-hidden /> {e.label}
              </Button>
            ) : (
              <DisabledReason key={e.kind} label={`${e.label} CSV`} reason="Only a Super Admin can export CSV files." icon={<Download className="size-4" aria-hidden />} />
            ),
          )}
        </div>
      </section>
    </>
  );
}
