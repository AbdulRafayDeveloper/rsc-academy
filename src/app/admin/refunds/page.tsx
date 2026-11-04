"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useService } from "@/lib/hooks";
import { approveRefund, declineRefund, listRefunds } from "@/lib/services/admin";
import { Button, EmptyState, ErrorState, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { ReasonDialog, RefundStatusBadge } from "@/components/admin/common";
import { formatDate, formatGBP } from "@/lib/utils";

type Row = Awaited<ReturnType<typeof listRefunds>>[number];

export default function RefundsPage() {
  const { data, error, loading, reload } = useService(listRefunds);
  const [target, setTarget] = React.useState<{ row: Row; mode: "approve" | "decline" } | null>(null);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  const pending = data.filter((r) => r.status === "pending");
  const decided = data.filter((r) => r.status !== "pending");

  const RowView = ({ r }: { r: Row }) => (
    <li className="grid gap-3 py-5 md:grid-cols-[1fr_auto] md:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{r.parentName}</span>
          <span className="text-slate">·</span>
          <Link href={`/admin/orders/${r.orderId}`} className="font-mono text-xs text-primary hover:underline">
            {r.orderNumber}
          </Link>
          <span className="text-slate">·</span>
          <span>{r.productTitle}</span>
          <span className="tabular font-semibold">{formatGBP(r.amountPence)}</span>
          <RefundStatusBadge status={r.status} />
        </div>
        <p className="mt-1 text-sm text-ink">&ldquo;{r.reason}&rdquo;</p>
        <p className="mt-0.5 text-xs text-slate">
          Requested {formatDate(r.createdAt)}
          {r.decidedAt && ` · decided ${formatDate(r.decidedAt)}${r.decidedByName ? ` by ${r.decidedByName}` : ""}`}
          {r.note && ` · note: ${r.note}`}
        </p>
      </div>
      {r.status === "pending" && (
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setTarget({ row: r, mode: "decline" })}>
            Decline
          </Button>
          <Button onClick={() => setTarget({ row: r, mode: "approve" })}>Approve refund</Button>
        </div>
      )}
    </li>
  );

  return (
    <>
      <PageHeader title="Refunds" description="Refund requests from parents. Approving refunds the payment (demo Stripe) and removes access to that item immediately." />
      <section aria-labelledby="pending-h">
        <SectionTitle>
          <span id="pending-h">Waiting for a decision ({pending.length})</span>
        </SectionTitle>
        {pending.length === 0 ? (
          <EmptyState title="No pending refund requests" body="New requests from Help & Support in the parent portal appear here." />
        ) : (
          <ul className="divide-y divide-line">
            {pending.map((r) => (
              <RowView key={r.id} r={r} />
            ))}
          </ul>
        )}
      </section>
      <section className="mt-12" aria-labelledby="decided-h">
        <SectionTitle>
          <span id="decided-h">Decided</span>
        </SectionTitle>
        <ul className="divide-y divide-line">
          {decided.map((r) => (
            <RowView key={r.id} r={r} />
          ))}
        </ul>
      </section>

      <ReasonDialog
        open={!!target}
        onOpenChange={(v) => !v && setTarget(null)}
        title={target?.mode === "approve" ? "Approve this refund?" : "Decline this refund?"}
        description={
          target?.mode === "approve"
            ? `${formatGBP(target.row.amountPence)} is refunded to the parent's card (demo) and access to ${target.row.productTitle} is removed straight away.`
            : "The parent will see your explanation in their notifications."
        }
        confirmLabel={target?.mode === "approve" ? "Approve and remove access" : "Decline request"}
        tone={target?.mode === "approve" ? "danger" : "primary"}
        onConfirm={async (note) => {
          if (!target) return;
          if (target.mode === "approve") {
            await approveRefund(target.row.id, note);
            toast.success("Refund approved", { description: "Access removed and refund email sent (see Email Outbox)." });
          } else {
            await declineRefund(target.row.id, note);
            toast.success("Refund declined");
          }
        }}
      />
    </>
  );
}
