"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import type { Product, ProductType } from "@/types";
import { DrawnCircle } from "@/components/brand";
import { Badge, Button, DemoTag, ErrorState, PageHeader, PageSkeleton } from "@/components/ui";
import { VerifyGate, accessLabel } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { getShop } from "@/lib/services/parent";
import { cn, formatGBP } from "@/lib/utils";

const GROUPS: { type: ProductType; title: string; blurb: string }[] = [
  { type: "workbook", title: "Workbooks", blurb: "Printable PDFs. Buy one topic at a time." },
  { type: "mock_pack", title: "Mock packs", blurb: "Timed 11+ papers, marked in seconds." },
  { type: "course", title: "Courses", blurb: "Video lessons, quizzes and mocks for one course." },
  { type: "bundle", title: "Bundles", blurb: "Course, mocks and a workbook together for less." },
];

function BuyButton({ p, verified, owned, hasPlan }: { p: Product; verified: boolean; owned: boolean; hasPlan: boolean }) {
  if (owned && p.type !== "plan")
    return (
      <span className="inline-flex items-center gap-1 text-sm font-semibold text-mint-text">
        <Check className="size-4" aria-hidden /> You own this
      </span>
    );
  if (p.type === "plan" && hasPlan)
    return (
      <Link href="/parent/billing" className="text-sm font-semibold text-primary hover:underline">
        Manage plan
      </Link>
    );
  if (!verified)
    return (
      <Button size="sm" disabled title="Verify your email to buy">
        Buy
      </Button>
    );
  return (
    <Link href={`/checkout/${p.id}`}>
      <Button size="sm" variant={p.mostPopular ? "primary" : "outline"}>
        {p.type === "plan" ? "Choose" : "Buy"} <ArrowRight className="size-4" aria-hidden />
      </Button>
    </Link>
  );
}

function ShopInner() {
  const focus = useSearchParams().get("product");
  const { data, error, loading, reload } = useService(getShop);
  React.useEffect(() => {
    if (focus && data) document.getElementById(`p-${focus}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus, data]);
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Error"} onRetry={reload} />;
  const plans = data.products.filter((p) => p.type === "plan");
  const hasPlan = !!data.activePlan;

  return (
    <div>
      <PageHeader title="Shop" description="Buy exactly what you need: one workbook, a mock pack, a course or a full plan. All prices include VAT." />
      {!data.verified && (
        <div className="mb-8">
          <VerifyGate email={data.email} />
        </div>
      )}

      {/* Plans: typographic comparison */}
      <section aria-labelledby="plans-h" className="mb-14">
        <h2 id="plans-h" className="font-display text-2xl font-bold text-ink">
          Plans <span className="text-base font-medium text-slate">everything, for the whole family</span>
        </h2>
        <div className="mt-4 divide-y divide-line border-y-2 border-ink">
          {plans.map((p) => (
            <div key={p.id} id={`p-${p.id}`} className={cn("grid gap-3 py-6 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-center", focus === p.id && "bg-primary-soft/40")}>
              <div>
                <p className="flex flex-wrap items-center gap-2 font-display text-2xl font-bold text-ink">
                  {p.title}
                  {p.mostPopular && <Badge tone="coral">Most popular</Badge>}
                </p>
                <p className="text-slate">{p.subtitle}</p>
              </div>
              <div className="relative w-fit px-4 py-2">
                {p.mostPopular && <DrawnCircle />}
                <p className="font-display text-3xl font-bold text-ink tabular">
                  {formatGBP(p.pricePence)}
                  <span className="text-base font-medium text-slate"> / {p.interval}</span>
                </p>
                <p className="text-sm text-slate">
                  1 child · +{formatGBP(p.extraChildPricePence ?? 0)} each extra child <DemoTag className="ml-1">Demo price</DemoTag>
                </p>
              </div>
              <BuyButton p={p} verified={data.verified} owned={data.owned.has(p.id)} hasPlan={hasPlan} />
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate">Cancel any time. Access continues to the end of the period you paid for. Refunds remove access straight away.</p>
      </section>

      {/* Single items: shelf rows */}
      {GROUPS.map((g) => {
        const items = data.products.filter((p) => p.type === g.type);
        if (items.length === 0) return null;
        return (
          <section key={g.type} aria-labelledby={`g-${g.type}`} className="mb-12">
            <div className="flex flex-wrap items-baseline gap-3 border-b border-line pb-2">
              <h2 id={`g-${g.type}`} className="font-display text-xl font-bold text-ink">
                {g.title}
              </h2>
              <p className="text-sm text-slate">{g.blurb}</p>
            </div>
            <ul className="divide-y divide-line">
              {items.map((p) => (
                <li key={p.id} id={`p-${p.id}`} className={cn("grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-8", focus === p.id && "bg-primary-soft/40")}>
                  <div className="min-w-0">
                    <Link href={`/courses/${p.slug}`} className="font-semibold text-ink hover:text-primary">
                      {p.title}
                    </Link>
                    <p className="text-sm text-slate">
                      {p.highlights.slice(0, 3).join(" · ")} · {accessLabel(p)}
                    </p>
                  </div>
                  <p className="font-display text-2xl font-bold text-ink tabular">
                    {formatGBP(p.pricePence)} <DemoTag className="align-middle">Demo price</DemoTag>
                  </p>
                  <BuyButton p={p} verified={data.verified} owned={data.owned.has(p.id)} hasPlan={hasPlan} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export default function ShopPage() {
  return (
    <React.Suspense fallback={<PageSkeleton />}>
      <ShopInner />
    </React.Suspense>
  );
}
