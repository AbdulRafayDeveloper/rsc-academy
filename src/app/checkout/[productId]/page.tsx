"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Minus, Plus, ShieldCheck, Info } from "lucide-react";
import { AfterPilotBadge, Button, DemoTag, ErrorState, Field, Input, PageSkeleton } from "@/components/ui";
import { DrawnTick } from "@/components/brand";
import { VerifyGate, accessLabel, PRODUCT_TYPE_LABEL } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { createCheckout, getProductForCheckout, payCheckout } from "@/lib/services/checkout";
import { formatGBP, cn } from "@/lib/utils";

function formatCard(v: string) {
  return v
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}
function formatExpiry(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
}

function Checkout() {
  const { productId } = useParams<{ productId: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { data, error, loading, reload } = useService(() => getProductForCheckout(productId), [productId]);
  const [extra, setExtra] = React.useState(() => Math.max(0, Math.min(5, Number(params.get("seats") ?? 0) || 0)));
  const [card, setCard] = React.useState("");
  const [exp, setExp] = React.useState("");
  const [cvc, setCvc] = React.useState("");
  const [nameInput, setName] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string>();

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Not found"} onRetry={reload} />;
  const { product, parent, vatRatePct, activePlan, unlocks, childCount } = data;
  const isPlan = product.type === "plan";
  const total = product.pricePence + (isPlan ? extra * (product.extraChildPricePence ?? 0) : 0);
  const vat = Math.round(total - total / (1 + vatRatePct / 100));
  const blockedByPlan = isPlan && !!activePlan;
  const name = nameInput ?? parent.name;

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(undefined);
    setBusy(true);
    try {
      const { sessionId, orderId } = await createCheckout(product.id, isPlan ? extra : 0);
      const res = await payCheckout(sessionId, card, exp, cvc, name);
      if (res.ok) router.push(`/checkout/success?order=${orderId}`);
      else router.push(`/checkout/failed?order=${orderId}&product=${product.id}&seats=${extra}&reason=${encodeURIComponent(res.message)}`);
    } catch (er) {
      setErr((er as Error).message);
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2 border-l-4 border-amber bg-amber-soft/70 px-4 py-3 text-sm text-ink" role="note">
        <Info className="size-4 text-amber-text" aria-hidden />
        <strong>Demo checkout: no real payment is taken.</strong>
        <span className="text-slate">This screen stands in for Stripe Checkout. No card details are stored, only the brand and last 4 digits.</span>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16">
        {/* Order summary */}
        <section aria-labelledby="summary">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{PRODUCT_TYPE_LABEL[product.type]}</p>
          <h1 id="summary" className="mt-1 font-display text-4xl font-bold tracking-tight text-ink">
            {product.title}
          </h1>
          <p className="mt-2 max-w-xl text-slate">{product.description}</p>

          <h2 className="mt-8 border-b border-line pb-2 font-display text-lg font-bold text-ink">Exactly what this unlocks</h2>
          <ul className="mt-3 space-y-2 text-ink">
            {unlocks.courses.map((c) => (
              <li key={c} className="flex gap-2">
                <DrawnTick className="size-5 shrink-0" /> Course: {c}
              </li>
            ))}
            {unlocks.assessments > 0 && (
              <li className="flex gap-2">
                <DrawnTick className="size-5 shrink-0" /> {unlocks.assessments} quizzes and tests{unlocks.mocks ? `, including ${unlocks.mocks} timed 11+ mocks` : ""}
              </li>
            )}
            {unlocks.workbooks.map((w) => (
              <li key={w} className="flex gap-2">
                <DrawnTick className="size-5 shrink-0" /> Workbook: {w}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-slate">
            {accessLabel(product)}. {isPlan ? "Cancel any time; access continues to the end of the period you paid for." : "Nothing else is unlocked."}
          </p>

          {isPlan && (
            <div className="mt-8">
              <h2 className="border-b border-line pb-2 font-display text-lg font-bold text-ink">Children on this plan</h2>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1" role="group" aria-label="Extra children">
                  <Button variant="outline" size="icon" aria-label="Remove a child" disabled={extra === 0} onClick={() => setExtra((x) => Math.max(0, x - 1))}>
                    <Minus className="size-4" />
                  </Button>
                  <span className="w-28 text-center font-display text-2xl font-bold tabular" aria-live="polite">
                    {1 + extra} {1 + extra === 1 ? "child" : "children"}
                  </span>
                  <Button variant="outline" size="icon" aria-label="Add a child" disabled={extra >= 5} onClick={() => setExtra((x) => Math.min(5, x + 1))}>
                    <Plus className="size-4" />
                  </Button>
                </div>
                <p className="text-sm text-slate">
                  1 child included. Each extra child {formatGBP(product.extraChildPricePence ?? 0)} / {product.interval}.
                  {childCount > 1 && extra === 0 && <span className="block text-amber-text">You have {childCount} children. Add seats so everyone can learn.</span>}
                </p>
              </div>
            </div>
          )}

          <dl className="mt-8 max-w-md space-y-2 border-t border-line pt-4 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-slate">
                {product.title} <DemoTag className="ml-1">Demo price</DemoTag>
              </dt>
              <dd className="tabular">{formatGBP(product.pricePence)}</dd>
            </div>
            {isPlan && extra > 0 && (
              <div className="flex justify-between">
                <dt className="text-slate">
                  {extra} extra {extra === 1 ? "child" : "children"} × {formatGBP(product.extraChildPricePence ?? 0)}
                </dt>
                <dd className="tabular">{formatGBP(extra * (product.extraChildPricePence ?? 0))}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-slate">
                Coupon <AfterPilotBadge />
              </dt>
              <dd>
                <Input aria-label="Coupon code (after pilot)" placeholder="Coming after pilot" disabled className="h-9 w-40" />
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 font-display text-2xl font-bold">
              <dt>Total today</dt>
              <dd className="tabular">{formatGBP(total)}</dd>
            </div>
            <div className="flex justify-between text-sm text-slate">
              <dt>incl. VAT at {vatRatePct}%</dt>
              <dd className="tabular">{formatGBP(vat)}</dd>
            </div>
            {isPlan && <p className="text-sm text-slate">Then {formatGBP(total)} every {product.interval} until you cancel.</p>}
          </dl>
        </section>

        {/* Payment */}
        <section aria-labelledby="pay" className="h-fit rounded-3xl bg-white p-6 shadow-[var(--shadow-lift)] ring-1 ring-line sm:p-8 lg:sticky lg:top-8">
          <h2 id="pay" className="flex items-center gap-2 font-display text-xl font-bold text-ink">
            <CreditCard className="size-5 text-primary" aria-hidden /> Pay with card
          </h2>

          {!parent.verified ? (
            <div className="mt-5">
              <VerifyGate email={parent.email} />
            </div>
          ) : blockedByPlan ? (
            <div className="mt-5 text-ink">
              <p>
                You already have the <strong>{activePlan?.product?.title}</strong>. To switch plans or add a child, use the Customer Portal.
              </p>
              <Link href="/parent/billing" className="mt-4 inline-block">
                <Button>Manage my plan</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={pay} className="mt-5 flex flex-col gap-4" noValidate>
              <div className="rounded-xl bg-lavender px-4 py-3 text-sm">
                <p className="font-semibold text-ink">Test cards (demo)</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="rounded-lg bg-white px-2.5 py-1.5 font-mono text-xs ring-1 ring-line hover:ring-primary" onClick={() => { setCard("4242 4242 4242 4242"); setExp("12 / 30"); setCvc("123"); }}>
                    4242 4242 4242 4242 <span className="font-sans text-mint-text">· succeeds</span>
                  </button>
                  <button type="button" className="rounded-lg bg-white px-2.5 py-1.5 font-mono text-xs ring-1 ring-line hover:ring-primary" onClick={() => { setCard("4000 0000 0000 0002"); setExp("12 / 30"); setCvc("123"); }}>
                    4000 0000 0000 0002 <span className="font-sans text-danger">· declined</span>
                  </button>
                </div>
              </div>
              <Field id="card" label="Card number">
                <Input inputMode="numeric" autoComplete="off" placeholder="1234 1234 1234 1234" value={card} onChange={(e) => setCard(formatCard(e.target.value))} className="font-mono tabular" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field id="exp" label="Expiry">
                  <Input inputMode="numeric" autoComplete="off" placeholder="MM / YY" value={exp} onChange={(e) => setExp(formatExpiry(e.target.value))} />
                </Field>
                <Field id="cvc" label="Security code">
                  <Input inputMode="numeric" autoComplete="off" placeholder="123" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} />
                </Field>
              </div>
              <Field id="name" label="Name on card">
                <Input autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              {err && (
                <p role="alert" className="text-sm font-medium text-danger">
                  {err}
                </p>
              )}
              <Button type="submit" size="lg" loading={busy} className={cn("w-full")}>
                Pay {formatGBP(total)} (demo)
              </Button>
              <p className="flex items-start gap-2 text-xs text-slate">
                <ShieldCheck className="size-4 shrink-0 text-mint-text" aria-hidden />
                In the live product, payment happens on Stripe&apos;s secure page. We never see or store your full card number.
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <React.Suspense fallback={<PageSkeleton />}>
      <Checkout />
    </React.Suspense>
  );
}
