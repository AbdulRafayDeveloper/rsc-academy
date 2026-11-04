"use client";
import * as React from "react";
import type { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { useService } from "@/lib/hooks";
import { queryAudit } from "@/lib/services/admin";
import { Badge, ErrorState, Field, Input, PageHeader, PageSkeleton } from "@/components/ui";
import { DataTable } from "@/components/admin/data-table";
import { formatDateTime } from "@/lib/utils";
import type { AuditLogEntry } from "@/types";

export default function AuditLogPage() {
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const { data, error, loading, reload } = useService(() => queryAudit({ from: from || undefined, to: to || undefined }), [from, to]);

  const columns = React.useMemo<ColumnDef<AuditLogEntry, unknown>[]>(
    () => [
      { accessorKey: "at", header: "Time", cell: ({ row }) => <span className="whitespace-nowrap tabular">{formatDateTime(row.original.at)}</span> },
      {
        accessorKey: "actorName",
        header: "Actor",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.actorName}</div>
            <div className="text-xs text-slate">{row.original.actorRole}</div>
          </div>
        ),
      },
      {
        accessorKey: "action",
        header: "Action",
        cell: ({ row }) => <Badge tone={row.original.action.includes("denied") ? "warning" : "neutral"} className="font-mono">{row.original.action}</Badge>,
      },
      { accessorKey: "record", header: "Record" },
      { accessorKey: "detail", header: "Detail", enableSorting: false, cell: ({ row }) => <span className="text-slate">{row.original.detail ?? ""}</span> },
    ],
    [],
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  return (
    <>
      <PageHeader title="Audit Log" description="Every staff action: who did what, to which record, and when. Entries cannot be edited or deleted." />
      <div className="mb-4 flex flex-wrap gap-4">
        <Field id="from" label="From" className="w-44">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10" />
        </Field>
        <Field id="to" label="To" className="w-44">
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10" />
        </Field>
      </div>
      <DataTable<AuditLogEntry>
        label="audit entries"
        data={data.entries}
        columns={columns}
        getRowId={(r) => r.id}
        searchText={(r) => `${r.actorName} ${r.action} ${r.record} ${r.detail ?? ""}`}
        searchPlaceholder="Search actor, action, record…"
        pageSize={15}
        initialSort={[{ id: "at", desc: true }]}
        filters={[
          { id: "actor", label: "Actor", options: data.actors.map((a) => ({ value: a.id, label: a.name })), value: (r) => r.actorId },
          { id: "area", label: "Area", options: data.actions.map((a) => ({ value: a, label: a })), value: (r) => r.action.split(".")[0] },
        ]}
        mobileRow={(r) => (
          <div className="w-full">
            <div className="flex justify-between gap-2 text-xs text-slate">
              <span>{formatDateTime(r.at)}</span>
              <span className="font-mono">{r.action}</span>
            </div>
            <div className="font-semibold">{r.actorName}</div>
            <div className="text-sm text-slate">
              {r.record}
              {r.detail ? ` · ${r.detail}` : ""}
            </div>
          </div>
        )}
      />
    </>
  );
}
