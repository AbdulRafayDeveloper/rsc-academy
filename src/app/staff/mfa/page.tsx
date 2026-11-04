"use client";
import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Smartphone } from "lucide-react";
import { Button, DemoTag } from "@/components/ui";
import { StaffAuthFrame } from "@/components/studio/staff-auth-frame";
import { logout, staffVerifyMfa } from "@/lib/services/auth";
import { useHydrated, useSession } from "@/lib/hooks";
import { siteConfig } from "@/config/site";
import { STAFF_MFA_CODE } from "@/lib/demo-db/seed";
import { cn } from "@/lib/utils";

function MfaInner() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next");
  const next = rawNext && /^\/(studio|admin)(\/|$)/.test(rawNext) ? rawNext : null;
  const hydrated = useHydrated();
  const session = useSession();
  const [digits, setDigits] = React.useState<string[]>(Array(6).fill(""));
  const [error, setError] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);

  React.useEffect(() => {
    if (!hydrated) return;
    if (session.kind !== "staff") router.replace("/staff/login");
    else if (session.mfaPassed) window.location.replace(next ?? `/${session.workspace}`);
  }, [hydrated, session, next, router]);

  const submit = async (code: string) => {
    setBusy(true);
    setError(undefined);
    try {
      const ws = await staffVerifyMfa(code);
      window.location.assign(next ?? `/${ws}`);
    } catch (e) {
      setError((e as Error).message);
      setDigits(Array(6).fill(""));
      refs.current[0]?.focus();
    } finally {
      setBusy(false);
    }
  };

  const setAt = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      // pasted full code
      const arr = clean.slice(0, 6).split("");
      const filled = [...arr, ...Array(6 - arr.length).fill("")];
      setDigits(filled);
      refs.current[Math.min(arr.length, 5)]?.focus();
      if (arr.length === 6) submit(arr.join(""));
      return;
    }
    const nextDigits = [...digits];
    nextDigits[i] = clean;
    setDigits(nextDigits);
    if (clean && i < 5) refs.current[i + 1]?.focus();
    if (nextDigits.every((d) => d !== "")) submit(nextDigits.join(""));
  };

  return (
    <StaffAuthFrame
      title="Enter your security code"
      intro="Open your authenticator app and type the 6-digit code. Staff cannot reach the Studio or Admin Console without it."
      aside={
        <>
          <Smartphone className="mb-4 size-10 text-sun" aria-hidden />
          <p className="font-display text-3xl font-bold leading-tight">Two steps keep children&apos;s data safe.</p>
          <p className="mt-3 max-w-sm text-white/70">Multi-factor authentication is required for every staff account.</p>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(digits.join(""));
        }}
      >
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-ink">6-digit code</legend>
          <div className="flex gap-2 sm:gap-3">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                value={d}
                onChange={(e) => setAt(i, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
                }}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                aria-label={`Digit ${i + 1}`}
                aria-invalid={error ? true : undefined}
                autoFocus={i === 0}
                className={cn(
                  "h-14 w-full min-w-0 rounded-xl border border-line text-center font-display text-2xl font-bold tabular text-ink focus-visible:border-primary sm:h-16",
                  error && "border-danger",
                )}
              />
            ))}
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="mt-6 w-full" loading={busy} disabled={digits.some((d) => !d)}>
          Verify and continue
        </Button>
      </form>
      {siteConfig.demoMode && (
        <p className="mt-6 flex flex-wrap items-center gap-2 text-sm text-slate">
          <DemoTag /> The demo security code is <code className="rounded bg-lavender px-1.5 font-semibold text-ink">{STAFF_MFA_CODE}</code>
        </p>
      )}
      <p className="mt-6 text-sm">
        <Link
          href="/staff/login"
          onClick={async () => {
            await logout();
          }}
          className="font-semibold text-primary hover:underline"
        >
          Use a different account
        </Link>
      </p>
    </StaffAuthFrame>
  );
}

export default function StaffMfaPage() {
  return (
    <Suspense fallback={null}>
      <MfaInner />
    </Suspense>
  );
}
