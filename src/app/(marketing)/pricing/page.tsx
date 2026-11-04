import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { DrawnCircle, Scribble } from "@/components/brand";
import { DemoTag } from "@/components/ui";
import { buttonVariants } from "@/components/ui/variants";
import { FaqList } from "@/components/marketing/faq-list";
import { JsonLd, breadcrumbLd } from "@/components/marketing/json-ld";
import { ProductObject } from "@/components/marketing/mockups";
import { cn, formatGBP } from "@/lib/utils";
import { liveProducts, accessLabel } from "@/lib/marketing/catalogue";
import { FAQ_GROUPS } from "@/lib/marketing/faq";

export const metadata: Metadata = {
  title: "Prices: KS2 & 11+ Maths Plans, Mock Packs and Workbooks",
  description:
    "Clear UK prices including VAT. Monthly or annual family plans, or buy one KS2 maths workbook, an 11+ mock test pack or a single course. Extra children at a discounted add-on.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  const monthly = liveProducts.find((p) => p.id === "prod-monthly")!;
  const annual = liveProducts.find((p) => p.id === "prod-annual")!;
  const singles = liveProducts.filter((p) => ["workbook", "mock_pack", "course"].includes(p.type));
  const bundle = liveProducts.find((p) => p.type === "bundle");
  const annualSaving = monthly.pricePence * 12 - annual.pricePence;

  const rows: { label: string; m: boolean | string; a: boolean | string }[] = [
    { label: "All courses (Years 3, 4, 5 and 11+)", m: true, a: true },
    { label: "All quizzes, diagnostics and 3 timed mocks", m: true, a: true },
    { label: "Every printable workbook", m: true, a: true },
    { label: "Topic-by-topic progress and weekly email", m: true, a: true },
    { label: "Children included", m: "1", a: "1" },
    { label: "Each extra child", m: `${formatGBP(monthly.extraChildPricePence!)}/mo`, a: `${formatGBP(annual.extraChildPricePence!)}/yr` },
    { label: "Billed", m: "Monthly", a: "Once a year" },
    { label: "Cancel any time", m: true, a: true },
  ];

  const cell = (v: boolean | string) =>
    v === true ? (
      <Check className="mx-auto size-5 text-mint-text" aria-label="Included" />
    ) : v === false ? (
      <Minus className="mx-auto size-5 text-slate" aria-label="Not included" />
    ) : (
      <span className="font-semibold text-ink tabular">{v}</span>
    );

  return (
    <>
      {/* Header: oversized statement, left aligned */}
      <section className="pb-12 pt-10 sm:pt-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h1 className="max-w-4xl font-display text-5xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-7xl">
            Pay for what you use.{" "}
            <span className="relative inline-block text-primary">
              Nothing more.
              <Scribble className="absolute -bottom-2 left-0" />
            </span>
          </h1>
          <p className="mt-6 flex flex-wrap items-center gap-2 text-lg text-slate">
            All prices in pounds, including VAT. <DemoTag>Demo prices until launch</DemoTag>
          </p>
        </div>
      </section>

      {/* Plans comparison: typographic table */}
      <section aria-labelledby="plans-title" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <h2 id="plans-title" className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            Plans: everything, for one child or more
          </h2>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left">
              <caption className="sr-only">Monthly and Annual plans compared</caption>
              <thead>
                <tr className="border-b-2 border-ink align-bottom">
                  <th scope="col" className="w-1/2 pb-5" />
                  <th scope="col" className="pb-5 text-center">
                    <span className="relative inline-block px-2 font-display text-2xl font-extrabold text-ink">
                      Monthly
                      <DrawnCircle className="-inset-x-6 -inset-y-4 h-[calc(100%+2rem)] w-[calc(100%+3rem)]" />
                    </span>
                    <span className="mt-2 block -rotate-3 font-display text-sm font-bold italic text-coral-text">most popular</span>
                    <span className="mt-2 block font-display text-4xl font-extrabold text-ink tabular">{formatGBP(monthly.pricePence)}</span>
                    <span className="text-sm text-slate">per month</span>
                  </th>
                  <th scope="col" className="pb-5 text-center">
                    <span className="font-display text-2xl font-extrabold text-ink">Annual</span>
                    <span className="mt-2 block text-sm font-semibold text-mint-text">save {formatGBP(annualSaving)} a year</span>
                    <span className="mt-2 block font-display text-4xl font-extrabold text-ink tabular">{formatGBP(annual.pricePence)}</span>
                    <span className="text-sm text-slate">per year</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="border-b border-ink/15">
                    <th scope="row" className="py-4 pr-4 font-medium text-ink">
                      {r.label}
                    </th>
                    <td className="py-4 text-center">{cell(r.m)}</td>
                    <td className="py-4 text-center">{cell(r.a)}</td>
                  </tr>
                ))}
                <tr>
                  <td />
                  <td className="pt-6 text-center">
                    <Link href={`/checkout/${monthly.id}`} className={buttonVariants({ size: "md" })}>
                      Choose Monthly
                    </Link>
                  </td>
                  <td className="pt-6 text-center">
                    <Link href={`/checkout/${annual.id}`} className={buttonVariants({ variant: "outline", size: "md" })}>
                      Choose Annual
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Per-child explainer: oversized arithmetic */}
      <section aria-labelledby="perchild-title" className="relative overflow-hidden bg-primary py-16 text-white sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <h2 id="perchild-title" className="font-display text-3xl font-extrabold sm:text-4xl">
              Two children? Three?
            </h2>
            <p className="mt-4 max-w-md text-lg text-white/85">
              Each plan covers one child. Every extra child is a discounted add-on, and each child gets their own profile, progress and revision.
            </p>
          </div>
          <p className="font-display text-3xl font-extrabold leading-snug sm:text-5xl" aria-label={`Example: Monthly plan ${formatGBP(monthly.pricePence)} plus one extra child ${formatGBP(monthly.extraChildPricePence!)} equals ${formatGBP(monthly.pricePence + monthly.extraChildPricePence!)} a month`}>
            <span className="tabular">{formatGBP(monthly.pricePence)}</span>
            <span className="text-sun"> + </span>
            <span className="tabular">{formatGBP(monthly.extraChildPricePence!)}</span>
            <span className="text-sun"> = </span>
            <span className="relative inline-block tabular">
              {formatGBP(monthly.pricePence + monthly.extraChildPricePence!)}
              <span className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-coral" aria-hidden />
            </span>
            <span className="mt-2 block text-lg font-semibold text-white/75">a month for two children</span>
          </p>
        </div>
      </section>

      {/* Single items: a horizontal run of objects with prices beside them */}
      <section aria-labelledby="singles-title" className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h2 id="singles-title" className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            Or buy single items
          </h2>
          <p className="mt-2 max-w-2xl text-slate">Yours to keep. Each item unlocks exactly what it says, and nothing else.</p>
          <ul className="mt-10 divide-y divide-ink/15 border-y border-ink/15">
            {[...singles, ...(bundle ? [bundle] : [])].map((p) => (
              <li key={p.id}>
                <Link href={`/courses/${p.slug}`} className="group grid items-center gap-4 py-5 sm:grid-cols-[5rem_1fr_auto_auto]">
                  <ProductObject type={p.type} className="hidden w-14 sm:block" />
                  <div>
                    <span className="font-display text-xl font-bold text-ink group-hover:text-primary">{p.title}</span>
                    {p.type === "bundle" && <span className="ml-2 font-display text-sm font-bold italic text-coral-text">best value for the 11+</span>}
                    <span className="block text-sm text-slate">{p.subtitle} · {accessLabel(p)}</span>
                  </div>
                  <span className="font-display text-2xl font-extrabold text-ink tabular">{formatGBP(p.pricePence)}</span>
                  <ArrowRight className="hidden size-5 text-primary transition-transform group-hover:translate-x-1 sm:block" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Terms in plain English: three columns of text */}
      <section aria-labelledby="terms-title" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h2 id="terms-title" className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            The small print, in plain English
          </h2>
          <div className="mt-8 grid gap-10 md:grid-cols-3">
            {[
              { t: "VAT", d: "Every price includes UK VAT. Your receipt shows the VAT amount." },
              { t: "Cancelling", d: "Cancel a plan any time. You keep access to the end of the period you paid for. Single items never expire unless stated." },
              { t: "Failed payments", d: "We give you a 7-day grace period with reminder emails. After that, access pauses until payment is sorted." },
            ].map((x) => (
              <div key={x.t} className="border-t-2 border-coral pt-4">
                <h3 className="font-display text-xl font-bold text-ink">{x.t}</h3>
                <p className="mt-2 text-slate">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="pfaq-title" className={cn("py-16 sm:py-24")}>
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <h2 id="pfaq-title" className="mb-8 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            Pricing questions
          </h2>
          <FaqList items={FAQ_GROUPS[0].items} size="md" />
        </div>
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Pricing", path: "/pricing" }])} />
    </>
  );
}
