import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DrawnTick, Mascot, Scribble } from "@/components/brand";
import { buttonVariants } from "@/components/ui/variants";
import { JsonLd, breadcrumbLd } from "@/components/marketing/json-ld";
import { Blob } from "@/components/marketing/mockups";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "About Us: From UK Tutoring Centres to Learning at Home",
  description: `${siteConfig.name} is the online maths academy from ${siteConfig.parentBrand}, a UK tutoring brand. Founder-led, teacher-approved KS2 and 11+ maths.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      {/* 1. Opening: a pull-quote style statement, left aligned with a coral field bleeding right */}
      <section className="relative overflow-hidden pb-20 pt-12 sm:pt-20">
        <div className="absolute right-0 top-0 hidden h-full w-[38%] rounded-bl-[6rem] bg-coral lg:block" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">About us</p>
            <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1] tracking-tight text-ink sm:text-7xl">
              Built by a tutor who ran out of{" "}
              <span className="relative inline-block italic">
                evenings
                <Scribble className="absolute -bottom-2 left-0" />
              </span>
              .
            </h1>
          </div>
          <div className="relative flex items-end justify-center lg:justify-end">
            <Mascot mood="happy" className="w-44 lg:w-56" />
          </div>
        </div>
      </section>

      {/* 2. Founder story: long-form, narrow column with a drop cap */}
      <section aria-labelledby="story" className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-2xl px-5">
          <h2 id="story" className="font-display text-3xl font-extrabold text-ink">
            The story so far
          </h2>
          <div className="mt-6 space-y-5 text-lg leading-relaxed text-ink/85">
            <p className="first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:font-extrabold first-letter:leading-[0.85] first-letter:text-primary">
              {siteConfig.parentBrand} began in physical tutoring centres, with our founder, Shola, teaching and running most sessions herself.
              Families loved the results. But there were only so many hours in a week, and only so many children who could fit in a room.
            </p>
            <p className="rounded-sm border-l-4 border-sun bg-sun-soft/60 px-4 py-3 text-base text-amber-text">
              [Placeholder for Shola&apos;s own words: how she started, what she noticed about the children she taught, and why she wanted to bring
              it online. To be supplied by the founder before launch.]
            </p>
            <p>
              Parents told us the same things again and again. They wanted to buy just the part they needed, not a whole box of everything. They
              wanted to know how their child was really doing, topic by topic. And they wanted marking that didn&apos;t take until the weekend.
            </p>
            <p>
              {siteConfig.name} is our answer: the same founder-led teaching, available at home, marked in seconds, with every lesson and question
              checked by a second teacher before it goes live.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Mission: three big words across the page */}
      <section aria-labelledby="mission" className="relative overflow-hidden bg-primary py-20 text-white">
        <Blob variant={3} color="var(--sun)" className="absolute -bottom-20 -left-20 w-72 opacity-25" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <h2 id="mission" className="text-sm font-bold uppercase tracking-[0.2em] text-sun">
            Our mission
          </h2>
          <p className="mt-6 font-display text-4xl font-extrabold leading-tight sm:text-6xl">
            Clear for parents. <span className="text-sun">Calm for children.</span> Honest about results.
          </p>
        </div>
      </section>

      {/* 4. How we work: a ruled two-column list */}
      <section aria-labelledby="how" className="py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_2fr]">
          <h2 id="how" className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            How we work
          </h2>
          <dl className="grid gap-x-12 sm:grid-cols-2">
            {[
              ["Teacher-written", "Every lesson and question is written by a teacher, following the UK National Curriculum for KS2."],
              ["Checked twice", "Nothing goes live until a second person has approved it. A writer can never publish their own work."],
              ["Versioned", "If we fix an answer, it becomes a new version. Old results keep the answer key they were marked with."],
              ["Objective only", "Single choice, multiple choice and number answers. No AI marking, no guesswork."],
            ].map(([t, d]) => (
              <div key={t} className="border-t border-ink/15 py-6">
                <dt className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                  <DrawnTick className="size-6" /> {t}
                </dt>
                <dd className="mt-2 text-slate">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 5. Safety + what's coming: sticker-style notes */}
      <section aria-labelledby="coming" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
          <h2 id="coming" className="font-display text-3xl font-extrabold text-ink">
            What&apos;s coming
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate">
            We are starting with maths for Years 3 to 5 and the 11+. After the pilot, we plan to add English and other subjects, and the option to
            book private sessions with Shola. We will tell you when they are ready, not before.
          </p>
          <p className="mt-6 inline-block -rotate-2 rounded-md bg-sun px-4 py-2 font-display font-bold text-ink">{siteConfig.pilotLine}</p>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 sm:px-8">
          <p className="font-display text-3xl font-extrabold text-ink">Questions about us?</p>
          <Link href="/contact" className={buttonVariants({ size: "lg" })}>
            Get in touch <ArrowRight className="size-5" aria-hidden />
          </Link>
        </div>
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "About", path: "/about" }])} />
    </>
  );
}
