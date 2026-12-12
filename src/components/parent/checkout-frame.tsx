"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Logo } from "@/components/brand";
import { ErrorState, PageSkeleton } from "@/components/ui";
import { AskAGrownUp } from "@/components/shared/access-denied";
import { useHydrated } from "@/lib/hooks";
import { useFamilySession } from "@/lib/auth/hooks";

/** Checkout shell: parents only, children never see prices (6.8). */
export function CheckoutFrame({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const family = useFamilySession();
  const router = useRouter();
  const pathname = usePathname();
  const signedOut = !family.loading && family.status !== "error" && !family.session;

  React.useEffect(() => {
    if (signedOut) router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [signedOut, router, pathname]);

  if (family.session?.kind === "child") return <AskAGrownUp />;

  return (
    <div className="min-h-dvh bg-[#f7f6fb]">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/parent" aria-label="Back to parent dashboard">
            <Logo />
          </Link>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-slate">
            <Lock className="size-4" aria-hidden /> Secure checkout (demo)
          </span>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:py-12">
        {family.status === "error" ? (
          <ErrorState error="We could not check your sign-in." onRetry={family.reload} />
        ) : !hydrated || family.session?.kind !== "parent" ? (
          <PageSkeleton />
        ) : (
          children
        )}
      </main>
    </div>
  );
}
