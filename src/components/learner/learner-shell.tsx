"use client";
/**
 * Learner Portal shell: tablet-first. Left rail on desktop, bottom tab bar on phones/tablets.
 * Child sessions only. No prices, purchases, external links, analytics or chat anywhere in here.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, LogOut, PencilLine, Sparkles, Star, Target } from "lucide-react";
import { Avatar, Logo, Mascot } from "@/components/brand";
import { ErrorState, Skeleton } from "@/components/ui";
import { useHydrated } from "@/lib/hooks";
import { useFamilySession } from "@/lib/auth/hooks";
import { publicAuthService } from "@/services/public/auth/auth.service";
import { learnerNav } from "@/config/navigation";
import { cn } from "@/lib/utils";

const ICONS: Record<string, React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
  Sparkles,
  BookOpen,
  PencilLine,
  Target,
  Star,
  FileText,
};
const TINTS = ["text-primary bg-primary-soft", "text-[#0b5f86] bg-sky-soft", "text-[#9a3412] bg-coral-soft", "text-amber-text bg-sun-soft", "text-mint-text bg-mint-soft", "text-primary bg-primary-soft"];

function isActive(pathname: string, href: string) {
  if (href === "/learn") return pathname === "/learn";
  if (href === "/learn/quizzes") return pathname.startsWith("/learn/quizzes") || pathname.startsWith("/learn/attempt");
  if (href === "/learn/courses") return pathname.startsWith("/learn/courses") || pathname.startsWith("/learn/lessons");
  return pathname === href || pathname.startsWith(href + "/");
}

export function LearnerShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const family = useFamilySession();
  const pathname = usePathname();
  const immersive = pathname.startsWith("/learn/attempt");

  if (family.status === "error") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f4f8ff] p-8 font-kid">
        <ErrorState error="We could not check who is signed in." onRetry={family.reload} />
      </div>
    );
  }
  if (!hydrated || family.loading) {
    return (
      <div className="min-h-dvh bg-[#f4f8ff] p-8 font-kid">
        <Skeleton className="h-16 w-64" />
        <Skeleton className="mt-6 h-48 w-full rounded-[2rem]" />
      </div>
    );
  }

  if (family.session?.kind !== "child") return <NotAChild kind={family.session?.kind ?? "none"} />;
  const child = family.session.child;

  const doLogout = async () => {
    await publicAuthService.logout();
    window.location.assign("/kids");
  };

  return (
    <div className="flex min-h-dvh bg-[#f4f8ff] font-kid text-[18px] text-ink">
      {/* desktop left rail */}
      {!immersive && (
        <nav aria-label="Learning menu" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-white px-4 py-6 lg:flex">
          <Link href="/learn" className="mb-8 px-2" aria-label="My Learning">
            <Logo />
          </Link>
          <ul className="flex flex-1 flex-col gap-2">
            {learnerNav.map((item, i) => {
              const Icon = ICONS[item.icon] ?? Sparkles;
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-14 items-center gap-3 rounded-2xl px-3 text-[18px] font-semibold transition-colors",
                      active ? "bg-ink text-white" : "text-slate hover:bg-[#f0f3fb] hover:text-ink",
                    )}
                  >
                    <span className={cn("grid size-9 place-items-center rounded-xl", active ? "bg-white/15 text-white" : TINTS[i % TINTS.length])}>
                      <Icon className="size-5" aria-hidden />
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Mascot className="mx-auto mb-4 w-24 opacity-90" />
          <button onClick={doLogout} className="flex min-h-14 items-center gap-3 rounded-2xl px-3 text-[18px] font-semibold text-slate hover:bg-[#f0f3fb] hover:text-ink">
            <LogOut className="size-5" aria-hidden /> Log out
          </button>
        </nav>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {!immersive && (
          <header className="flex items-center gap-3 px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 lg:pt-6">
            <Avatar id={child.avatarId} size={56} ring label={`${child.nickname}'s avatar`} />
            <p className="text-2xl font-bold sm:text-3xl">Hi, {child.nickname}!</p>
            <button
              onClick={doLogout}
              className="ml-auto flex min-h-14 items-center gap-2 rounded-2xl bg-white px-4 text-[18px] font-semibold text-slate shadow-[var(--shadow-lift)] hover:text-ink lg:hidden"
            >
              <LogOut className="size-5" aria-hidden /> <span className="hidden sm:inline">Log out</span>
              <span className="sr-only sm:hidden">Log out</span>
            </button>
          </header>
        )}
        <main id="main" className={cn("mx-auto w-full flex-1", immersive ? "max-w-none" : "max-w-6xl px-5 py-6 pb-32 sm:px-8 lg:pb-12")}>
          {children}
        </main>
      </div>

      {/* phone/tablet bottom tab bar */}
      {!immersive && (
        <nav aria-label="Learning tabs" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          <ul className="grid grid-cols-6">
            {learnerNav.map((item) => {
              const Icon = ICONS[item.icon] ?? Sparkles;
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-center text-[12px] font-semibold leading-tight sm:text-sm", active ? "text-primary" : "text-slate")}
                  >
                    <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors", active && "bg-primary-soft")}>
                      <Icon className="size-6" aria-hidden />
                    </span>
                    {item.label.replace("My ", "").replace(" for Me", "").replace("Quizzes & Mocks", "Quizzes")}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}

function NotAChild({ kind }: { kind: string }) {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-[#f4f8ff] px-6 font-kid">
      <div className="max-w-md text-center">
        <Mascot mood="wave" className="mx-auto w-36" />
        <h1 className="mt-3 text-4xl font-bold text-ink">This is the learning space</h1>
        <p className="mt-2 text-lg text-slate">
          {kind === "parent"
            ? "You're signed in as a grown-up. Choose who's learning to open a child's space."
            : "Children sign in with their family code, picture and PIN."}
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link href={kind === "parent" ? "/who-is-learning" : "/kids"} className="flex min-h-14 items-center justify-center rounded-3xl bg-primary text-xl font-bold text-white">
            {kind === "parent" ? "Who's learning?" : "Kids login"}
          </Link>
          {kind === "parent" && (
            <Link href="/parent" className="flex min-h-14 items-center justify-center rounded-3xl bg-white text-xl font-bold text-primary shadow-[var(--shadow-lift)]">
              Back to parent dashboard
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
