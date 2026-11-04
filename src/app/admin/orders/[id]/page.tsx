"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Circle, CircleCheck, CircleX, Undo2 } from "lucide-react";
import { useService } from "@/lib/hooks";
import { getOrder } from "@/lib/services/admin";
import { refundOrder } from "@/lib/services/webhooks";
import { Badge, Button, DemoTag, ErrorState, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { BackLink, DL, OrderStatusBadge, ReasonDialog } from "@/components/admin/common";
import { cn, formatDate, formatDateTime, formatGBP } from "@/lib/utils";

const EVENT_LABEL: Record<string, string> = {
  "checkout.created": "Checkout session created",
  "checkout.session.completed": "Stripe: payment completed",
  "access.granted": "Access granted",
  "receipt.emailed": "Receipt emailed",
  "charge.refunded": "Stripe: charge refunded",
  "access.revoked": "Access removed",
  "invoice.payment_failed": "Stripe: payment failed",
  "invoice.paid": "Stripe: invoice paid",
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useService(() => getOrder(id), [id]);
  const [refundOpen, setRefundOpen] = React.useState(false);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton rows={6} />;
  const { order, parent, product, payments, receipts, entitlements } = data;

  return (
    <>
      <BackLink href="/admin/orders">Orders & Payments</BackLink>
      <PageHeader
        eyebrow={<span className="font-mono">{order.number}</span>}
        title={product?.title ?? order.productId}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {formatGBP(order.amountPence)} incl. VAT · <OrderStatusBadge status={order.status} /> <DemoTag>Demo Stripe</DemoTag>
          </span>
        }
        actions={
          order.status === "paid" && (
            <Button variant="outline" onClick={() => setRefundOpen(true)}>
              <Undo2 className="size-4" aria-hidden /> Refund order
            </Button>
          )
        }
      />

      <div className="grid gap-12 lg:grid-cols-[1fr_24rem]">
        <section aria-labelledby="timeline-h">
          <SectionTitle>
            <span id="timeline-h">Event timeline</span>
          </SectionTitle>
          <ol className="relative ml-3 border-l-2 border-line">
            {order.events.map((e, i) => {
              const bad = e.type.includes("failed") || e.type.includes("revoked") || e.type.includes("refunded");
              const Icon = bad ? CircleX : e.type.includes("completed") || e.type.includes("granted") || e.type.includes("paid") ? CircleCheck : Circle;
              return (
                <li key={i} className="relative pb-6 pl-7 last:pb-0">
                  <Icon className={cn("absolute -left-[11px] top-0.5 size-5 bg-[#fafafe]", bad ? "text-amber-text" : "text-mint-text")} aria-hidden />
                  <div className="font-semibold text-ink">{EVENT_LABEL[e.type] ?? e.type}</div>
                  <div className="text-sm text-slate tabular">{formatDateTime(e.at)}</div>
                  {e.note && <div className="mt-0.5 font-mono text-xs text-slate">{e.note}</div>}
                </li>
              );
            })}
          </ol>

          <SectionTitle className="mt-12">Access created by this order</SectionTitle>
          {entitlements.length === 0 ? (
            <p className="text-sm text-slate">No access records.</p>
          ) : (
            <ul className="divide-y divide-line">
              {entitlements.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className="font-mono text-xs text-slate">{e.id}</span>
                  <span>
                    {e.courseIds.length} courses · {e.assessmentIds.length} assessments · {e.workbookIds.length} workbooks
                  </span>
                  <span className="text-slate">
                    {e.assignedChildIds.length}/{e.seats} seats assigned
                  </span>
                  {e.revokedAt ? <Badge tone="neutral">Removed {formatDate(e.revokedAt)}</Badge> : <Badge tone="success">Active</Badge>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-8">
          <section>
            <SectionTitle>Customer</SectionTitle>
            <DL
              items={[
                ["Parent", parent ? <Link className="font-semibold text-primary hover:underline" href={`/admin/parents/${parent.id}`}>{parent.name}</Link> : "—"],
                ["Email", parent?.email ?? "—"],
                ["Stripe customer", <span key="c" className="font-mono text-xs">{parent?.stripeCustomerId}</span>],
                ["Checkout session", <span key="s" className="font-mono text-xs">{order.stripeSessionId}</span>],
              ]}
            />
          </section>
          <section>
            <SectionTitle>Payment</SectionTitle>
            <DL
              items={[
                ["Created", formatDateTime(order.createdAt)],
                ["Paid", formatDateTime(order.paidAt)],
                ...(order.refundedAt ? ([["Refunded", formatDateTime(order.refundedAt)]] as [string, string][]) : []),
                ["Extra children", String(order.extraSeats)],
                ...payments.map((p) => [`Card`, `${p.cardBrand} •••• ${p.cardLast4} (${p.status})`] as [string, string]),
              ]}
            />
          </section>
          {receipts.length > 0 && (
            <section>
              <SectionTitle>Receipts</SectionTitle>
              <ul className="space-y-1 text-sm">
                {receipts.map((r) => (
                  <li key={r.id} className="flex justify-between">
                    <span className="font-mono text-xs">{r.number}</span>
                    <span className="tabular">
                      {formatGBP(r.amountPence)} (VAT {formatGBP(r.vatPence)})
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <ReasonDialog
        open={refundOpen}
        onOpenChange={setRefundOpen}
        title={`Refund ${order.number}?`}
        description={`${formatGBP(order.amountPence)} goes back to the parent's card (demo) and access to ${product?.title} is removed immediately.`}
        confirmLabel="Refund and remove access"
        tone="danger"
        onConfirm={async (reason) => {
          await refundOrder(order.id, reason);
          toast.success("Refunded. Access removed and refund email sent.");
        }}
      />
    </>
  );
}
