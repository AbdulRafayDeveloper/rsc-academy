import type { Metadata } from "next";
import Link from "next/link";
import { Mascot } from "@/components/brand";
import { FaqList } from "@/components/marketing/faq-list";
import { JsonLd, breadcrumbLd } from "@/components/marketing/json-ld";
import { ALL_FAQS, FAQ_GROUPS, faqPageLd } from "@/lib/marketing/faq";

export const metadata: Metadata = {
  title: "FAQ: Plans, 11+ Mocks, Marking and Child Safety",
  description:
    "Answers for parents: buying single workbooks, family plans for more than one child, how 11+ mocks are marked, what happens if Wi-Fi drops, and how we protect children's data.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <>
      <section className="pb-10 pt-12 sm:pt-20">
        <div className="mx-auto grid max-w-7xl items-end gap-8 px-5 sm:px-8 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">FAQ</p>
            <h1 className="mt-3 font-display text-5xl font-extrabold leading-[1] tracking-tight text-ink sm:text-7xl">
              Questions, <span className="italic text-coral-text">answered</span>.
            </h1>
          </div>
          <Mascot mood="think" className="hidden w-32 lg:block" />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <nav aria-label="FAQ sections" className="mb-12 flex flex-wrap gap-x-6 gap-y-2 border-b border-ink/15 pb-4">
          {FAQ_GROUPS.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="font-semibold text-slate underline-offset-4 hover:text-primary hover:underline">
              {g.title}
            </a>
          ))}
        </nav>
        <div className="space-y-20">
          {FAQ_GROUPS.map((g, i) => (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="grid scroll-mt-28 gap-8 lg:grid-cols-[1fr_2.2fr]">
              <div>
                <span className="font-display text-6xl font-extrabold text-primary/20 tabular" aria-hidden>
                  0{i + 1}
                </span>
                <h2 id={`${g.id}-h`} className="font-display text-3xl font-extrabold text-ink">
                  {g.title}
                </h2>
              </div>
              <FaqList items={g.items} />
            </section>
          ))}
        </div>
        <p className="mt-20 text-center text-lg text-slate">
          Still wondering?{" "}
          <Link href="/contact" className="font-semibold text-primary underline underline-offset-4">
            Send us a question
          </Link>
          .
        </p>
      </div>
      <JsonLd data={[faqPageLd(ALL_FAQS), breadcrumbLd([{ name: "Home", path: "/" }, { name: "FAQ", path: "/faq" }])]} />
    </>
  );
}
