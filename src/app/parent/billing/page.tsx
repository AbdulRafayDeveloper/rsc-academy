"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, CreditCard, ExternalLink, FileText, Minus, Plus } from "lucide-react";
import { Badge, Button, ConfirmDialog, DemoTag, Dialog, DialogContent, EmptyState, ErrorState, Field, Input, PageHeader, PageSkeleton, SectionTitle } from "@/components/ui";
import { SubStatusBadge } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { getBilling } from "@/lib/services/parent";
import { cancelSubscription, changePlan, changeSeats, resumeSubscription, updateCard } from "@/lib/services/subscriptions";
import { cn, formatDate, formatGBP } from "@/lib/utils";

type Billing = Awaited<ReturnType<typeof getBilling>>;

function CardDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [num, setNum] = React.useState("");
  const [exp, setExp] = React.useState("");
  const [err, setErr] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Update card" description="Demo: no card details are stored, only the brand and last 4 digits.">
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setErr(undefined);
            try {
              const msg = await updateCard(num, exp);
              toast.success(msg);
              onOpenChange(false);
            } catch (er) {
              setErr((er as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="text-sm text-slate">
            Try <button type="button" className="font-mono text-primary underline" onClick={() => { setNum("4242 4242 4242 4242"); setExp("12 / 30"); }}>4242 4242 4242 4242</button> to fix a failed payment.
          </p>
          <Field id="cnum" label="Card number" error={err}>
            <Input inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value.replace(/[^\d ]/g, "").slice(0, 19))} className="font-mono" />
          </Field>
          <Field id="cexp" label="Expiry (MM / YY)">
            <Input inputMode="numeric" value={exp} onChange={(e) => setExp(e.target.value.slice(0, 7))} placeholder="MM / YY" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Save card
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CustomerPortal({ open, onOpenChange, data }: { open: boolean; onOpenChange: (v: boolean) => void; data: Billing }) {
  const sub = data.current;
  const [seats, setSeats] = React.useState(sub?.seats ?? 1);
  const [confirmCancel, setConfirmCancel] = React.useState(false);
  const [busy, setBusy] = React.useState<string>();
  if (!sub) return null;
  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key);
    try {
      const res = await fn();
      toast.success(typeof res === "string" ? res : ok);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(undefined);
    }
  };
  const other = data.plans.find((p) => p.id !== sub.productId);
  const live = sub.status !== "cancelled";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        wide
        title={
          <span className="flex flex-wrap items-center gap-2">
            Manage your plan <DemoTag>Demo Stripe Customer Portal</DemoTag>
          </span>
        }
        description="In the live product this opens Stripe's secure Customer Portal."
      >
        <div className="divide-y divide-line">
          <section className="pb-5">
            <h3 className="font-semibold text-ink">Current plan</h3>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-ink">
              {sub.product.title} · {sub.seats} {sub.seats === 1 ? "child" : "children"} <SubStatusBadge status={sub.status} />
            </p>
            <p className="text-sm text-slate">
              {sub.status === "cancel_at_period_end" ? `Access ends ${formatDate(sub.currentPeriodEnd)}.` : `Current period ends ${formatDate(sub.currentPeriodEnd)}.`}
            </p>
          </section>

          {live && other && (
            <section className="py-5">
              <h3 className="font-semibold text-ink">{other.interval === "year" ? "Upgrade" : "Switch"} to {other.title}</h3>
              <p className="text-sm text-slate">
                {formatGBP(other.pricePence + Math.max(0, sub.seats - 1) * (other.extraChildPricePence ?? 0))} per {other.interval} for {sub.seats}{" "}
                {sub.seats === 1 ? "child" : "children"}. Charged today; your new period starts now.
              </p>
              <Button className="mt-3" variant="outline" loading={busy === "plan"} onClick={() => run("plan", () => changePlan(sub.id, other.id), `Switched to ${other.title}`)}>
                Switch to {other.title}
              </Button>
            </section>
          )}

          {live && (
            <section className="py-5">
              <h3 className="font-semibold text-ink">Children on the plan</h3>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Button variant="outline" size="icon" aria-label="Fewer children" onClick={() => setSeats((s) => Math.max(1, s - 1))}>
                  <Minus className="size-4" />
                </Button>
                <span className="w-24 text-center font-display text-xl font-bold tabular" aria-live="polite">
                  {seats} {seats === 1 ? "child" : "children"}
                </span>
                <Button variant="outline" size="icon" aria-label="More children" onClick={() => setSeats((s) => Math.min(6, s + 1))}>
                  <Plus className="size-4" />
                </Button>
                <span className="text-sm text-slate tabular">
                  {formatGBP(sub.product.pricePence + Math.max(0, seats - 1) * (sub.product.extraChildPricePence ?? 0))} / {sub.product.interval}
                </span>
                <Button size="sm" disabled={seats === sub.seats} loading={busy === "seats"} onClick={() => run("seats", () => changeSeats(sub.id, seats), "Seats updated")}>
                  Save
                </Button>
              </div>
            </section>
          )}

          <section className="py-5">
            <h3 className="font-semibold text-ink">Payment method</h3>
            <p className="text-sm text-slate">{data.parent.card ? `${data.parent.card.brand} •••• ${data.parent.card.last4}, expires ${String(data.parent.card.expMonth).padStart(2, "0")}/${String(data.parent.card.expYear).slice(-2)}` : "No card on file"}</p>
          </section>

          <section className="pt-5">
            {sub.status === "cancel_at_period_end" ? (
              <>
                <h3 className="font-semibold text-ink">Changed your mind?</h3>
                <Button className="mt-2" loading={busy === "resume"} onClick={() => run("resume", () => resumeSubscription(sub.id), "Plan resumed. It will renew as normal.")}>
                  Resume plan
                </Button>
              </>
            ) : live ? (
              <>
                <h3 className="font-semibold text-ink">Cancel plan</h3>
                <p className="text-sm text-slate">Access continues until {formatDate(sub.currentPeriodEnd)}, then stops. No further payments are taken.</p>
                <Button className="mt-2" variant="outline" onClick={() => setConfirmCancel(true)}>
                  Cancel plan
                </Button>
              </>
            ) : (
              <Link href="/parent/shop">
                <Button>Start a new plan</Button>
              </Link>
            )}
          </section>
        </div>
        <ConfirmDialog
          open={confirmCancel}
          onOpenChange={setConfirmCancel}
          title="Cancel your plan?"
          body={`Your children keep access until ${formatDate(sub.currentPeriodEnd)}. After that, plan content is locked. Single items you bought stay unlocked.`}
          confirmLabel="Yes, cancel plan"
          loading={busy === "cancel"}
          onConfirm={async () => {
            await run("cancel", () => cancelSubscription(sub.id), "Plan cancelled");
            setConfirmCancel(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export default function BillingPage() {
  const { data, error, loading, reload } = useService(getBilling);
  const [portal, setPortal] = React.useState(false);
  const [card, setCard] = React.useState(false);
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Error"} onRetry={reload} />;
  const sub = data.current;
  const amount = sub ? sub.product.pricePence + Math.max(0, sub.seats - 1) * (sub.product.extraChildPricePence ?? 0) : 0;

  return (
    <div>
      <PageHeader title="Subscription & Billing" description="Your plan, renewal date, payment card and receipts." />

      {sub && (sub.status === "past_due_grace" || sub.status === "paused") && (
        <div role="alert" className="mb-8 flex flex-col gap-3 border-l-4 border-danger bg-danger-soft/60 px-5 py-4 sm:flex-row sm:items-center">
          <AlertTriangle className="size-6 text-danger" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold text-ink">{sub.status === "paused" ? "Access is paused" : "Your last payment failed"}</p>
            <p className="text-sm text-slate">
              {sub.status === "paused"
                ? "The grace period has ended. Update your card to restore access straight away."
                : `You have until ${formatDate(sub.graceEndsAt)} to update your card. Access continues until then.`}
            </p>
          </div>
          <Button onClick={() => setCard(true)}>Update card</Button>
        </div>
      )}

      {sub ? (
        <section className="grid gap-8 border-y border-line py-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] md:divide-x md:divide-line">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate">Current plan</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">{sub.product.title}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2">
              <SubStatusBadge status={sub.status} />
              <span className="text-sm text-slate">
                {sub.seats} {sub.seats === 1 ? "child" : "children"}
              </span>
            </p>
          </div>
          <div className="md:pl-8">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate">{sub.status === "cancel_at_period_end" ? "Access ends" : sub.status === "cancelled" ? "Ended" : "Renews"}</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink tabular">{formatDate(sub.status === "cancelled" ? sub.cancelledAt : sub.currentPeriodEnd)}</p>
            <p className="text-sm text-slate tabular">
              {formatGBP(amount)} / {sub.product.interval} incl. VAT
            </p>
          </div>
          <div className="flex flex-col gap-2 md:pl-8">
            <Button onClick={() => setPortal(true)}>
              <ExternalLink className="size-4" aria-hidden /> Manage plan
            </Button>
            <Button variant="outline" onClick={() => setCard(true)}>
              <CreditCard className="size-4" aria-hidden /> Update card
            </Button>
            <p className="text-xs text-slate">
              {data.parent.card ? `${data.parent.card.brand} •••• ${data.parent.card.last4}` : "No card on file"}
            </p>
          </div>
        </section>
      ) : (
        <EmptyState
          title="You're not on a plan"
          body="Plans unlock every course, quiz, mock and workbook. Or buy single items only."
          action={
            <Link href="/parent/shop">
              <Button>See plans</Button>
            </Link>
          }
        />
      )}

      <p className="mt-4 text-sm text-slate">
        Cancellation terms: cancel any time from Manage plan. Access continues to the end of the period you have paid for, then stops. If a payment
        fails, you have a 7-day grace period with reminder emails before access is paused. Refunds remove access immediately.
      </p>

      <section className="mt-12">
        <SectionTitle>Receipts and invoices</SectionTitle>
        {data.receipts.length === 0 ? (
          <p className="py-4 text-slate">No receipts yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.receipts.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <FileText className="size-4 text-slate" aria-hidden />
                <span className="w-32 font-mono text-xs text-slate">{r.number}</span>
                <span className="flex-1 text-ink">{r.description}</span>
                <span className="text-slate tabular">{formatDate(r.issuedAt)}</span>
                <span className="w-20 text-right font-semibold tabular">{formatGBP(r.amountPence)}</span>
                <Link href={`/parent/billing/receipts/${r.id}`} className="font-semibold text-primary hover:underline">
                  View
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12">
        <SectionTitle>Payment history</SectionTitle>
        <ul className="divide-y divide-line text-sm">
          {data.payments.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="text-slate tabular">{formatDate(p.at)}</span>
              <span className="flex-1 text-ink">
                {p.cardBrand} •••• {p.cardLast4}
              </span>
              <span className={cn("font-semibold tabular", p.status === "failed" && "text-danger line-through")}>{formatGBP(p.amountPence)}</span>
              <Badge tone={p.status === "succeeded" ? "success" : p.status === "failed" ? "danger" : "warning"}>{p.status}</Badge>
            </li>
          ))}
        </ul>
      </section>

      <CustomerPortal key={`${portal}-${data.current?.seats}`} open={portal} onOpenChange={setPortal} data={data} />
      <CardDialog open={card} onOpenChange={setCard} />
    </div>
  );
}
