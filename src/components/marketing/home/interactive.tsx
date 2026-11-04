"use client";
import * as React from "react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import { Star, Check, WifiOff } from "lucide-react";
import { Mascot } from "@/components/brand";
import { cn } from "@/lib/utils";

/** Looping mini demo: a quiz answer is tapped, a star appears. (Section 5) */
export function QuizLoop() {
  const reduce = useReducedMotion();
  const [step, setPhase] = React.useState(0); // 0 idle, 1 tapped, 2 star
  const phase = reduce ? 2 : step;
  React.useEffect(() => {
    if (reduce) return;
    const seq = [1400, 900, 2200];
    let i = 0;
    let t: ReturnType<typeof setTimeout>;
    const step = () => {
      i = (i + 1) % 3;
      setPhase(i);
      t = setTimeout(step, seq[i]);
    };
    t = setTimeout(step, seq[0]);
    return () => clearTimeout(t);
  }, [reduce]);

  const opts = ["12", "15", "18", "21"];
  return (
    <div className="relative mx-auto w-full max-w-sm font-kid" aria-label="Animated example: a child taps the answer 15 and earns a star" role="img">
      <div className="rounded-[2rem] bg-white p-5 shadow-[var(--shadow-float)]">
        <p className="text-sm font-bold uppercase tracking-wider text-slate">Question 2 of 5</p>
        <p className="mt-1 text-2xl font-bold text-ink">3 × 5 = ?</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {opts.map((o) => {
            const chosen = o === "15" && phase >= 1;
            return (
              <div
                key={o}
                className={cn(
                  "flex h-16 items-center justify-center rounded-2xl text-2xl font-bold tabular transition-all duration-300",
                  chosen ? "scale-[1.03] bg-mint text-white ring-4 ring-mint/30" : "bg-sky-soft text-ink",
                )}
              >
                {chosen ? <Check className="mr-1 size-6" aria-hidden /> : null}
                {o}
              </div>
            );
          })}
        </div>
      </div>
      <AnimatePresence>
        {phase === 2 && (
          <motion.div
            initial={reduce ? false : { scale: 0.3, opacity: 0, rotate: -30 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="absolute -right-5 -top-6 flex size-20 items-center justify-center rounded-full bg-sun shadow-[var(--shadow-lift)]"
          >
            <Star className="size-10 fill-white text-white" aria-hidden />
          </motion.div>
        )}
      </AnimatePresence>
      <p className="mt-4 text-center text-lg font-semibold text-ink">{phase === 2 ? "Brilliant! That's right." : " "}</p>
    </div>
  );
}

/** Large calm countdown + "Saved" pulse for the mocks band. (Section 7) */
export function MockCountdown() {
  const reduce = useReducedMotion();
  const [secs, setSecs] = React.useState(44 * 60 + 59);
  const [saved, setSaved] = React.useState(true);
  const [offline, setOffline] = React.useState(false);
  React.useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => {
      setSecs((s) => (s <= 40 * 60 ? 44 * 60 + 59 : s - 1));
    }, 1000);
    const s = setInterval(() => {
      setSaved(false);
      setTimeout(() => setSaved(true), 700);
    }, 4000);
    const o = setInterval(() => setOffline((v) => !v), 7000);
    return () => {
      clearInterval(t);
      clearInterval(s);
      clearInterval(o);
    };
  }, [reduce]);
  const mm = Math.floor(secs / 60).toString().padStart(2, "0");
  const ss = (secs % 60).toString().padStart(2, "0");
  return (
    <div className="relative">
      <div className="font-display text-[5.5rem] font-extrabold leading-none text-white tabular sm:text-[9rem] lg:text-[11rem]" aria-hidden>
        {mm}
        <span className="text-sun">:</span>
        {ss}
      </div>
      <span className="sr-only">Example timer showing about 45 minutes remaining</span>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold" aria-hidden>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors", saved ? "bg-mint text-ink" : "bg-white/15 text-white")}>
          <Check className="size-4" /> {saved ? "Saved" : "Saving…"}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-opacity duration-500",
            offline ? "bg-coral text-ink opacity-100" : "opacity-0",
          )}
        >
          <WifiOff className="size-4" /> Offline: answers kept on this device
        </span>
      </div>
    </div>
  );
}

/** Peeking mascot with a little wave (Section 11). */
export function WavingMascot({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { y: 60 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true }}
      transition={{ type: "spring", stiffness: 120, damping: 16 }}
      aria-hidden
    >
      <Mascot mood="wave" className="w-36 sm:w-44" />
    </motion.div>
  );
}
