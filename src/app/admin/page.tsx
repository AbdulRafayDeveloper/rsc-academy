"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useService } from "@/lib/hooks";
import { getReport } from "@/lib/services/reports";
import { listOrders, listTickets } from "@/lib/services/admin";
import { Badge, ErrorState, Figure, FigureRow, NativeSelect, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { MultiLine, RevenueArea } from "@/components/admin/lazy-charts";
import { OrderStatusBadge, TicketStatusBadge } from "@/components/admin/common";
import { formatDate, formatGBP } from "@/lib/utils";

export default function AdminDashboard() {
  const [range, setRange] = React.useState(56);
  const report = useService(() => getReport(range), [range]);
  const orders = useService(listOrders);
  const tickets = useService(listTickets);

  if (report.error) return <ErrorState error={report.error} onRetry={report.reload} />;
  if (report.loading || !report.data) return <PageSkeleton rows={6} />;
  const r = report.data;

  return (
    <>
      <PageHeader
        eyebrow="Admin Console"
        title="Dashboard"
        description="Accounts, subscriptions, revenue and support at a glance. All figures are demo data."
        actions={
          <NativeSelect aria-label="Date range" value={range} onChange={(e) => setRange(Number(e.target.value))} className="h-10 w-auto">
            <option value={28}>Last 4 weeks</option>
            <option value={56}>Last 8 weeks</option>
            <option value={91}>Last 13 weeks</option>
          </NativeSelect>
        }
      />

      <FigureRow className="mb-6">
        <Figure label="Parent accounts" value={r.totals.parents} hint="buy the plan" />
        <Figure label="Learners" value={r.totals.learners} hint="children using it" />
        <Figure label="Subscribers" value={r.totals.subscribers} hint="parents with a plan" tone="good" />
      </FigureRow>

      <FigureRow className="mb-10">
        <Figure label="Revenue" value={formatGBP(r.totals.revenuePence)} hint={r.totals.refundedPence ? `${formatGBP(r.totals.refundedPence)} refunded` : "incl. VAT"} />
        <Figure label="New sign-ups" value={r.totals.signups} hint="parents" />
        <Figure label="Active subscriptions" value={r.totals.activeSubs} hint={`${r.totals.graceSubs} in grace period`} tone="good" />
        <Figure label="Failed payments" value={r.totals.failedPayments} tone={r.totals.failedPayments ? "warn" : "default"} hint="in range" />
        <Figure label="Open tickets" value={r.totals.openTickets} tone={r.totals.openTickets ? "warn" : "default"} hint={`${r.totals.pendingRefunds} refund request${r.totals.pendingRefunds === 1 ? "" : "s"}`} />
      </FigureRow>

      <div className="grid gap-10 xl:grid-cols-5">
        <section className="xl:col-span-3" aria-labelledby="rev-h">
          <SectionTitle>
            <span id="rev-h">Revenue by week</span>
          </SectionTitle>
          <RevenueArea data={r.series} />
        </section>
        <section className="xl:col-span-2" aria-labelledby="growth-h">
          <SectionTitle>
            <span id="growth-h">Sign-ups and learning activity</span>
          </SectionTitle>
          <MultiLine
            label="Sign-ups, quiz attempts and lessons completed per week"
            data={r.series}
            lines={[
              { key: "signups", name: "Sign-ups", color: "#FF7A59" },
              { key: "attempts", name: "Quiz attempts", color: "#3D3BBE" },
              { key: "lessons", name: "Lessons done", color: "#0F7F5C" },
            ]}
          />
        </section>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="orders-h">
          <SectionTitle
            action={
              <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                All orders <ArrowRight className="size-4" aria-hidden />
              </Link>
            }
          >
            <span id="orders-h">Latest orders</span>
          </SectionTitle>
          <ul className="divide-y divide-line">
            {(orders.data ?? []).slice(0, 6).map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 py-2.5 hover:text-primary">
                  <span className="w-24 shrink-0 font-mono text-xs text-slate">{o.number}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">
                    <span className="font-semibold">{o.parentName}</span> · {o.productTitle}
                  </span>
                  <span className="tabular text-sm">{formatGBP(o.amountPence)}</span>
                  <OrderStatusBadge status={o.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="tickets-h">
          <SectionTitle
            action={
              <Link href="/admin/support" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                Inbox <ArrowRight className="size-4" aria-hidden />
              </Link>
            }
          >
            <span id="tickets-h">Support needing a reply</span>
          </SectionTitle>
          <ul className="divide-y divide-line">
            {(tickets.data ?? [])
              .filter((t) => t.status === "open")
              .slice(0, 6)
              .map((t) => (
                <li key={t.id}>
                  <Link href={`/admin/support/${t.id}`} className="flex items-center gap-3 py-2.5 hover:text-primary">
                    <span className="w-16 shrink-0 font-mono text-xs text-slate">{t.number}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">
                      <span className="font-semibold">{t.contactName}</span> · {t.subject}
                    </span>
                    <span className="text-xs text-slate">{formatDate(t.createdAt)}</span>
                    <TicketStatusBadge status={t.status} />
                  </Link>
                </li>
              ))}
            {(tickets.data ?? []).filter((t) => t.status === "open").length === 0 && <li className="py-6 text-sm text-slate">No open tickets. Nice.</li>}
          </ul>
          {r.totals.draftContent > 0 && (
            <p className="mt-4 text-sm text-slate">
              <Badge tone="info">{r.totals.draftContent}</Badge> content item{r.totals.draftContent === 1 ? "" : "s"} saved as draft, not yet published.{" "}
              <Link href="/admin/questions" className="font-semibold text-primary hover:underline">
                Open content
              </Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
