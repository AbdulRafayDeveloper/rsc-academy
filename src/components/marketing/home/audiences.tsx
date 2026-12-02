import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Avatar, Mascot } from "@/components/brand";
import { buttonVariants } from "@/components/ui/variants";
import { cn } from "@/lib/utils";
import { Annotation, Wave } from "../mockups";
import { Reveal } from "../reveal";
import { MockCountdown, QuizLoop } from "./interactive";

/** Section 5 — For children: full-bleed bright colour field, mascot, big playful type. */
export function ForChildren() {
  return (
    <section aria-labelledby="kids-title" className="relative overflow-hidden bg-sky font-kid">
      <Wave color="var(--white)" flip className="-mt-px" />
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:py-20">
        <div>
          <p className="text-lg font-bold text-ink/80">For children aged 7 to 10</p>
          <h2 id="kids-title" className="mt-2 text-5xl font-bold leading-[1] tracking-tight text-ink sm:text-7xl">
            Big buttons.
            <br />
            Kind words.
            <br />
            <span className="text-white [text-shadow:0_3px_0_rgb(22_22_63/0.25)]">Real progress.</span>
          </h2>
          <p className="mt-6 max-w-lg text-xl leading-relaxed text-ink">
            Children log in with their animal and a 4-digit PIN. No email, no chat, no adverts. Just their lessons, their quizzes and a friendly fox
            called Fenn.
          </p>
          <div className="mt-6 flex items-center gap-2" aria-label="Some of the animal profile pictures children can pick">
            {(["fox", "panda", "owl", "lion", "whale"] as const).map((a, i) => (
              <Avatar key={a} id={a} size={52} ring className={cn(i % 2 ? "rotate-6" : "-rotate-6")} />
            ))}
          </div>
        </div>
        <div className="relative">
          <Mascot mood="happy" className="absolute -left-4 -top-20 z-10 w-28 -rotate-12 sm:-left-10 sm:w-36" />
          <QuizLoop />
        </div>
      </div>
      <Wave color="var(--cream)" />
    </section>
  );
}

/** Section 6 — For parents: one large dashboard on a soft background with three handwritten annotations. */
export function ForParents() {
  const topics = [
    { t: "Number & place value", v: 88, band: "Secure", c: "bg-mint", tc: "text-mint-text" },
    { t: "Algebra", v: 79, band: "Getting there", c: "bg-sky", tc: "text-[#0b5f86]" },
    { t: "Geometry", v: 72, band: "Getting there", c: "bg-sky", tc: "text-[#0b5f86]" },
    { t: "Fractions", v: 41, band: "Needs practice", c: "bg-amber", tc: "text-amber-text" },
  ];
  return (
    <section aria-labelledby="parents-title" className="relative bg-cream py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">For parents</p>
          <h2 id="parents-title" className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Know exactly which topics need work. <span className="text-slate">In plain English.</span>
          </h2>
        </div>

        <div className="relative mt-14 lg:mx-16">
          <Reveal>
            <div
              className="relative rounded-[1.75rem] bg-white p-5 shadow-[var(--shadow-float)] sm:p-8"
              role="img"
              aria-label="Example parent dashboard: Ayaan's scores by topic, with Fractions needing practice and a revision lesson assigned"
            >
              <div className="flex flex-wrap items-center gap-3 border-b border-line pb-5">
                <Avatar id="fox" size={44} />
                <div>
                  <div className="font-display text-lg font-bold text-ink">Ayaan · Year 5</div>
                  <div className="text-sm text-slate">Preparing for the 11+</div>
                </div>
                <div className="ml-auto flex divide-x divide-line text-right">
                  <div className="px-4">
                    <div className="font-display text-2xl font-bold tabular text-ink">74%</div>
                    <div className="text-xs text-slate">Latest mock</div>
                  </div>
                  <div className="px-4">
                    <div className="font-display text-2xl font-bold tabular text-ink">16</div>
                    <div className="text-xs text-slate">Lessons done</div>
                  </div>
                </div>
              </div>
              <div className="grid gap-8 pt-6 md:grid-cols-[1.4fr_1fr]">
                <ul className="space-y-4">
                  {topics.map((t) => (
                    <li key={t.t}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-semibold text-ink">{t.t}</span>
                        <span className={cn("font-bold", t.tc)}>
                          {t.band} · <span className="tabular">{t.v}%</span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 rounded-full bg-lavender">
                        <div className={cn("h-full rounded-full", t.c)} style={{ width: `${t.v}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="space-y-4 border-t border-line pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate">Next step</div>
                    <div className="mt-1 font-semibold text-ink">Fractions made simple (video, 6 min)</div>
                    <div className="text-sm text-slate">+ Revision quiz: Fractions</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate">This week&apos;s email</div>
                    <div className="mt-1 text-sm text-ink">“Ayaan finished 3 lessons and one mock. Fractions is the one to practise.”</div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          <Annotation className="-left-2 -top-10 hidden lg:-left-24 lg:top-24 lg:flex" rotate={-8} arrowClassName="-scale-x-100 rotate-[200deg]">
            scores by topic
          </Annotation>
          <Annotation className="-right-6 top-1/2 hidden lg:-right-28 lg:flex" rotate={6} arrowClassName="rotate-[150deg]">
            weak topic → revision
          </Annotation>
          <Annotation className="-bottom-14 right-10 hidden lg:flex" rotate={-3} arrowClassName="rotate-[250deg]">
            progress per child
          </Annotation>
        </div>

        <ul className="mt-16 grid gap-6 text-slate sm:grid-cols-3 lg:hidden">
          <li>
            <strong className="text-ink">Scores by topic:</strong> see strengths and wobbles at a glance.
          </li>
          <li>
            <strong className="text-ink">Weak topic → revision:</strong> under 60% gets a lesson and quiz.
          </li>
          <li>
            <strong className="text-ink">Progress per child:</strong> lessons done and scores, visible to you only.
          </li>
        </ul>
      </div>
    </section>
  );
}

/** Section 7 — Dark indigo band, large countdown numeral, a three-line story. */
export function MocksBand() {
  return (
    <section aria-labelledby="mocks-title" className="relative overflow-hidden bg-ink py-20 text-white sm:py-28">
      <div className="absolute -left-20 top-0 h-full w-[60%] bg-[radial-gradient(ellipse_at_left,rgb(61_59_190/0.55),transparent_65%)]" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <MockCountdown />
        <div>
          <h2 id="mocks-title" className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            11+ mocks that survive Wi-Fi drops.
          </h2>
          <ol className="mt-6 space-y-4 text-lg text-white/85">
            <li>
              <span className="mr-2 font-display font-bold text-sun">i.</span>The timer runs to a fixed finishing time, just like the real exam.
            </li>
            <li>
              <span className="mr-2 font-display font-bold text-sun">ii.</span>Every answer saves the moment it&apos;s chosen, even offline.
            </li>
            <li>
              <span className="mr-2 font-display font-bold text-sun">iii.</span>Refresh, lose signal, come back: pick up exactly where you left off.
            </li>
          </ol>
          <Link href="/courses/11-plus-mock-test-pack" className={cn(buttonVariants({ variant: "coral", size: "lg" }), "mt-8")}>
            See the mock pack <ArrowRight className="size-5" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
