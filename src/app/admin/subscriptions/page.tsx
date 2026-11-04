"use client";
import * as React from "react";
import Link from "next/link";
import type { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { toast } from "sonner";
import { useNow, useService } from "@/lib/hooks";
import { adminSetCancelAtPeriodEnd, listSubscriptions } from "@/lib/services/admin";
import { Button, ErrorState, Figure, FigureRow, PageHeader, PageSkeleton } from "@/components/ui";
import { DataTable } from "@/components/admin/data-table";
import { DL, Drawer, ReasonDialog, SUB_STATUS_LABEL, SubStatusBadge } from "@/components/admin/common";
import { formatDate, formatGBP, formatRelative } from "@/lib/utils";

type Row = Awaited<ReturnType<typeof listSubscriptions>>[number];

export default function SubscriptionsPage() {
  const { data, error, loading, reload } = useService(listSubscriptions);
  const now = useNow(60_000);
  const [selected, setSelected] = React.useState<Row | null>(null);
  const [action, setAction] = React.useState<"cancel" | "resume" | null>(null);

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        accessorKey: "parentName",
        header: "Parent",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.parentName}</div>
            <div className="text-xs text-slate">{row.original.parentEmail}</div>
          </div>
        ),
      },
      { accessorKey: "productTitle", header: "Plan" },
      { accessorKey: "seats", header: "Children", cell: ({ row }) => <span className="tabular">{row.original.seats}</span> },
      { accessorKey: "amountPence", header: "Per period", cell: ({ row }) => <span className="tabular">{formatGBP(row.original.amountPence)}</span> },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <SubStatusBadge status={row.original.status} /> },
      {
        accessorKey: "currentPeriodEnd",
        header: "Renews / ends",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatDate(row.original.currentPeriodEnd)}
            <span className="block text-xs text-slate">{formatRelative(row.original.currentPeriodEnd, now)}</span>
          </span>
        ),
      },
      {
        id: "grace",
        header: "Grace ends",
        accessorFn: (r) => r.graceEndsAt ?? "",
        cell: ({ row }) => (row.original.graceEndsAt && row.original.status === "past_due_grace" ? <span className="font-semibold text-amber-text">{formatDate(row.original.graceEndsAt)}</span> : <span className="text-slate">—</span>),
      },
    ],
    [now],
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  const count = (s: Row["status"]) => data.filter((x) => x.status === s).length;
  const mrr = data.filter((s) => s.status === "active" || s.status === "past_due_grace").reduce((a, s) => a + (s.productTitle.includes("Annual") ? s.amountPence / 12 : s.amountPence), 0);

  return (
    <>
      <PageHeader title="Subscriptions" description="Status, renewal, grace period, paused and cancel at period end. Advance the demo clock to see renewals happen." />
      <FigureRow className="mb-8">
        <Figure label="Active" value={count("active")} tone="good" />
        <Figure label="Grace period" value={count("past_due_grace")} tone={count("past_due_grace") ? "warn" : "default"} />
        <Figure label="Cancelling" value={count("cancel_at_period_end")} />
        <Figure label="Paused" value={count("paused")} />
        <Figure label="Monthly recurring" value={formatGBP(Math.round(mrr))} hint="approximate" />
      </FigureRow>
      <DataTable<Row>
        label="subscriptions"
        data={data}
        columns={columns}
        getRowId={(r) => r.id}
        searchText={(r) => `${r.parentName} ${r.parentEmail} ${r.productTitle}`}
        searchPlaceholder="Search by parent or plan…"
        onRowClick={setSelected}
        filters={[{ id: "status", label: "Status", options: Object.entries(SUB_STATUS_LABEL).map(([value, label]) => ({ value, label })), value: (r) => r.status }]}
        mobileRow={(r) => (
          <div className="flex w-full justify-between gap-3">
            <div>
              <div className="font-semibold">{r.parentName}</div>
              <div className="text-sm text-slate">
                {r.productTitle} · renews {formatDate(r.currentPeriodEnd)}
              </div>
            </div>
            <SubStatusBadge status={r.status} />
          </div>
        )}
      />

      <Drawer
        open={!!selected}
        onOpenChange={(v) => !v && setSelected(null)}
        title={selected?.parentName}
        description={selected?.productTitle}
        footer={
          selected && (
            <>
              <Link href={`/admin/parents/${selected.parentId}`}>
                <Button variant="ghost">Open parent</Button>
              </Link>
              {(selected.status === "active" || selected.status === "past_due_grace") && (
                <Button variant="outline" onClick={() => setAction("cancel")}>
                  Cancel at period end
                </Button>
              )}
              {selected.status === "cancel_at_period_end" && <Button onClick={() => setAction("resume")}>Resume subscription</Button>}
            </>
          )
        }
      >
        {selected && (
          <DL
            items={[
              ["Status", <SubStatusBadge key="s" status={selected.status} />],
              ["Children covered", String(selected.seats)],
              ["Amount per period", `${formatGBP(selected.amountPence)} incl. VAT`],
              ["Current period", `${formatDate(selected.currentPeriodStart)} – ${formatDate(selected.currentPeriodEnd)}`],
              ["Grace ends", selected.graceEndsAt ? formatDate(selected.graceEndsAt) : "—"],
              ["Cancelled on", selected.cancelledAt ? formatDate(selected.cancelledAt) : "—"],
              ["Started", formatDate(selected.createdAt)],
              ["Stripe subscription", <span key="id" className="font-mono text-xs">{selected.id}</span>],
            ]}
          />
        )}
        <p className="mt-6 text-sm text-slate">
          Rules: when a payment fails the plan enters a grace period with reminder emails, then access pauses. Cancelling keeps access to the end of the paid period. Refunds remove access straight away.
        </p>
      </Drawer>

      <ReasonDialog
        open={!!action}
        onOpenChange={(v) => !v && setAction(null)}
        title={action === "cancel" ? "Cancel at period end?" : "Resume subscription?"}
        description={action === "cancel" ? `Access continues until ${selected ? formatDate(selected.currentPeriodEnd) : ""}, then stops. The parent gets a cancellation email.` : "The plan will renew as normal."}
        confirmLabel={action === "cancel" ? "Cancel at period end" : "Resume"}
        tone={action === "cancel" ? "danger" : "primary"}
        onConfirm={async (reason) => {
          if (!selected) return;
          await adminSetCancelAtPeriodEnd(selected.id, action === "cancel", reason);
          toast.success(action === "cancel" ? "Set to cancel at period end" : "Subscription resumed");
          setSelected(null);
        }}
      />
    </>
  );
}
