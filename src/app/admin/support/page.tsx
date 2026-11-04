"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import type { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { toast } from "sonner";
import { useService } from "@/lib/hooks";
import { listTickets, setTicketStatus } from "@/lib/services/admin";
import { Badge, Button, ErrorState, Figure, FigureRow, PageHeader, PageSkeleton } from "@/components/ui";
import { DataTable } from "@/components/admin/data-table";
import { TicketStatusBadge } from "@/components/admin/common";
import { formatDateTime } from "@/lib/utils";
import type { Ticket } from "@/types";

const CATEGORY: Record<Ticket["category"], string> = { general: "General", billing: "Billing", technical: "Technical", content: "Content", refund: "Refund" };

export default function SupportInboxPage() {
  const router = useRouter();
  const { data, error, loading, reload } = useService(listTickets);

  const columns = React.useMemo<ColumnDef<Ticket, unknown>[]>(
    () => [
      { accessorKey: "number", header: "Ticket", cell: ({ row }) => <span className="font-mono text-xs">{row.original.number}</span> },
      {
        accessorKey: "subject",
        header: "Subject",
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="font-semibold">{row.original.subject}</div>
            <div className="max-w-md truncate text-xs text-slate">{row.original.messages[row.original.messages.length - 1]?.text}</div>
          </div>
        ),
      },
      {
        accessorKey: "contactName",
        header: "From",
        cell: ({ row }) => (
          <div>
            <div>{row.original.contactName}</div>
            <div className="text-xs text-slate">{row.original.parentId ? "Parent account" : "Website contact form"}</div>
          </div>
        ),
      },
      { accessorKey: "category", header: "Category", cell: ({ row }) => <Badge tone="neutral">{CATEGORY[row.original.category]}</Badge> },
      { accessorKey: "createdAt", header: "Opened", cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.createdAt)}</span> },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <TicketStatusBadge status={row.original.status} /> },
    ],
    [],
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  return (
    <>
      <PageHeader title="Support Tickets" description="Simple inbox: a parent sends a request, you reply, then close it. No live chat by design." />
      <FigureRow className="mb-8">
        <Figure label="Open" value={data.filter((t) => t.status === "open").length} tone="warn" />
        <Figure label="Awaiting parent" value={data.filter((t) => t.status === "awaiting_parent").length} />
        <Figure label="Closed" value={data.filter((t) => t.status === "closed").length} tone="good" />
      </FigureRow>
      <DataTable<Ticket>
        label="tickets"
        data={data}
        columns={columns}
        getRowId={(r) => r.id}
        searchText={(r) => `${r.number} ${r.subject} ${r.contactName} ${r.contactEmail} ${r.messages.map((m) => m.text).join(" ")}`}
        searchPlaceholder="Search tickets…"
        onRowClick={(r) => router.push(`/admin/support/${r.id}`)}
        initialSort={[{ id: "createdAt", desc: true }]}
        filters={[
          {
            id: "status",
            label: "Status",
            options: [
              { value: "open", label: "Open" },
              { value: "awaiting_parent", label: "Awaiting parent" },
              { value: "closed", label: "Closed" },
            ],
            value: (r) => r.status,
          },
          { id: "category", label: "Category", options: Object.entries(CATEGORY).map(([value, label]) => ({ value, label })), value: (r) => r.category },
        ]}
        bulkActions={(rows, clear) => (
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              for (const r of rows) await setTicketStatus(r.id, "closed");
              toast.success(`${rows.length} ticket(s) closed`);
              clear();
            }}
          >
            Close selected
          </Button>
        )}
        mobileRow={(t) => (
          <div className="flex w-full justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-xs text-slate">{t.number}</div>
              <div className="truncate font-semibold">{t.subject}</div>
              <div className="text-sm text-slate">{t.contactName}</div>
            </div>
            <TicketStatusBadge status={t.status} />
          </div>
        )}
      />
    </>
  );
}
