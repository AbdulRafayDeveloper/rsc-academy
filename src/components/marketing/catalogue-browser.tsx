"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { DemoTag } from "@/components/ui";
import { cn, formatGBP } from "@/lib/utils";
import type { Product, ProductType } from "@/types";
import { ProductObject } from "./mockups";

export interface CatalogueItem {
  product: Product;
  access: string;
  unlocks: string;
  years: string;
}

const TYPES: { id: ProductType | "all"; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "plan", label: "Plans" },
  { id: "course", label: "Courses" },
  { id: "mock_pack", label: "Mock packs" },
  { id: "workbook", label: "Workbooks" },
  { id: "bundle", label: "Bundles" },
];
const YEARS = [
  { id: "all", label: "Any year" },
  { id: "3", label: "Year 3" },
  { id: "4", label: "Year 4" },
  { id: "5", label: "Year 5" },
  { id: "11", label: "11+" },
];

const TINT: Record<ProductType, string> = {
  plan: "bg-primary-soft",
  course: "bg-sky-soft",
  mock_pack: "bg-sun-soft",
  workbook: "bg-coral-soft",
  bundle: "bg-mint-soft",
};

export function CatalogueBrowser({ items }: { items: CatalogueItem[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const type = (params.get("type") ?? "all") as ProductType | "all";
  const year = params.get("year") ?? "all";
  const [q, setQ] = React.useState(params.get("q") ?? "");

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value === "all" || value === "") next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  React.useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q) setParam("q", q);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filtered = items.filter(({ product: p, years }) => {
    if (type !== "all" && p.type !== type) return false;
    if (year === "11" && !(years.includes("11+") || p.type === "plan")) return false;
    if (year !== "all" && year !== "11" && !p.yearGroups.includes(Number(year) as 3 | 4 | 5)) return false;
    if (q.trim()) {
      const s = q.toLowerCase();
      if (!`${p.title} ${p.subtitle} ${p.description}`.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  return (
    <div>
      <div className="flex flex-col gap-5 border-b border-ink/15 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div role="group" aria-label="Filter by type" className="-mx-1 flex flex-wrap gap-1">
          {TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setParam("type", t.id)}
              aria-pressed={type === t.id}
              className={cn(
                "min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors",
                type === t.id ? "bg-ink text-white" : "text-ink hover:bg-white",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="year-filter">
            Year group
          </label>
          <select
            id="year-filter"
            value={year}
            onChange={(e) => setParam("year", e.target.value)}
            className="h-11 rounded-full border border-ink/20 bg-white px-4 text-[15px] font-medium"
          >
            {YEARS.map((y) => (
              <option key={y.id} value={y.id}>
                {y.label}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
            <label htmlFor="cat-search" className="sr-only">
              Search the catalogue
            </label>
            <input
              id="cat-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search, e.g. fractions"
              className="h-11 w-full rounded-full border border-ink/20 bg-white pl-10 pr-4 text-[15px] sm:w-64"
            />
          </div>
        </div>
      </div>

      <p className="mt-4 text-sm text-slate" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "item" : "items"}
      </p>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-display text-2xl font-bold text-ink">Nothing matches that yet.</p>
          <button
            className="mt-3 font-semibold text-primary underline underline-offset-4"
            onClick={() => {
              setQ("");
              router.replace(pathname, { scroll: false });
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="mt-2">
          {filtered.map(({ product: p, access, unlocks, years }) => (
            <li key={p.id} className="group border-b border-ink/15">
              <Link
                href={`/courses/${p.slug}`}
                className="grid items-center gap-x-6 gap-y-3 py-7 sm:grid-cols-[7rem_1fr_auto] lg:grid-cols-[8rem_1.4fr_1fr_auto]"
              >
                <div className={cn("relative flex h-24 w-28 items-center justify-center rounded-[46%_54%_40%_60%/55%_45%_55%_45%]", TINT[p.type])}>
                  <ProductObject type={p.type} className="w-16 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-[0.15em] text-slate">
                    {years}
                    {p.mostPopular && <span className="ml-2 text-coral-text">· Most popular</span>}
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-bold text-ink group-hover:text-primary">{p.title}</h2>
                  <p className="mt-1 text-slate">{p.subtitle}</p>
                </div>
                <div className="hidden text-sm text-slate lg:block">
                  <div>
                    <span className="font-semibold text-ink">Unlocks:</span> {unlocks}
                  </div>
                  <div className="mt-1">{access}</div>
                </div>
                <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
                  <span className="font-display text-3xl font-extrabold text-ink tabular">
                    {formatGBP(p.pricePence)}
                    {p.accessType === "subscription" && (
                      <span className="text-base font-semibold text-slate">/{p.interval === "year" ? "yr" : "mo"}</span>
                    )}
                  </span>
                  <DemoTag>Demo price</DemoTag>
                  <ArrowUpRight className="hidden size-6 text-primary opacity-0 transition-opacity group-hover:opacity-100 sm:block" aria-hidden />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
