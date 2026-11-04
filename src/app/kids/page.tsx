"use client";
/**
 * Kids login (M3.2 option 2): family code once (remembered on this device) → tap avatar → PIN.
 */
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Home } from "lucide-react";
import { Logo, Mascot } from "@/components/brand";
import { PinPad, ProfilePicker } from "@/components/learner/pin-login";
import { Skeleton } from "@/components/ui";
import { useHydrated, useSession } from "@/lib/hooks";
import {
  childPinLogin,
  childrenForFamily,
  forgetFamilyCode,
  lookupFamily,
  parentIdForFamilyCode,
  rememberedFamilyCode,
  type PublicChild,
} from "@/lib/services/auth";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/lib/demo-db/store";

export default function KidsLoginPage() {
  const hydrated = useHydrated();
  const session = useSession();
  const router = useRouter();
  // undefined = use the code remembered on this device; null = cleared by the user
  const [chosenCode, setChosenCode] = React.useState<string | null | undefined>(undefined);
  const [input, setInput] = React.useState("");
  const [picked, setPicked] = React.useState<PublicChild | null>(null);
  const [error, setError] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  const ready = hydrated;
  const remembered = React.useMemo(() => (hydrated ? rememberedFamilyCode() : null), [hydrated]);
  const activeCode = chosenCode === undefined ? remembered : chosenCode;
  const parentId = hydrated && activeCode ? parentIdForFamilyCode(activeCode) : null;
  const code = activeCode ?? input;

  const allChildren = useDemoStore((s) => s.db.children);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const profiles = React.useMemo(() => (parentId && hydrated ? childrenForFamily(parentId) : []), [parentId, hydrated, allChildren]);
  // keep the picked profile's lock state fresh
  const current = picked ? (profiles.find((p) => p.id === picked.id) ?? picked) : null;

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const r = await lookupFamily(input);
      setChosenCode(r.familyCode);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const changeCode = () => {
    forgetFamilyCode();
    setChosenCode(null);
    setPicked(null);
    setInput("");
  };

  return (
    <main id="main" className="relative flex min-h-dvh flex-col overflow-hidden bg-[#eaf7ff] font-kid">
      {/* soft organic shapes */}
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-[45%_55%_60%_40%] bg-sun/40" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-20 size-[26rem] rounded-[60%_40%_45%_55%] bg-coral/25" />
      <div aria-hidden className="pointer-events-none absolute bottom-24 left-10 size-24 rounded-full bg-mint/30" />

      <header className="relative z-10 flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8">
        <Link href="/" aria-label="Back to the website">
          <Logo />
        </Link>
        {session.kind === "child" && (
          <Link href="/learn" className="flex min-h-12 items-center gap-2 rounded-2xl bg-white px-4 text-lg font-bold text-primary shadow-[var(--shadow-lift)]">
            <Home className="size-5" aria-hidden /> My learning
          </Link>
        )}
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-10">
        {!ready ? (
          <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading">
            <Skeleton className="size-32 rounded-full" />
            <Skeleton className="h-8 w-64" />
          </div>
        ) : !parentId ? (
          <div className="flex w-full max-w-md flex-col items-center text-center">
            <Mascot mood="wave" className="w-36" />
            <h1 className="mt-3 text-4xl font-bold text-ink sm:text-5xl">Ready to learn?</h1>
            <p className="mt-3 text-xl text-slate">Ask your grown-up for your family code. You only need it once on this device.</p>
            <form onSubmit={submitCode} className="mt-8 flex w-full flex-col gap-3">
              <label htmlFor="family-code" className="text-left text-lg font-bold text-ink">
                Family code
              </label>
              <input
                id="family-code"
                value={input}
                onChange={(e) => setInput(e.target.value.toUpperCase())}
                placeholder="FAM-1234"
                autoComplete="off"
                autoCapitalize="characters"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "family-code-error" : "family-code-hint"}
                className="h-16 w-full rounded-3xl border-[3px] border-white bg-white px-6 text-center text-3xl font-bold uppercase tracking-[0.2em] text-ink shadow-[var(--shadow-lift)] focus-visible:border-primary aria-[invalid=true]:border-amber"
              />
              <p id="family-code-hint" className="text-base text-slate">
                Demo: try <strong className="tracking-wider">FAM-7K2Q</strong> (Ayaan and Zara)
              </p>
              {error && (
                <p id="family-code-error" role="alert" className="text-lg font-semibold text-amber-text">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={busy || input.trim().length < 4}
                className="mt-2 flex min-h-16 items-center justify-center gap-2 rounded-3xl bg-primary text-2xl font-bold text-white shadow-[0_6px_0_0_#2a289a] transition-all active:translate-y-1 active:shadow-none disabled:opacity-50"
              >
                {busy ? "Checking…" : "Let's go"} <ArrowRight className="size-6" aria-hidden />
              </button>
            </form>
          </div>
        ) : current ? (
          <PinPad
            key={current.id}
            child={current}
            onBack={() => setPicked(null)}
            onSubmit={(pin) => childPinLogin(current.id, pin, "family_code")}
            onSuccess={() => window.location.assign("/learn")}
          />
        ) : (
          <div className="flex w-full flex-col items-center text-center">
            <h1 className="text-4xl font-bold text-ink sm:text-5xl">Who&apos;s learning today?</h1>
            <p className="mt-2 text-xl text-slate">Tap your picture.</p>
            <div className="mt-10">
              {profiles.length ? (
                <ProfilePicker profiles={profiles} onPick={setPicked} />
              ) : (
                <p className="text-xl text-slate">No profiles yet. Ask your grown-up to add you.</p>
              )}
            </div>
            <button onClick={changeCode} className={cn("mt-12 min-h-12 rounded-2xl px-4 text-lg font-semibold text-slate underline-offset-4 hover:text-ink hover:underline")}>
              Not your family? Change code ({code})
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
