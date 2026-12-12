"use client";
/**
 * Child login pieces shared by /kids and /who-is-learning (M3.2, M3.4):
 * a Netflix-style profile picker and a big on-screen PIN pad (also keyboard operable).
 */
import * as React from "react";
import { Delete, Lock, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Avatar, Mascot } from "@/components/brand";
import { cn } from "@/lib/utils";
import type { ChildLoginResult, PublicChildDto } from "@/services/public/auth/auth.types";

const TILE_TINTS = ["bg-sky-soft", "bg-coral-soft", "bg-mint-soft", "bg-sun-soft", "bg-primary-soft"];
const TILT = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "rotate-0"];

export function ProfilePicker({
  profiles,
  onPick,
  extra,
}: {
  profiles: PublicChildDto[];
  onPick: (c: PublicChildDto) => void;
  extra?: React.ReactNode;
}) {
  return (
    <ul className="flex flex-wrap items-start justify-center gap-x-6 gap-y-8 sm:gap-x-10" aria-label="Choose your profile">
      {profiles.map((c, i) => (
        <li key={c.id}>
          <button
            onClick={() => onPick(c)}
            className="group flex w-32 flex-col items-center gap-3 rounded-[2rem] p-2 transition-transform hover:-translate-y-1 focus-visible:-translate-y-1 sm:w-40"
            aria-label={`${c.nickname}${c.locked ? " (locked, ask your grown-up)" : ""}`}
          >
            <span
              className={cn(
                "relative grid size-28 place-items-center rounded-[38%_62%_55%_45%/52%_40%_60%_48%] transition-transform group-hover:scale-105 sm:size-36",
                TILE_TINTS[i % TILE_TINTS.length],
                TILT[i % TILT.length],
              )}
            >
              <Avatar id={c.avatarId} size={104} className="sm:size-[128px]" />
              {c.locked && (
                <span className="absolute -right-1 -top-1 grid size-10 place-items-center rounded-full bg-ink text-white shadow-lg">
                  <Lock className="size-5" aria-hidden />
                </span>
              )}
            </span>
            <span className="font-kid text-2xl font-bold text-ink">{c.nickname}</span>
          </button>
        </li>
      ))}
      {extra}
    </ul>
  );
}

export function PinPad({
  child,
  onSubmit,
  onBack,
  onSuccess,
}: {
  child: PublicChildDto;
  onSubmit: (pin: string) => Promise<ChildLoginResult>;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const [pin, setPinState] = React.useState("");
  const pinRef = React.useRef("");
  const setPin = React.useCallback((v: string | ((p: string) => string)) => {
    const next = typeof v === "function" ? v(pinRef.current) : v;
    pinRef.current = next;
    setPinState(next);
  }, []);
  const [busy, setBusy] = React.useState(false);
  const [shake, setShake] = React.useState(false);
  const [msg, setMsg] = React.useState<string>();
  const [locked, setLocked] = React.useState(child.locked);

  const submit = React.useCallback(
    async (value: string) => {
      setBusy(true);
      try {
        const r = await onSubmit(value);
        if (r.ok) {
          setMsg("Hooray! Let's go!");
          onSuccess();
          return;
        }
        setPin("");
        if (r.locked) {
          setLocked(true);
          return;
        }
        setShake(true);
        setTimeout(() => setShake(false), 450);
        setMsg(
          r.attemptsLeft === 1
            ? "Oops, not quite. Have a think. You have 1 more try before we ask a grown-up."
            : `Oops, not quite! Try again. (${r.attemptsLeft} tries left)`,
        );
      } catch (error) {
        // Not a wrong PIN: the connection failed or there were too many tries from this device.
        setPin("");
        toast.error((error as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [onSubmit, onSuccess, setPin],
  );

  const press = React.useCallback(
    (d: string) => {
      if (busy || locked) return;
      const p = pinRef.current;
      if (p.length >= 4) return;
      const next = p + d;
      setPin(next);
      if (next.length === 4) void submit(next);
    },
    [busy, locked, submit, setPin],
  );

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") setPin((p) => p.slice(0, -1));
      else if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, onBack, setPin]);

  if (locked) {
    return (
      <div className="flex flex-col items-center text-center font-kid">
        <Mascot mood="think" className="w-32" />
        <h2 className="mt-3 text-3xl font-bold text-ink">Ask your grown-up to unlock</h2>
        <p className="mt-2 max-w-sm text-lg text-slate">
          {child.nickname}&apos;s profile is taking a little rest after too many tries. Your grown-up can unlock it from their
          dashboard.
        </p>
        <button onClick={onBack} className="mt-6 flex min-h-14 items-center gap-2 rounded-3xl bg-white px-8 text-xl font-bold text-primary shadow-[var(--shadow-lift)]">
          <ArrowLeft className="size-5" aria-hidden /> Back
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center font-kid">
      <button onClick={onBack} className="mb-4 flex min-h-12 items-center gap-2 self-start rounded-2xl px-3 text-lg font-semibold text-slate hover:text-ink">
        <ArrowLeft className="size-5" aria-hidden /> Not {child.nickname}?
      </button>
      <Avatar id={child.avatarId} size={96} ring />
      <h2 className="mt-3 text-3xl font-bold text-ink">Hi {child.nickname}! Type your secret PIN</h2>
      <div className={cn("mt-5 flex gap-4", shake && "animate-shake")} aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "size-6 rounded-full border-[3px] border-primary transition-colors",
              i < pin.length ? "bg-primary" : "bg-white",
            )}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {pin.length} of 4 digits entered
      </p>
      <p role="status" aria-live="polite" className="mt-3 min-h-7 max-w-sm text-center text-lg font-semibold text-amber-text">
        {msg}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:gap-4" role="group" aria-label="Number pad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <PadKey key={d} onClick={() => press(d)} disabled={busy}>
            {d}
          </PadKey>
        ))}
        <span />
        <PadKey onClick={() => press("0")} disabled={busy}>
          0
        </PadKey>
        <PadKey onClick={() => setPin((p) => p.slice(0, -1))} disabled={busy || pin.length === 0} label="Delete last digit">
          <Delete className="size-7" aria-hidden />
        </PadKey>
      </div>
    </div>
  );
}

function PadKey({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid size-20 place-items-center rounded-[1.75rem] bg-white text-3xl font-bold text-ink shadow-[0_4px_0_0_#dcdbf0] transition-all hover:bg-primary-soft active:translate-y-1 active:shadow-none disabled:opacity-40 sm:size-24"
    >
      {children}
    </button>
  );
}
