import type { Metadata } from "next";
import Link from "next/link";
import { Logo, Scribble } from "@/components/brand";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Parent auth frame: editorial colour field on the left, calm form on the right. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="grain relative hidden overflow-hidden bg-primary text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Link href="/" aria-label={`${siteConfig.name} home`}>
          <Logo mono="white" />
        </Link>
        <div className="relative z-10 max-w-md">
          <p className="font-display text-[2.6rem] font-bold leading-[1.05] tracking-tight">
            Buy what you need.
            <br />
            See exactly how
            <span className="relative inline-block px-1">
              <span className="relative z-10 italic text-sun"> they&apos;re doing.</span>
              <Scribble className="absolute -bottom-2 left-0" color="var(--coral)" />
            </span>
          </p>
          <p className="mt-6 text-lg text-white/75">
            Scores by topic, the revision we&apos;ve set, and a weekly email for you. Nothing for your child but calm, clear maths.
          </p>
        </div>
        <p className="relative z-10 text-sm text-white/60">{siteConfig.pilotLine}</p>
        <svg viewBox="0 0 400 400" className="absolute -bottom-24 -right-24 w-[26rem] opacity-90" aria-hidden>
          <path d="M320 60c60 50 70 160 20 230s-170 90-240 40S10 170 60 100 260 10 320 60z" fill="var(--coral)" />
          <circle cx="300" cy="110" r="46" fill="var(--sun)" />
        </svg>
      </aside>
      <main id="main" className="flex flex-col bg-cream px-5 py-8 sm:px-10 lg:px-16">
        <div className="mb-10 flex items-center justify-between lg:hidden">
          <Link href="/" aria-label={`${siteConfig.name} home`}>
            <Logo />
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">{children}</div>
        <p className="mx-auto mt-10 max-w-md text-center text-xs text-slate">
          Demo prototype: no real emails are sent. Find every message in the{" "}
          <Link href="/demo/outbox" className="font-semibold text-primary underline-offset-2 hover:underline">
            Email Outbox
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
