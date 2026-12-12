"use client";
/**
 * "Who's learning?" on the parent's device: the parent is signed in → child taps their picture → PIN.
 */
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Plus } from "lucide-react";
import { Logo } from "@/components/brand";
import { PinPad, ProfilePicker } from "@/components/learner/pin-login";
import { ErrorState, PageSkeleton } from "@/components/ui";
import { useFamilySession } from "@/lib/auth/hooks";
import { publicAuthService } from "@/services/public/auth/auth.service";
import type { PublicChildDto } from "@/services/public/auth/auth.types";

export default function WhoIsLearningPage() {
  const family = useFamilySession();
  const router = useRouter();
  const [picked, setPicked] = React.useState<PublicChildDto | null>(null);
  const session = family.session;

  React.useEffect(() => {
    if (family.loading || family.status === "error") return;
    if (!session) router.replace("/login?next=/who-is-learning");
    else if (session.kind === "child") router.replace("/learn");
  }, [family.loading, family.status, session, router]);

  if (family.status === "error") {
    return (
      <main id="main" className="flex min-h-dvh items-center justify-center bg-ink p-10">
        <ErrorState error="We could not check who is signed in." onRetry={family.reload} />
      </main>
    );
  }
  if (session?.kind !== "parent") {
    return (
      <main id="main" className="min-h-dvh bg-ink p-10">
        <PageSkeleton />
      </main>
    );
  }

  const profiles: PublicChildDto[] = session.children.map(({ id, nickname, avatarId, yearGroup, locked }) => ({ id, nickname, avatarId, yearGroup, locked }));

  const backToProfiles = () => {
    setPicked(null);
    family.reload(); // refresh lock state after wrong PINs
  };

  return (
    <main id="main" className="relative flex min-h-dvh flex-col overflow-hidden bg-ink font-kid text-white">
      <div aria-hidden className="pointer-events-none absolute -right-32 -top-40 size-[30rem] rounded-full bg-primary/50 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-20 size-[24rem] rounded-full bg-coral/20 blur-2xl" />
      <header className="relative z-10 flex items-center px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8">
        <Link href="/parent" aria-label="Parent dashboard">
          <Logo mono="white" />
        </Link>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-10 text-center">
        {picked ? (
          <div className="w-full rounded-[2.5rem] bg-[#f4f8ff] px-4 py-8 text-ink sm:max-w-lg sm:px-10">
            <PinPad
              key={picked.id}
              child={picked}
              onBack={backToProfiles}
              onSubmit={(pin) => publicAuthService.childLogin({ childId: picked.id, pin })}
              onSuccess={() => window.location.assign("/learn")}
            />
          </div>
        ) : (
          <>
            <h1 className="text-4xl font-bold sm:text-6xl">Who&apos;s learning?</h1>
            <p className="mt-3 text-xl text-white/70">Tap a picture, then type the secret PIN.</p>
            <div className="mt-12 [&_span.font-kid]:text-white">
              <ProfilePicker
                profiles={profiles}
                onPick={setPicked}
                extra={
                  <li>
                    <Link href="/parent/children?add=1" className="group flex w-32 flex-col items-center gap-3 rounded-[2rem] p-2 sm:w-40">
                      <span className="grid size-28 place-items-center rounded-full border-[3px] border-dashed border-white/40 text-white/70 transition-colors group-hover:border-white group-hover:text-white sm:size-36">
                        <Plus className="size-12" aria-hidden />
                      </span>
                      <span className="text-2xl font-bold text-white/80">Add child</span>
                    </Link>
                  </li>
                }
              />
            </div>
            <Link
              href="/parent"
              className="mt-14 flex min-h-14 items-center gap-2 rounded-full border-2 border-white/30 px-6 text-lg font-semibold text-white/90 hover:border-white hover:text-white"
            >
              <LayoutDashboard className="size-5" aria-hidden /> Parent dashboard
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
