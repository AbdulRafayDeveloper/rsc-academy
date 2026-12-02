import * as React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand";

/** Split layout for staff sign-in: calm, professional, no marketing noise. */
export function StaffAuthFrame({ title, intro, children, aside }: { title: string; intro: React.ReactNode; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <main id="main" className="grid min-h-dvh bg-white lg:grid-cols-[1fr_minmax(0,32rem)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="w-fit" aria-label="Home">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-primary">
            <ShieldCheck className="size-4" aria-hidden /> Staff area
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <div className="mt-2 text-slate">{intro}</div>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <aside className="relative hidden overflow-hidden bg-ink px-10 py-12 text-white lg:flex lg:flex-col lg:justify-end">
        <svg viewBox="0 0 400 400" className="absolute -right-24 -top-24 w-[34rem] opacity-90" aria-hidden>
          <path d="M60 220c0-90 70-160 170-160s150 70 150 150-60 170-160 170S60 310 60 220z" fill="var(--primary)" />
          <circle cx="290" cy="120" r="46" fill="var(--sun)" />
        </svg>
        <div className="relative">{aside}</div>
      </aside>
    </main>
  );
}
