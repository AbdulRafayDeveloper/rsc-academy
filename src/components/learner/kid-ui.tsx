"use client";
/** Small shared pieces for the Learner Portal. */
import * as React from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { Mascot } from "@/components/brand";
import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";

export function Stars({ count, size = 28, className, label = true }: { count: 1 | 2 | 3; size?: number; className?: string; label?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)} role="img" aria-label={label ? `${count} out of 3 stars` : undefined}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          aria-hidden
          style={{ width: size, height: size }}
          className={cn(i <= count ? "fill-sun text-[#e0a800]" : "fill-[#e8e7f3] text-[#d6d5e6]")}
        />
      ))}
    </span>
  );
}

export function KidLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label={label}>
      <Skeleton className="h-12 w-72 rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-[2rem]" />
      <Skeleton className="h-24 w-full rounded-[2rem]" />
      <span className="sr-only">{label}…</span>
    </div>
  );
}

export function KidError({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const forbidden = (error as Error & { code?: string }).code === "forbidden" || (error as Error & { code?: string }).code === "not_found";
  return (
    <div role="alert" className="flex flex-col items-center py-12 text-center">
      <Mascot mood="think" className="w-32" />
      <h1 className="mt-3 text-3xl font-bold text-ink">{forbidden ? "This one isn't for you" : "Oops! Something got stuck"}</h1>
      <p className="mt-2 max-w-md text-lg text-slate">{forbidden ? "You can only open your own learning. Let's go back to yours!" : error.message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {onRetry && !forbidden && (
          <button onClick={onRetry} className="min-h-14 rounded-3xl bg-white px-8 text-xl font-bold text-primary shadow-[var(--shadow-lift)]">
            Try again
          </button>
        )}
        <KidLink href="/learn">Back to my learning</KidLink>
      </div>
    </div>
  );
}

export function KidLink({
  href,
  children,
  tone = "primary",
  className,
}: {
  href: string;
  children: React.ReactNode;
  tone?: "primary" | "white" | "coral" | "mint";
  className?: string;
}) {
  const tones = {
    primary: "bg-primary text-white shadow-[0_5px_0_0_#2a289a] hover:bg-primary-hover",
    white: "bg-white text-primary shadow-[0_5px_0_0_#dcdbf0]",
    coral: "bg-coral text-ink shadow-[0_5px_0_0_#d9573a]",
    mint: "bg-mint text-ink shadow-[0_5px_0_0_#169a6d]",
  }[tone];
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-14 items-center justify-center gap-2 rounded-3xl px-7 text-xl font-bold transition-all active:translate-y-1 active:shadow-none",
        tones,
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function KidButton({
  children,
  tone = "primary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "white" | "coral" | "mint" }) {
  const tones = {
    primary: "bg-primary text-white shadow-[0_5px_0_0_#2a289a] hover:bg-primary-hover",
    white: "bg-white text-primary shadow-[0_5px_0_0_#dcdbf0]",
    coral: "bg-coral text-ink shadow-[0_5px_0_0_#d9573a]",
    mint: "bg-mint text-ink shadow-[0_5px_0_0_#169a6d]",
  }[tone];
  return (
    <button
      className={cn(
        "inline-flex min-h-14 items-center justify-center gap-2 rounded-3xl px-7 text-xl font-bold transition-all active:translate-y-1 active:shadow-none disabled:pointer-events-none disabled:opacity-50",
        tones,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Subtle confetti burst. CSS animations are switched off under prefers-reduced-motion (globals.css). */
export function Confetti({ show }: { show: boolean }) {
  const pieces = React.useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 7) * 0.06,
        rot: (i * 47) % 360,
        colour: ["var(--sun)", "var(--coral)", "var(--mint)", "var(--sky)", "var(--primary)"][i % 5],
        drift: ((i % 5) - 2) * 18,
      })),
    [],
  );
  if (!show) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[80] overflow-hidden motion-reduce:hidden">
      <style>{`@keyframes rsc-fall{0%{transform:translate(0,-10vh) rotate(0)}100%{transform:translate(var(--drift),100vh) rotate(540deg);opacity:.2}}`}</style>
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block h-3 w-2 rounded-sm"
          style={
            {
              left: `${p.left}%`,
              background: p.colour,
              transform: `rotate(${p.rot}deg)`,
              animation: `rsc-fall 1.6s ${p.delay}s ease-in forwards`,
              "--drift": `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Kind words by score: never discouraging. */
export function kindWords(pct: number): { title: string; body: string } {
  if (pct >= 90) return { title: "Amazing work!", body: "You really know this. Brilliant thinking!" };
  if (pct >= 75) return { title: "Great job!", body: "You're doing really well. Keep it up!" };
  if (pct >= 50) return { title: "Good effort!", body: "You're getting there. A little more practice will help it click." };
  return { title: "Well done for trying!", body: "Every try makes your brain stronger. Let's practise together." };
}

/** Topic band in child language, with icon + text (never colour alone). */
export function KidTopicBand({ pct }: { pct: number }) {
  const band = pct >= 80 ? 0 : pct >= 60 ? 1 : 2;
  const cfg = [
    { label: "Super strong!", cls: "bg-mint-soft text-mint-text", icon: "★" },
    { label: "Getting there", cls: "bg-sky-soft text-[#0b5f86]", icon: "↗" },
    { label: "Let's practise", cls: "bg-amber-soft text-amber-text", icon: "✎" },
  ][band];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base font-bold", cfg.cls)}>
      <span aria-hidden>{cfg.icon}</span>
      {cfg.label}
    </span>
  );
}

export const courseTint: Record<string, { bg: string; soft: string; text: string }> = {
  sky: { bg: "bg-sky", soft: "bg-sky-soft", text: "text-[#0b5f86]" },
  coral: { bg: "bg-coral", soft: "bg-coral-soft", text: "text-[#9a3412]" },
  mint: { bg: "bg-mint", soft: "bg-mint-soft", text: "text-mint-text" },
  sun: { bg: "bg-sun", soft: "bg-sun-soft", text: "text-amber-text" },
  primary: { bg: "bg-primary", soft: "bg-primary-soft", text: "text-primary" },
};
