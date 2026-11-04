import type { Metadata } from "next";
import { Suspense } from "react";
import { Scribble } from "@/components/brand";
import { CatalogueBrowser, type CatalogueItem } from "@/components/marketing/catalogue-browser";
import { JsonLd, breadcrumbLd } from "@/components/marketing/json-ld";
import { Blob } from "@/components/marketing/mockups";
import { accessLabel, includedSummary, liveProducts, yearLabel } from "@/lib/marketing/catalogue";

export const metadata: Metadata = {
  title: "KS2 Maths Courses, 11+ Mock Tests & Workbooks",
  description:
    "Browse Year 3, 4 and 5 maths courses, 11+ maths mock test packs, printable KS2 maths workbooks, bundles and family plans. Buy exactly what your child needs.",
  alternates: { canonical: "/courses" },
};

function unlocksText(p: (typeof liveProducts)[number]) {
  const s = includedSummary(p);
  const parts: string[] = [];
  if (s.courses) parts.push(`${s.courses} course${s.courses > 1 ? "s" : ""} (${s.lessons} lessons)`);
  if (s.mocks) parts.push(`${s.mocks} timed mock${s.mocks > 1 ? "s" : ""}`);
  if (s.quizzes) parts.push(`${s.quizzes} quizzes`);
  if (s.workbooks.length) parts.push(s.workbooks.length === 1 ? "1 workbook" : `${s.workbooks.length} workbooks`);
  return parts.join(", ") || "—";
}

export default function CoursesPage() {
  const order = ["plan", "bundle", "course", "mock_pack", "workbook"];
  const items: CatalogueItem[] = [...liveProducts]
    .sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))
    .map((p) => ({ product: p, access: accessLabel(p), unlocks: unlocksText(p), years: yearLabel(p) }));

  return (
    <>
      <section className="relative overflow-hidden pb-10 pt-10 sm:pt-16">
        <Blob variant={2} color="var(--sun)" className="absolute -right-32 -top-32 -z-0 w-[26rem] opacity-60" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">The catalogue</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl font-extrabold leading-[1] tracking-tight text-ink sm:text-6xl">
            Everything on the{" "}
            <span className="relative inline-block">
              shelf
              <Scribble className="absolute -bottom-1 left-0" color="var(--primary)" />
            </span>
            .
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate">
            Single workbooks, mock packs and courses you keep, bundles that save, or a plan with everything. Every price includes VAT.
          </p>
        </div>
      </section>
      <section aria-label="Products" className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <Suspense fallback={<div className="h-40" aria-hidden />}>
          <CatalogueBrowser items={items} />
        </Suspense>
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Courses", path: "/courses" }])} />
    </>
  );
}
