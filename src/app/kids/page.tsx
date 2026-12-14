"use client";
/**
 * Kids login on a child's own device: family code once (remembered on this device) → tap picture → PIN.
 */
import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Home } from "lucide-react";
import { Logo, Mascot } from "@/components/brand";
import { PinPad, ProfilePicker } from "@/components/learner/pin-login";
import { ErrorState, Skeleton } from "@/components/ui";
import { useFamilySession } from "@/lib/auth/hooks";
import { familyCodeSchema, type FamilyCodeFormValues, type FamilyLookupRequest } from "@/forms/public/family-code.form";
import { publicAuthService } from "@/services/public/auth/auth.service";
import type { FamilyLookupResponse, PublicChildDto } from "@/services/public/auth/auth.types";
import { ApiError } from "@/services/http";
import { showFormError } from "@/lib/form-errors";
import { FormAlert } from "@/components/shared/form-alert";

/** The family code is remembered on this device only, so the child does not type it again. */
const FAMILY_CODE_KEY = "rsc-family-code";
const readRememberedCode = () => {
  try {
    return localStorage.getItem(FAMILY_CODE_KEY);
  } catch {
    return null;
  }
};
const rememberCode = (code: string | null) => {
  try {
    if (code) localStorage.setItem(FAMILY_CODE_KEY, code);
    else localStorage.removeItem(FAMILY_CODE_KEY);
  } catch {
    /* storage unavailable: the child types the code next time */
  }
};

type View = { step: "start" } | { step: "code" } | { step: "error"; error: Error } | { step: "profiles"; family: FamilyLookupResponse };

const noSubscribe = () => () => {};

export default function KidsLoginPage() {
  const family = useFamilySession();
  // undefined while rendering on the server, then the code remembered on this device (or null).
  const remembered = React.useSyncExternalStore(noSubscribe, readRememberedCode, () => undefined);
  const [view, setView] = React.useState<View>({ step: "start" });
  const [picked, setPicked] = React.useState<PublicChildDto | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FamilyCodeFormValues, unknown, FamilyLookupRequest>({
    resolver: zodResolver(familyCodeSchema),
    mode: "onSubmit", reValidateMode: "onChange",
    defaultValues: { familyCode: "" },
  });
  const typedCode = useWatch({ control, name: "familyCode" }) ?? "";

  /** Show the family's profiles, or go back to the code form if the code no longer exists. */
  const showLookup = React.useCallback((request: Promise<FamilyLookupResponse>) => {
    request
      .then((result) => {
        rememberCode(result.familyCode);
        setView({ step: "profiles", family: result });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) {
          rememberCode(null);
          setView({ step: "code" });
        } else {
          setView({ step: "error", error: error as Error });
        }
      });
  }, []);

  React.useEffect(() => {
    if (remembered) showLookup(publicAuthService.lookupFamily(remembered));
  }, [remembered, showLookup]);

  // Before anything is loaded: ask for the code, unless one is remembered (then it is being looked up).
  const shown: View = view.step === "start" && remembered === null ? { step: "code" } : view;

  const onSubmit = async ({ familyCode }: FamilyLookupRequest) => {
    try {
      const result = await publicAuthService.lookupFamily(familyCode);
      rememberCode(result.familyCode);
      setView({ step: "profiles", family: result });
    } catch (error) {
      // An unknown code is shown under the box (big and clear for children); anything else as a toast.
      if (error instanceof ApiError && error.status === 404) setError("familyCode", { type: "server", message: error.message });
      else showFormError(error, setError, { inline: true });
    }
  };

  const changeCode = () => {
    rememberCode(null);
    setPicked(null);
    setView({ step: "code" });
  };

  const backToProfiles = () => {
    setPicked(null);
    if (view.step === "profiles") showLookup(publicAuthService.lookupFamily(view.family.familyCode)); // refresh lock state
  };

  return (
    <main id="main" className="relative flex min-h-dvh flex-col overflow-hidden bg-[#eaf7ff] font-kid">
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-[45%_55%_60%_40%] bg-sun/40" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-20 size-[26rem] rounded-[60%_40%_45%_55%] bg-coral/25" />
      <div aria-hidden className="pointer-events-none absolute bottom-24 left-10 size-24 rounded-full bg-mint/30" />

      <header className="relative z-10 flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8">
        <Link href="/" aria-label="Back to the website">
          <Logo />
        </Link>
        {family.session?.kind === "child" && (
          <Link href="/learn" className="flex min-h-12 items-center gap-2 rounded-2xl bg-white px-4 text-lg font-bold text-primary shadow-[var(--shadow-lift)]">
            <Home className="size-5" aria-hidden /> My learning
          </Link>
        )}
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-10">
        {shown.step === "start" ? (
          <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading">
            <Skeleton className="size-32 rounded-full" />
            <Skeleton className="h-8 w-64" />
          </div>
        ) : shown.step === "error" ? (
          <ErrorState error={shown.error} onRetry={() => setView({ step: "code" })} />
        ) : shown.step === "code" ? (
          <div className="flex w-full max-w-md flex-col items-center text-center">
            <Mascot mood="wave" className="w-36" />
            <h1 className="mt-3 text-4xl font-bold text-ink sm:text-5xl">Ready to learn?</h1>
            <p className="mt-3 text-xl text-slate">Ask your grown-up for your family code. You only need it once on this device.</p>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 flex w-full flex-col gap-3">
              <label htmlFor="family-code" className="text-left text-lg font-bold text-ink">
                Family code
              </label>
              <input
                id="family-code"
                placeholder="FAM-1234"
                autoComplete="off"
                autoCapitalize="characters"
                aria-invalid={errors.familyCode ? true : undefined}
                aria-describedby={errors.familyCode ? "family-code-error" : undefined}
                className="h-16 w-full rounded-3xl border-[3px] border-white bg-white px-6 text-center text-3xl font-bold uppercase tracking-[0.2em] text-ink shadow-[var(--shadow-lift)] focus-visible:border-primary aria-[invalid=true]:border-amber"
                {...register("familyCode")}
              />
              {errors.familyCode && (
                <p id="family-code-error" role="alert" className="text-lg font-semibold text-amber-text">
                  {errors.familyCode.message}
                </p>
              )}
              <FormAlert message={errors.root?.server?.message} className="text-base" />
              <button
                type="submit"
                disabled={isSubmitting || typedCode.trim().length < 4}
                className="mt-2 flex min-h-16 items-center justify-center gap-2 rounded-3xl bg-primary text-2xl font-bold text-white shadow-[0_6px_0_0_#2a289a] transition-all active:translate-y-1 active:shadow-none disabled:opacity-50"
              >
                {isSubmitting ? "Checking…" : "Let's go"} <ArrowRight className="size-6" aria-hidden />
              </button>
            </form>
          </div>
        ) : picked ? (
          <PinPad
            key={picked.id}
            child={picked}
            onBack={backToProfiles}
            onSubmit={(pin) => publicAuthService.childLogin({ childId: picked.id, pin, familyCode: shown.family.familyCode })}
            onSuccess={() => window.location.assign("/learn")}
          />
        ) : (
          <div className="flex w-full flex-col items-center text-center">
            <h1 className="text-4xl font-bold text-ink sm:text-5xl">Who&apos;s learning today?</h1>
            <p className="mt-2 text-xl text-slate">Tap your picture.</p>
            <div className="mt-10">
              {shown.family.children.length ? (
                <ProfilePicker profiles={shown.family.children} onPick={setPicked} />
              ) : (
                <p className="text-xl text-slate">No profiles yet. Ask your grown-up to add you.</p>
              )}
            </div>
            <button
              onClick={changeCode}
              className="mt-12 min-h-12 rounded-2xl px-4 text-lg font-semibold text-slate underline-offset-4 hover:text-ink hover:underline"
            >
              Not your family? Change code ({shown.family.familyCode})
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
