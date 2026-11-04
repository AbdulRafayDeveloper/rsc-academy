import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Avatar, Mascot, Scribble } from "@/components/brand";
import { buttonVariants } from "@/components/ui/variants";
import { JsonLd, breadcrumbLd } from "@/components/marketing/json-ld";
import { Annotation, Blob, PhoneMockup, TabletMockup, Wave } from "@/components/marketing/mockups";
import { Reveal } from "@/components/marketing/reveal";

export const metadata: Metadata = {
  title: "How It Works: Online KS2 & 11+ Maths at Home",
  description:
    "See how parents buy, children learn with short video lessons and auto-marked quizzes, and parents track progress by topic. Timed 11+ mocks with autosave.",
  alternates: { canonical: "/how-it-works" },
};

export default function HowItWorksPage() {
  return (
    <>
      {/* 1. Intro: centred oversized headline */}
      <section className="relative overflow-hidden pb-16 pt-12 text-center sm:pt-20">
        <Blob variant={2} color="var(--sky)" className="absolute -left-40 top-10 w-80 opacity-30" />
        <div className="relative mx-auto max-w-4xl px-5">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">How it works</p>
          <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1] tracking-tight text-ink sm:text-7xl">
            You buy. They learn.{" "}
            <span className="relative inline-block italic text-coral-text">
              We mark.
              <Scribble className="absolute -bottom-2 left-0" color="var(--primary)" />
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate">
            One flow, four steps. Here is what happens from the moment you sign up to the moment you see your child&apos;s first topic breakdown.
          </p>
        </div>
      </section>

      {/* 2. Step 1: big numeral left, text right */}
      <section aria-labelledby="s1" className="bg-white py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 lg:grid-cols-[auto_1fr] lg:gap-16">
          <span className="font-display text-[9rem] font-extrabold leading-none text-primary sm:text-[13rem]" aria-hidden>
            1
          </span>
          <Reveal className="self-center">
            <h2 id="s1" className="font-display text-4xl font-extrabold text-ink">
              Parent signs up and buys
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-slate">
              Create your account and confirm your email. Then choose: one workbook, a mock pack, a course, a bundle or a plan. Checkout is handled by
              Stripe (card details never touch our servers). Access unlocks the moment payment is confirmed, and your receipt arrives by email.
            </p>
            <p className="mt-4 max-w-2xl text-lg text-slate">
              Add your children with just a nickname, year group and an animal picture, set a 4-digit PIN, and assign what you bought.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 3. Step 2: full-bleed sky field with tablet */}
      <section aria-labelledby="s2" className="relative bg-sky-soft">
        <Wave color="var(--white)" flip />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2">
          <div className="relative order-2 lg:order-1">
            <div className="mx-auto max-w-md -rotate-3">
              <TabletMockup />
            </div>
            <Annotation className="-bottom-10 left-6 hidden sm:flex" rotate={4} arrowClassName="-rotate-[100deg]">
              one question per screen
            </Annotation>
          </div>
          <div className="order-1 lg:order-2">
            <span className="font-display text-7xl font-extrabold text-coral-text" aria-hidden>
              2
            </span>
            <h2 id="s2" className="mt-2 font-display text-4xl font-extrabold text-ink">
              Child learns at home
            </h2>
            <p className="mt-4 text-lg text-ink/80">
              Children tap their animal and type their PIN. They only see what has been assigned to them: short video lessons with captions and
              transcripts, printable workbooks, topic quizzes and timed mocks. No prices, no chat, no adverts, no links away.
            </p>
            <div className="mt-6 flex gap-2">
              {(["fox", "panda", "owl", "turtle"] as const).map((a) => (
                <Avatar key={a} id={a} size={48} ring />
              ))}
            </div>
          </div>
        </div>
        <Wave color="var(--cream)" />
      </section>

      {/* 4. Step 3: centred narrow text with a marking illustration */}
      <section aria-labelledby="s3" className="py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <span className="font-display text-7xl font-extrabold text-mint-text" aria-hidden>
            3
          </span>
          <h2 id="s3" className="mt-2 font-display text-4xl font-extrabold text-ink">
            Every answer is marked instantly
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate">
            Answers are checked against an answer key written by a teacher and approved by a second person. Number answers accept sensible formats
            like “1,000” or “1000”. Children see stars, a percentage and kind words. If a topic scores under 60%, a revision lesson and quiz are
            added automatically.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 font-display text-2xl font-bold">
            <span className="text-mint-text">Secure ≥ 80%</span>
            <span className="text-[#0b5f86]">Getting there 60–79%</span>
            <span className="text-amber-text">Needs practice &lt; 60%</span>
          </div>
        </div>
      </section>

      {/* 5. Step 4: split, phone right on a coral blob */}
      <section aria-labelledby="s4" className="relative overflow-hidden bg-white py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <span className="font-display text-7xl font-extrabold text-sun" aria-hidden>
              4
            </span>
            <h2 id="s4" className="mt-2 font-display text-4xl font-extrabold text-ink">
              You see exactly where they are
            </h2>
            <p className="mt-4 max-w-xl text-lg text-slate">
              Your dashboard shows each child separately: latest scores, lessons completed, mock history with a trend line, scores by topic, and the
              revision we have set. Every Sunday, an optional email summary arrives. It is sent to you only, never to your child.
            </p>
          </div>
          <div className="relative mx-auto w-56">
            <Blob variant={1} color="var(--coral-soft)" className="absolute -inset-16 h-[calc(100%+8rem)] w-[calc(100%+8rem)]" />
            <div className="relative rotate-3">
              <PhoneMockup />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Mocks: dark band, three-column timeline of a mock */}
      <section aria-labelledby="mock-flow" className="bg-ink py-16 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h2 id="mock-flow" className="max-w-2xl font-display text-4xl font-extrabold">
            Inside a timed 11+ mock
          </h2>
          <ol className="mt-12 grid gap-10 border-t border-white/20 pt-10 md:grid-cols-4">
            {[
              ["Start", "A fixed finishing time is set the moment the mock begins."],
              ["Answer", "Each answer saves straight away, with a calm “Saved” tick."],
              ["Wi-Fi drops?", "Answers stay on the device; the timer keeps running; resume on reconnect."],
              ["Finish", "Submit, or it submits itself at time up. Results by topic appear instantly."],
            ].map(([t, d], i) => (
              <li key={t}>
                <span className="font-display text-sm font-bold text-sun tabular">0{i + 1}</span>
                <h3 className="mt-1 font-display text-2xl font-bold">{t}</h3>
                <p className="mt-2 text-white/75">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. CTA: mascot left, line right */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 px-5 sm:flex-row sm:px-8">
          <Mascot mood="wave" className="w-36 shrink-0" />
          <div>
            <p className="font-display text-3xl font-extrabold text-ink sm:text-4xl">Want to see it for yourself?</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/sample-lesson" className={buttonVariants({ size: "lg" })}>
                Try a sample lesson <ArrowRight className="size-5" aria-hidden />
              </Link>
              <Link href="/pricing" className={buttonVariants({ variant: "outline", size: "lg" })}>
                See prices
              </Link>
            </div>
          </div>
        </div>
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "How it works", path: "/how-it-works" }])} />
    </>
  );
}
