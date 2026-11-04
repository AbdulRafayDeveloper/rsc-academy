"use client";
import * as React from "react";
import Link from "next/link";
import { Mascot } from "@/components/brand";
import { Button, buttonVariants } from "@/components/ui";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-cream px-6">
      <div className="flex max-w-2xl flex-col items-start gap-6 sm:flex-row sm:items-center">
        <Mascot mood="think" className="w-32 shrink-0" />
        <div>
          <h1 className="font-display text-4xl font-extrabold text-ink">Oops, something went wrong.</h1>
          <p className="mt-3 text-lg text-slate">It&apos;s not you. Please try again, and if it keeps happening, let us know.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" onClick={reset}>
              Try again
            </Button>
            <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Go to the homepage
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
