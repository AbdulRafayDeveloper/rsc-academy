"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import type { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { useService } from "@/lib/hooks";
import { listParents } from "@/lib/services/admin";
import { Badge, ErrorState, PageHeader, PageSkeleton } from "@/components/ui";
import { DataTable } from "@/components/admin/data-table";
import { SubStatusBadge } from "@/components/admin/common";
import { formatDate, formatGBP } from "@/lib/utils";

type Row = Awaited<ReturnType<typeof listParents>>[number];

export default function ParentsPage() {
  const router = useRouter();
  const { data, error, loading, reload } = useService(listParents);

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Parent",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.name}</div>
            <div className="text-xs text-slate">{row.original.email}</div>
          </div>
        ),
      },
      { accessorKey: "verified", header: "Email", cell: ({ row }) => (row.original.verified ? <Badge tone="success">✓ Verified</Badge> : <Badge tone="warning">Unverified</Badge>) },
      { accessorKey: "childCount", header: "Children", cell: ({ row }) => <span className="tabular">{row.original.childCount}</span> },
      { id: "sub", header: "Plan", accessorFn: (r) => r.subscriptionStatus ?? "", cell: ({ row }) => (row.original.subscriptionStatus ? <SubStatusBadge status={row.original.subscriptionStatus} /> : <span className="text-slate">No plan</span>) },
      { accessorKey: "activeEntitlements", header: "Active access", cell: ({ row }) => <span className="tabular">{row.original.activeEntitlements}</span> },
      { accessorKey: "spentPence", header: "Spent", cell: ({ row }) => <span className="tabular">{formatGBP(row.original.spentPence)}</span> },
      { accessorKey: "createdAt", header: "Joined", cell: ({ row }) => formatDate(row.original.createdAt) },
    ],
    [],
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  return (
    <>
      <PageHeader title="Parents" description="Families, their children, purchases and access. Grant or remove access manually with a reason (always logged)." />
      <DataTable<Row>
        label="parents"
        data={data}
        columns={columns}
        getRowId={(r) => r.id}
        searchText={(r) => `${r.name} ${r.email} ${r.familyCode}`}
        searchPlaceholder="Search by name, email or family code…"
        onRowClick={(r) => router.push(`/admin/parents/${r.id}`)}
        initialSort={[{ id: "createdAt", desc: true }]}
        filters={[
          { id: "verified", label: "Email", options: [{ value: "yes", label: "Verified" }, { value: "no", label: "Unverified" }], value: (r) => (r.verified ? "yes" : "no") },
          {
            id: "plan",
            label: "Plan",
            options: [
              { value: "none", label: "No plan" },
              { value: "active", label: "Active" },
              { value: "past_due_grace", label: "Grace period" },
              { value: "paused", label: "Paused" },
              { value: "cancel_at_period_end", label: "Cancelling" },
              { value: "cancelled", label: "Cancelled" },
            ],
            value: (r) => r.subscriptionStatus ?? "none",
          },
        ]}
        mobileRow={(r) => (
          <div className="flex w-full justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold">{r.name}</div>
              <div className="truncate text-sm text-slate">{r.email}</div>
            </div>
            <div className="text-right text-sm">
              <div>{r.childCount} child{r.childCount === 1 ? "" : "ren"}</div>
              {!r.verified && <Badge tone="warning">Unverified</Badge>}
            </div>
          </div>
        )}
      />
    </>
  );
}
