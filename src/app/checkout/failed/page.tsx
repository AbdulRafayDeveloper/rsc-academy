"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { XCircle } from "lucide-react";
import { Button, PageSkeleton } from "@/components/ui";

function Failed() {
  const p = useSearchParams();
  const product = p.get("product") ?? "";
  const seats = p.get("seats") ?? "0";
  const reason = p.get("reason") ?? "Your payment did not go through.";
  return (
    <div className="mx-auto max-w-2xl">
      <XCircle className="size-14 text-danger" aria-hidden />
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-ink">Payment didn&apos;t go through</h1>
      <p className="mt-3 text-lg text-ink" role="alert">
        {reason}
      </p>
      <p className="mt-2 text-slate">No money was taken and nothing has been unlocked. You can try again with another card.</p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link href={`/checkout/${product}?seats=${seats}`}>
          <Button size="lg">Try again</Button>
        </Link>
        <Link href="/parent/shop">
          <Button size="lg" variant="outline">
            Back to shop
          </Button>
        </Link>
        <Link href="/parent/support">
          <Button size="lg" variant="ghost">
            Contact support
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function FailedPage() {
  return (
    <React.Suspense fallback={<PageSkeleton />}>
      <Failed />
    </React.Suspense>
  );
}
