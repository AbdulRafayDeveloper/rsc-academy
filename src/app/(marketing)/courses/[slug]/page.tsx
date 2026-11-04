import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Clock, FileText, PlayCircle, ShieldCheck, Users } from "lucide-react";
import { DrawnTick } from "@/components/brand";
import { DemoTag } from "@/components/ui";
import { buttonVariants } from "@/components/ui/variants";
import { JsonLd, breadcrumbLd } from "@/components/marketing/json-ld";
import { Blob, ProductObject } from "@/components/marketing/mockups";
import { Reveal } from "@/components/marketing/reveal";
import { siteConfig } from "@/config/site";
import { cn, formatGBP } from "@/lib/utils";
import {
  accessLabel,
  curriculumFor,
  includedSummary,
  liveProducts,
  productBySlug,
  TYPE_SINGULAR,
  yearLabel,
} from "@/lib/marketing/catalogue";

export function generateStaticParams() {
  return liveProducts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) return { title: "Not found" };
  return {
    title: `${p.title}: ${p.subtitle}`,
    description: `${p.description} ${formatGBP(p.pricePence)} incl. VAT.`.slice(0, 160),
    alternates: { canonical: `/courses/${p.slug}` },
    openGraph: { title: p.title, description: p.description },
  };
}

const FOR_WHOM: Record<string, string> = {
  plan: "Families who want everything: every year group, every quiz and mock, every workbook, for one child or more.",
  course: "Year 5 children starting 11+ preparation who want structured lessons, then practice, then timed mocks.",
  mock_pack: "Children already learning 11+ maths who want realistic timed practice and a clear breakdown of weak topics.",
  workbook: "Children who like to practise on paper, or families who want to try us with one topic first.",
  bundle: "Families focused on the 11+ who want the course, mocks and a workbook together for less.",
};

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) notFound();

  const inc = includedSummary(p);
  const curriculum = curriculumFor(p);
  const isPlan = p.type === "plan";
  const related = liveProducts.filter((x) => x.id !== p.id && x.type !== p.type).slice(0, 3);

  const included: { icon: React.ReactNode; text: string }[] = [];
  if (inc.courses) included.push({ icon: <PlayCircle className="size-5" />, text: `${inc.courses} course${inc.courses > 1 ? "s" : ""}, ${inc.lessons} short video lessons with captions and transcripts` });
  if (inc.quizzes) included.push({ icon: <Check className="size-5" />, text: `${inc.quizzes} auto-marked quizzes and checks` });
  if (inc.mocks) included.push({ icon: <Clock className="size-5" />, text: `${inc.mocks} timed 11+ mock exam${inc.mocks > 1 ? "s" : ""} with autosave and resume` });
  inc.workbooks.forEach((w) => included.push({ icon: <FileText className="size-5" />, text: `${w.title} (${w.pages}-page printable PDF)` }));
  if (isPlan) included.push({ icon: <Users className="size-5" />, text: `Includes 1 child. Add more for ${formatGBP(p.extraChildPricePence ?? 0)} each per ${p.interval}` });

  const courseLd = curriculum.map((c) => ({
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.course.title,
    description: c.course.description,
    inLanguage: "en-GB",
    provider: { "@type": "EducationalOrganization", name: siteConfig.name, url: siteConfig.url },
  }));

  return (
    <>
      {/* Head: big object on a blob, title + price aside */}
      <section className="relative overflow-hidden pb-16 pt-8 sm:pt-12">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate hover:text-primary">
            <ArrowLeft className="size-4" aria-hidden /> All courses & items
          </Link>
          <div className="mt-8 grid items-center gap-12 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
                {TYPE_SINGULAR[p.type]} · {yearLabel(p)}
              </p>
              <h1 className="mt-3 font-display text-5xl font-extrabold leading-[1] tracking-tight text-ink sm:text-6xl">{p.title}</h1>
              <p className="mt-3 font-display text-2xl italic text-slate">{p.subtitle}</p>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/85">{p.description}</p>

              <div className="mt-8 flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-ink/15 pt-6">
                <div>
                  <div className="font-display text-5xl font-extrabold text-ink tabular">
                    {formatGBP(p.pricePence)}
                    {p.accessType === "subscription" && <span className="text-xl font-semibold text-slate"> / {p.interval}</span>}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-sm text-slate">
                    incl. VAT <DemoTag>Demo price</DemoTag>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link href={`/checkout/${p.id}`} className={buttonVariants({ size: "lg" })}>
                    {isPlan ? "Choose this plan" : "Buy now"} <ArrowRight className="size-5" aria-hidden />
                  </Link>
                  {!isPlan && (
                    <Link href="/courses/monthly-plan" className={buttonVariants({ variant: "outline", size: "lg" })}>
                      Or get everything with a plan
                    </Link>
                  )}
                </div>
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-slate">
                <ShieldCheck className="size-4 text-mint-text" aria-hidden /> {accessLabel(p)}. Demo checkout: no real payment is taken.
              </p>
            </div>
            <div className="relative mx-auto flex aspect-square w-full max-w-sm items-center justify-center">
              <Blob variant={3} color="var(--primary-soft)" className="absolute inset-0 h-full w-full" />
              <Blob variant={1} color="var(--sun)" className="absolute -right-4 top-2 w-24 opacity-80" />
              <ProductObject type={p.type} className="relative w-44 -rotate-6 sm:w-52" />
            </div>
          </div>
        </div>
      </section>

      {/* What's included: a ruled list with icons, no boxes */}
      <section aria-labelledby="inc-title" className="bg-white py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_2fr]">
          <h2 id="inc-title" className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            What&apos;s included
          </h2>
          <ul className="border-t border-ink/15">
            {included.map((i) => (
              <li key={i.text} className="flex items-start gap-4 border-b border-ink/15 py-5 text-lg text-ink">
                <span className="mt-0.5 text-primary" aria-hidden>
                  {i.icon}
                </span>
                {i.text}
              </li>
            ))}
            {p.highlights.map((h) => (
              <li key={h} className="flex items-start gap-4 border-b border-ink/15 py-5 text-lg text-ink">
                <DrawnTick className="mt-0.5 size-6 shrink-0" />
                {h}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Curriculum outline: titles only */}
      {curriculum.length > 0 && (
        <section aria-labelledby="curr-title" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 id="curr-title" className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
              Curriculum outline
            </h2>
            <p className="mt-2 max-w-2xl text-slate">Lesson titles only. Lessons, quizzes and answers are available to signed-in learners.</p>
            <div className="mt-10 space-y-14">
              {curriculum.map((c) => (
                <div key={c.course.id}>
                  {curriculum.length > 1 && (
                    <h3 className="mb-4 font-display text-2xl font-bold text-primary">
                      {c.course.title} <span className="text-base font-semibold text-slate">· {c.lessonCount} lessons</span>
                    </h3>
                  )}
                  <ol className="grid gap-x-12 md:grid-cols-2">
                    {c.strands.map((s, si) => (
                      <Reveal as="li" key={s.title} delay={(si % 4) * 0.04} className="border-t border-ink/15 py-5">
                        <details className="group" open={curriculum.length === 1 && si < 2}>
                          <summary className="flex cursor-pointer list-none items-baseline gap-3">
                            <span className="font-display text-sm font-bold text-coral-text tabular">{String(si + 1).padStart(2, "0")}</span>
                            <span className="font-display text-xl font-bold text-ink group-hover:text-primary">{s.title}</span>
                            <span className="ml-auto text-sm text-slate">{s.topics.reduce((n, t) => n + t.lessons.length, 0)} lessons</span>
                          </summary>
                          {s.topics.map((t) => (
                            <div key={t.title} className="mt-3 pl-8">
                              <div className="text-sm font-semibold text-ink">{t.title}</div>
                              <ul className="mt-1 space-y-1 text-[15px] text-slate">
                                {t.lessons.map((l) => (
                                  <li key={l} className="flex items-center gap-2">
                                    <PlayCircle className="size-4 text-slate/70" aria-hidden /> {l}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </details>
                      </Reveal>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Who it's for + access terms: two columns, typographic */}
      <section className={cn("py-16 sm:py-20", curriculum.length > 0 ? "bg-primary text-white" : "bg-white")}>
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 md:grid-cols-2">
          <div>
            <h2 className={cn("font-display text-3xl font-extrabold", curriculum.length > 0 ? "text-white" : "text-ink")}>Who it&apos;s for</h2>
            <p className={cn("mt-4 text-lg leading-relaxed", curriculum.length > 0 ? "text-white/85" : "text-slate")}>{FOR_WHOM[p.type]}</p>
          </div>
          <div>
            <h2 className={cn("font-display text-3xl font-extrabold", curriculum.length > 0 ? "text-white" : "text-ink")}>Access terms</h2>
            <ul className={cn("mt-4 space-y-3 text-lg", curriculum.length > 0 ? "text-white/85" : "text-slate")}>
              <li>{accessLabel(p)}.</li>
              {isPlan ? (
                <>
                  <li>Cancel any time; access continues to the end of the paid period.</li>
                  <li>If a payment fails, you get a 7-day grace period before access pauses.</li>
                </>
              ) : (
                <li>Unlocks only what is listed above. Assign it to one child from your parent dashboard.</li>
              )}
              <li>Refunds are handled by our team; refunded items are removed straight away.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Related: inline sentence-style links */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="font-display text-2xl font-bold leading-relaxed text-ink sm:text-3xl">
            You might also like{" "}
            {related.map((r, i) => (
              <span key={r.id}>
                <Link href={`/courses/${r.slug}`} className="text-primary underline decoration-coral decoration-2 underline-offset-4 hover:decoration-primary">
                  {r.title}
                </Link>
                <span className="text-slate"> ({formatGBP(r.pricePence)})</span>
                {i < related.length - 2 ? ", " : i === related.length - 2 ? " or " : "."}
              </span>
            ))}
          </p>
        </div>
      </section>

      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Courses", path: "/courses" },
            { name: p.title, path: `/courses/${p.slug}` },
          ]),
          ...courseLd,
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.title,
            description: p.description,
            brand: { "@type": "Brand", name: siteConfig.name },
            // TODO(OPEN_ITEMS): demo prices — confirm real prices before launch.
            offers: { "@type": "Offer", priceCurrency: "GBP", price: (p.pricePence / 100).toFixed(2), availability: "https://schema.org/InStock" },
          },
        ]}
      />
    </>
  );
}
