import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Scribble } from "@/components/brand";
import { buttonVariants } from "@/components/ui/variants";
import { siteConfig } from "@/config/site";
import { Annotation, Blob, PhoneMockup, TabletMockup } from "../mockups";
import { Float, Reveal } from "../reveal";

/** Section 1 — editorial headline in mixed sizes + layered device composition. */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden pb-20 pt-6 sm:pb-28 lg:pt-10">
      <Blob variant={1} color="var(--coral)" className="absolute -right-40 -top-24 -z-10 w-[34rem] opacity-90 sm:-right-24 lg:w-[44rem]" />
      <Blob variant={3} color="var(--sun)" className="absolute -bottom-40 right-[28%] -z-10 hidden w-80 opacity-70 lg:block" />
      <div className="grain absolute inset-0 -z-10 opacity-60" aria-hidden />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-6">
        <div className="relative">
          <Reveal>
            <p className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <span className="inline-block size-2 rounded-full bg-mint" aria-hidden />
              {siteConfig.fullName}
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="font-display font-extrabold leading-[0.95] tracking-tight text-ink">
              <span className="block text-[2.6rem] sm:text-6xl lg:text-[4.4rem]">Maths that</span>
              <span className="relative inline-block text-[3.4rem] text-primary sm:text-7xl lg:text-[5.6rem]">
                clicks
                <Scribble className="absolute -bottom-2 left-0 h-4 sm:h-5" />
              </span>
              <span className="block text-[2.2rem] font-bold italic text-ink sm:text-5xl lg:text-[3.6rem]">at home.</span>
            </h1>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate sm:text-xl">
              {siteConfig.description}
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate">
              Short video lessons, auto-marked quizzes and courses such as <strong className="font-semibold text-ink">11+ Preparation</strong>,
              with a clear topic-by-topic view for parents. Buy just one workbook or the whole year.
            </p>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/pricing" className={buttonVariants({ size: "lg" })}>
                See plans <ArrowRight className="size-5" aria-hidden />
              </Link>
              <Link href="/how-it-works" className="group inline-flex h-13 items-center gap-2 px-3 font-semibold text-ink">
                <span className="border-b-2 border-coral pb-0.5 transition-colors group-hover:border-primary group-hover:text-primary">
                  How it works
                </span>
              </Link>
            </div>
            <p className="mt-6 text-sm text-slate">{siteConfig.pilotLine}.</p>
          </Reveal>
        </div>

        {/* Layered composition */}
        <div className="relative mx-auto w-full max-w-[34rem] pb-10 pt-6 sm:pt-10 lg:max-w-none">
          <Float amount={8} duration={7}>
            <div className="w-[86%] -rotate-[5deg]">
              <TabletMockup />
            </div>
          </Float>
          <Float amount={12} duration={6} className="absolute -bottom-2 right-0 w-[34%] sm:right-2">
            <div className="rotate-[7deg]">
              <PhoneMockup />
            </div>
          </Float>
          <Annotation className="-top-2 right-[18%] hidden sm:flex" rotate={-6} arrowClassName="rotate-[60deg]">
            marked in seconds
          </Annotation>
          <div
            className="absolute -left-2 bottom-16 hidden rotate-[-8deg] rounded-md bg-sun px-3 py-1.5 font-display text-sm font-bold text-ink shadow-[var(--shadow-lift)] sm:block"
            aria-hidden
          >
            no ads · no chat
          </div>
        </div>
      </div>
    </section>
  );
}
