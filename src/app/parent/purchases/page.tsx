"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@/components/brand";
import { Badge, Button, EmptyState, ErrorState, Input, NativeSelect, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { AssignDialog, PRODUCT_TYPE_LABEL } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { listPurchases, type PurchaseRow } from "@/lib/services/parent";
import { formatDate, formatGBP } from "@/lib/utils";

const STATUS_TONE: Record<PurchaseRow["status"], "success" | "neutral" | "danger" | "warning"> = {
  active: "success",
  ended: "neutral",
  refunded: "danger",
  revoked: "danger",
  paused: "warning",
};

function PurchasesInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, error, loading, reload } = useService(listPurchases);
  const [assignId, setAssignId] = React.useState<string>();
  const q = params.get("q") ?? "";
  const status = params.get("status") ?? "all";
  const child = params.get("child") ?? "all";

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params.toString());
    if (!v || v === "all") p.delete(k);
    else p.set(k, v);
    router.replace(`/parent/purchases${p.size ? `?${p}` : ""}`);
  };

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Error"} onRetry={reload} />;
  const rows = data.rows.filter(
    (r) =>
      (status === "all" || r.status === status) &&
      (child === "all" || r.entitlement.assignedChildIds.includes(child)) &&
      (!q || (r.product?.title ?? "").toLowerCase().includes(q.toLowerCase())),
  );
  const assignRow = data.rows.find((r) => r.entitlement.id === assignId);

  return (
    <div>
      <PageHeader title="My Purchases" description="Everything you've bought, exactly what it unlocks, and who can use it." />

      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]" role="search">
        <Input aria-label="Search purchases" placeholder="Search purchases" defaultValue={q} onChange={(e) => setParam("q", e.target.value)} />
        <NativeSelect aria-label="Filter by status" value={status} onChange={(e) => setParam("status", e.target.value)}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="ended">Ended</option>
          <option value="paused">Paused</option>
          <option value="refunded">Refunded</option>
        </NativeSelect>
        <NativeSelect aria-label="Filter by child" value={child} onChange={(e) => setParam("child", e.target.value)}>
          <option value="all">All children</option>
          {data.children.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nickname}
            </option>
          ))}
        </NativeSelect>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={data.rows.length ? "No purchases match those filters" : "No purchases yet"}
          body={data.rows.length ? "Try clearing the filters." : "Buy just one workbook, a mock pack or a full plan."}
          action={
            data.rows.length ? (
              <Button variant="outline" onClick={() => router.replace("/parent/purchases")}>
                Clear filters
              </Button>
            ) : (
              <Link href="/parent/shop">
                <Button>Go to shop</Button>
              </Link>
            )
          }
        />
      ) : (
        <>
          {/* Table on desktop */}
          <div className="hidden overflow-x-auto rounded-2xl bg-white ring-1 ring-line md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-lavender text-xs uppercase tracking-wide text-slate">
                <tr>
                  <th scope="col" className="px-4 py-3">Item</th>
                  <th scope="col" className="px-4 py-3">Unlocks</th>
                  <th scope="col" className="px-4 py-3">Assigned to</th>
                  <th scope="col" className="px-4 py-3">Access</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.entitlement.id} className="align-top">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-ink">{r.product?.title ?? r.entitlement.productId}</p>
                      <p className="text-xs text-slate">
                        {r.product ? PRODUCT_TYPE_LABEL[r.product.type] : ""}
                        {r.order ? ` · ${r.order.number} · ${formatGBP(r.order.amountPence)}` : ""}
                        {r.entitlement.source === "manual_grant" ? " · Granted by support" : ""}
                      </p>
                    </td>
                    <td className="max-w-xs px-4 py-4 text-slate">
                      {[
                        ...r.unlocks.courses.map((c) => `Course: ${c}`),
                        r.unlocks.assessments.length ? `${r.unlocks.assessments.length} tests` : "",
                        ...r.unlocks.workbooks.map((w) => `Workbook: ${w}`),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1">
                        {data.children
                          .filter((c) => r.entitlement.assignedChildIds.includes(c.id))
                          .map((c) => (
                            <span key={c.id} className="flex items-center gap-1">
                              <Avatar id={c.avatarId} size={26} /> <span className="text-ink">{c.nickname}</span>
                            </span>
                          ))}
                        {r.entitlement.assignedChildIds.length === 0 && <span className="text-amber-text">Not assigned</span>}
                      </div>
                      <p className="mt-1 text-xs text-slate tabular">
                        {r.seats.used}/{r.seats.total} seats
                      </p>
                    </td>
                    <td className="px-4 py-4 text-slate tabular">
                      From {formatDate(r.entitlement.startsAt)}
                      <br />
                      {r.subscription
                        ? r.subscription.status === "cancelled"
                          ? `Ended ${formatDate(r.subscription.cancelledAt)}`
                          : `Until ${formatDate(r.subscription.currentPeriodEnd)} (renews)`
                        : r.entitlement.revokedAt
                          ? `Ended ${formatDate(r.entitlement.revokedAt)}`
                          : r.entitlement.endsAt
                            ? `Until ${formatDate(r.entitlement.endsAt)}`
                            : "Lifetime"}
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={STATUS_TONE[r.status]}>{r.status[0].toUpperCase() + r.status.slice(1)}</Badge>
                    </td>
                    <td className="px-4 py-4 text-right">
                      {r.status === "active" && (
                        <Button size="sm" variant="outline" onClick={() => setAssignId(r.entitlement.id)}>
                          Assign
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Stacked list on mobile */}
          <ul className="divide-y divide-line md:hidden">
            {rows.map((r) => (
              <li key={r.entitlement.id} className="py-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-ink">{r.product?.title}</p>
                  <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate">
                  {r.seats.used}/{r.seats.total} seats · from {formatDate(r.entitlement.startsAt)}
                </p>
                <p className="text-sm text-ink">
                  {data.children.filter((c) => r.entitlement.assignedChildIds.includes(c.id)).map((c) => c.nickname).join(", ") || "Not assigned"}
                </p>
                {r.status === "active" && (
                  <Button size="sm" variant="outline" className="mt-2" onClick={() => setAssignId(r.entitlement.id)}>
                    Assign
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <section className="mt-12">
        <SectionTitle>Order history</SectionTitle>
        <ul className="divide-y divide-line text-sm">
          {data.orders.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="w-24 font-mono text-xs text-slate">{o.number}</span>
              <span className="flex-1 text-ink">{o.product?.title}</span>
              <span className="text-slate tabular">{formatDate(o.createdAt)}</span>
              <span className="w-20 text-right font-semibold tabular">{formatGBP(o.amountPence)}</span>
              <Badge tone={o.status === "paid" ? "success" : o.status === "failed" ? "danger" : o.status === "refunded" ? "warning" : "neutral"}>{o.status}</Badge>
            </li>
          ))}
        </ul>
      </section>

      {assignRow && (
        <AssignDialog
          open={!!assignId}
          onOpenChange={(v) => !v && setAssignId(undefined)}
          entitlementId={assignRow.entitlement.id}
          title={assignRow.product?.title ?? "Purchase"}
          seats={assignRow.entitlement.seats}
          assigned={assignRow.entitlement.assignedChildIds}
          childList={data.children}
        />
      )}
    </div>
  );
}

export default function PurchasesPage() {
  return (
    <React.Suspense fallback={<PageSkeleton />}>
      <PurchasesInner />
    </React.Suspense>
  );
}
