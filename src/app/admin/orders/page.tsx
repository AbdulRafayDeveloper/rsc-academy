"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import type { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { useService } from "@/lib/hooks";
import { listOrders, listPayments } from "@/lib/services/admin";
import { Badge, DemoTag, ErrorState, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { DataTable } from "@/components/admin/data-table";
import { OrderStatusBadge } from "@/components/admin/common";
import { formatDateTime, formatGBP } from "@/lib/utils";

type Row = Awaited<ReturnType<typeof listOrders>>[number];

export default function OrdersPage() {
  const router = useRouter();
  const orders = useService(listOrders);
  const payments = useService(listPayments);

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { accessorKey: "number", header: "Order", cell: ({ row }) => <span className="font-mono text-xs">{row.original.number}</span> },
      { accessorKey: "createdAt", header: "Date", cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.createdAt)}</span> },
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
      {
        accessorKey: "productTitle",
        header: "Product",
        cell: ({ row }) => (
          <span>
            {row.original.productTitle}
            {row.original.extraSeats > 0 && <span className="text-slate"> + {row.original.extraSeats} extra child</span>}
          </span>
        ),
      },
      { accessorKey: "amountPence", header: "Amount", cell: ({ row }) => <span className="tabular">{formatGBP(row.original.amountPence)}</span> },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <OrderStatusBadge status={row.original.status} /> },
      { accessorKey: "stripeSessionId", header: "Stripe session", cell: ({ row }) => <span className="font-mono text-xs text-slate">{row.original.stripeSessionId}</span> },
    ],
    [],
  );

  if (orders.error) return <ErrorState error={orders.error} onRetry={orders.reload} />;
  if (orders.loading || !orders.data) return <PageSkeleton />;

  const failed = (payments.data ?? []).filter((p) => p.status === "failed");

  return (
    <>
      <PageHeader
        title="Orders & Payments"
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            Synced from Stripe by webhook. <DemoTag>Demo Stripe</DemoTag> No card data is stored, only the brand and last 4 digits.
          </span>
        }
      />
      <DataTable<Row>
        label="orders"
        data={orders.data}
        columns={columns}
        getRowId={(r) => r.id}
        searchText={(r) => `${r.number} ${r.parentName} ${r.parentEmail} ${r.productTitle}`}
        searchPlaceholder="Search by order, parent or product…"
        onRowClick={(r) => router.push(`/admin/orders/${r.id}`)}
        initialSort={[{ id: "createdAt", desc: true }]}
        filters={[
          {
            id: "status",
            label: "Status",
            options: [
              { value: "paid", label: "Paid" },
              { value: "failed", label: "Failed" },
              { value: "refunded", label: "Refunded" },
              { value: "pending", label: "Pending" },
            ],
            value: (r) => r.status,
          },
        ]}
        mobileRow={(r) => (
          <div className="flex w-full items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-xs text-slate">{r.number}</div>
              <div className="truncate font-semibold">{r.parentName}</div>
              <div className="truncate text-sm text-slate">{r.productTitle}</div>
            </div>
            <div className="text-right">
              <div className="tabular font-semibold">{formatGBP(r.amountPence)}</div>
              <OrderStatusBadge status={r.status} />
            </div>
          </div>
        )}
      />

      <section className="mt-12" aria-labelledby="failed-h">
        <SectionTitle>
          <span id="failed-h">Failed subscription payments</span>
        </SectionTitle>
        {failed.length === 0 ? (
          <p className="text-sm text-slate">No failed payments.</p>
        ) : (
          <ul className="divide-y divide-line">
            {failed.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                <span className="w-40 text-slate">{formatDateTime(p.at)}</span>
                <span className="font-semibold">{p.parentName}</span>
                <span className="text-slate">
                  {p.cardBrand} •••• {p.cardLast4}
                </span>
                <span className="ml-auto tabular">{formatGBP(p.amountPence)}</span>
                <Badge tone="danger">Failed</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
