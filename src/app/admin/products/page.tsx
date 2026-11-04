"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LegacyColumnDef as ColumnDef } from "@tanstack/react-table/legacy";
import { Plus, Ticket } from "lucide-react";
import { toast } from "sonner";
import { useService } from "@/lib/hooks";
import { listProducts, setProductStatus } from "@/lib/services/admin";
import { AfterPilotBadge, Badge, Button, DemoTag, ErrorState, PageHeader, PageSkeleton } from "@/components/ui";
import { DataTable } from "@/components/admin/data-table";
import { formatGBP } from "@/lib/utils";
import type { Product } from "@/types";
import { TYPE_LABEL, accessLabel } from "@/components/admin/labels";

type Row = Product & { sales: number };

export default function ProductsPage() {
  const router = useRouter();
  const { data, error, loading, reload } = useService(listProducts);
  const [tab, setTab] = React.useState<"products" | "coupons">("products");

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Product",
        cell: ({ row }) => (
          <div>
            <div className="font-semibold">{row.original.title}</div>
            <div className="text-xs text-slate">/{row.original.slug}</div>
          </div>
        ),
      },
      { accessorKey: "type", header: "Type", cell: ({ row }) => TYPE_LABEL[row.original.type] },
      {
        accessorKey: "pricePence",
        header: "Price",
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 tabular">
            {formatGBP(row.original.pricePence)}
            {row.original.interval && <span className="text-slate">/{row.original.interval === "year" ? "yr" : "mo"}</span>}
            {row.original.demoPrice && <DemoTag>Demo price</DemoTag>}
          </span>
        ),
      },
      { id: "access", header: "Access", accessorFn: (r) => accessLabel(r) },
      {
        id: "unlocks",
        header: "Unlocks",
        enableSorting: false,
        cell: ({ row }) => {
          const u = row.original.unlocks;
          return (
            <span className="text-xs text-slate">
              {u.courseIds.length} course{u.courseIds.length === 1 ? "" : "s"} · {u.assessmentIds.length} assessments · {u.workbookIds.length} workbook
              {u.workbookIds.length === 1 ? "" : "s"}
            </span>
          );
        },
      },
      { accessorKey: "sales", header: "Sales", cell: ({ row }) => <span className="tabular">{row.original.sales}</span> },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <Badge tone={row.original.status === "live" ? "success" : "neutral"}>{row.original.status === "live" ? "Live" : "Draft"}</Badge>,
      },
    ],
    [],
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  return (
    <>
      <PageHeader
        title="Products & Plans"
        description="Create workbooks, courses, mock packs, bundles and plans without a developer. Each product unlocks exactly what you pick."
        actions={
          <Link href="/admin/products/new">
            <Button>
              <Plus className="size-4" aria-hidden /> New product
            </Button>
          </Link>
        }
      />
      <div className="mb-5 flex gap-1 border-b border-line" role="tablist" aria-label="Products sections">
        {(["products", "coupons"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === t ? "border-primary text-primary" : "border-transparent text-slate hover:text-ink"}`}
          >
            {t === "products" ? "Products" : "Coupons"}
          </button>
        ))}
      </div>
      {tab === "products" ? (
        <DataTable<Row>
          label="products"
          data={data}
          columns={columns}
          getRowId={(r) => r.id}
          searchText={(r) => `${r.title} ${r.slug} ${r.type}`}
          searchPlaceholder="Search products…"
          onRowClick={(r) => router.push(`/admin/products/${r.id}`)}
          filters={[
            { id: "type", label: "Type", options: Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label })), value: (r) => r.type },
            { id: "status", label: "Status", options: [{ value: "live", label: "Live" }, { value: "draft", label: "Draft" }], value: (r) => r.status },
          ]}
          bulkActions={(rows, clear) => (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  for (const r of rows) await setProductStatus(r.id, "live");
                  toast.success(`${rows.length} product(s) set live`);
                  clear();
                }}
              >
                Set live
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  for (const r of rows) await setProductStatus(r.id, "draft");
                  toast.success(`${rows.length} product(s) moved to draft`);
                  clear();
                }}
              >
                Move to draft
              </Button>
            </>
          )}
          mobileRow={(r) => (
            <div className="flex w-full items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{r.title}</div>
                <div className="text-xs text-slate">
                  {TYPE_LABEL[r.type]} · {accessLabel(r)}
                </div>
              </div>
              <div className="text-right">
                <div className="tabular font-semibold">{formatGBP(r.pricePence)}</div>
                <Badge tone={r.status === "live" ? "success" : "neutral"}>{r.status === "live" ? "Live" : "Draft"}</Badge>
              </div>
            </div>
          )}
        />
      ) : (
        <section className="max-w-2xl py-6" aria-labelledby="coupons-h">
          <div className="flex items-center gap-3">
            <Ticket className="size-6 text-primary" aria-hidden />
            <h2 id="coupons-h" className="font-display text-xl font-bold">
              Coupons
            </h2>
            <AfterPilotBadge />
          </div>
          <p className="mt-2 text-slate">
            Percentage or fixed-amount coupons with expiry dates and usage limits arrive after the pilot (M4.5, P1). This is a preview of how they will look.
          </p>
          <ul className="mt-5 divide-y divide-line border-y border-line opacity-70" aria-label="Sample coupons (preview)">
            {[
              ["PILOT20", "20% off first month", "Expires 31 Jan 2027"],
              ["CENTRE5", "£5 off any workbook", "Max 100 uses"],
            ].map(([code, what, rule]) => (
              <li key={code} className="flex items-center justify-between py-3 text-sm">
                <span className="font-mono font-semibold">{code}</span>
                <span>{what}</span>
                <span className="text-slate">{rule}</span>
              </li>
            ))}
          </ul>
          <Button className="mt-4" variant="outline" disabled>
            New coupon (after pilot)
          </Button>
        </section>
      )}
    </>
  );
}
