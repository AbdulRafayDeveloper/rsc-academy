"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Receipt as ReceiptIcon } from "lucide-react";
import { Avatar } from "@/components/brand";
import { Button, ErrorState, PageSkeleton } from "@/components/ui";
import { AssignDialog } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { getOrderSummary } from "@/lib/services/checkout";
import { formatDate, formatGBP } from "@/lib/utils";

function Success() {
  const orderId = useSearchParams().get("order") ?? "";
  const { data, error, loading, reload } = useService(() => getOrderSummary(orderId), [orderId]);
  const [assignOpen, setAssignOpen] = React.useState(false);
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Order not found"} onRetry={reload} />;
  const { order, product, entitlement, receipt, children } = data;
  const assigned = children.filter((c) => entitlement?.assignedChildIds.includes(c.id));

  return (
    <div className="mx-auto max-w-3xl">
      <CheckCircle2 className="size-14 text-mint-text" aria-hidden />
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">Payment confirmed</h1>
      <p className="mt-3 text-lg text-slate">
        {product.title} is unlocked. We&apos;ve emailed your receipt (demo Outbox). Order <span className="font-semibold text-ink">{order.number}</span>,{" "}
        {formatGBP(order.amountPence)} paid on {formatDate(order.paidAt)}.
      </p>

      <section className="mt-10 border-t border-line pt-6" aria-labelledby="who">
        <h2 id="who" className="font-display text-2xl font-bold text-ink">
          Who is it for?
        </h2>
        {children.length === 0 ? (
          <div className="mt-3">
            <p className="text-slate">Add your child (a nickname and PIN is all we need), then assign this purchase to them.</p>
            <Link href="/parent/children?add=1" className="mt-4 inline-block">
              <Button size="lg">Add a child</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-3">
            {assigned.length > 0 ? (
              <ul className="flex flex-wrap gap-4">
                {assigned.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 font-semibold text-ink">
                    <Avatar id={c.avatarId} size={44} /> {c.nickname} can use it now
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate">Not assigned to a child yet. Choose who can use it.</p>
            )}
            {entitlement && (
              <Button className="mt-4" variant={assigned.length ? "outline" : "primary"} onClick={() => setAssignOpen(true)}>
                {assigned.length ? "Change who can use it" : "Assign to a child"}
              </Button>
            )}
          </div>
        )}
      </section>

      <div className="mt-10 flex flex-wrap gap-2 border-t border-line pt-6">
        <Link href="/parent">
          <Button size="lg">Go to dashboard</Button>
        </Link>
        {receipt && (
          <Link href={`/parent/billing/receipts/${receipt.id}`}>
            <Button size="lg" variant="outline">
              <ReceiptIcon className="size-4" aria-hidden /> View receipt
            </Button>
          </Link>
        )}
        <Link href="/demo/outbox">
          <Button size="lg" variant="ghost">
            See emails
          </Button>
        </Link>
      </div>

      {entitlement && (
        <AssignDialog
          open={assignOpen}
          onOpenChange={setAssignOpen}
          entitlementId={entitlement.id}
          title={product.title}
          seats={entitlement.seats}
          assigned={entitlement.assignedChildIds}
          childList={children}
        />
      )}
    </div>
  );
}

export default function SuccessPage() {
  return (
    <React.Suspense fallback={<PageSkeleton />}>
      <Success />
    </React.Suspense>
  );
}
