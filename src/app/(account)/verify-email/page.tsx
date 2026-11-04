"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MailWarning } from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import { DrawnTick } from "@/components/brand";
import { useHydrated, useSession } from "@/lib/hooks";
import { resendVerification, verifyEmail } from "@/lib/services/auth";

function Verify() {
  const params = useSearchParams();
  const token = params.get("token");
  const hydrated = useHydrated();
  const session = useSession();
  const [state, setState] = React.useState<"loading" | "ok" | "error" | "none">(token ? "loading" : "none");
  const [msg, setMsg] = React.useState("");
  const [resent, setResent] = React.useState<string>();
  const ran = React.useRef(false);

  React.useEffect(() => {
    if (!hydrated || !token || ran.current) return;
    ran.current = true;
    verifyEmail(token)
      .then(() => setState("ok"))
      .catch((e: Error) => {
        setMsg(e.message);
        setState("error");
      });
  }, [hydrated, token]);

  if (state === "loading")
    return (
      <div role="status" className="flex flex-col gap-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-5 w-80" />
        <span className="sr-only">Verifying…</span>
      </div>
    );

  if (state === "ok")
    return (
      <div>
        <CheckCircle2 className="size-12 text-mint-text" aria-hidden />
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-ink">Email verified</h1>
        <p className="mt-3 text-lg text-slate">Thank you. Your account is ready, and we&apos;ve sent you a welcome email (demo Outbox).</p>
        <ul className="mt-6 space-y-2 text-ink">
          {["Choose a plan or a single item", "Add your child with a nickname and PIN", "Assign what you bought to your child"].map((s) => (
            <li key={s} className="flex items-center gap-2">
              <DrawnTick className="size-5" /> {s}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link href={session.kind === "parent" ? "/parent/shop" : "/login?next=/parent/shop"}>
            <Button size="lg">Browse plans and items</Button>
          </Link>
          <Link href={session.kind === "parent" ? "/parent" : "/login"}>
            <Button size="lg" variant="outline">
              Go to dashboard
            </Button>
          </Link>
        </div>
      </div>
    );

  return (
    <div>
      <MailWarning className="size-12 text-amber-text" aria-hidden />
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-ink">
        {state === "error" ? "That link didn't work" : "Verify your email"}
      </h1>
      <p className="mt-3 text-lg text-slate">
        {state === "error" ? msg : "Open the link we emailed you to verify your account. You need to verify before you can buy."}
      </p>
      {session.kind === "parent" ? (
        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            onClick={async () => {
              const url = await resendVerification();
              setResent(url);
            }}
          >
            Send a new link
          </Button>
          <Link href="/demo/outbox">
            <Button variant="outline">Open Email Outbox</Button>
          </Link>
        </div>
      ) : (
        <Link href="/login?next=/parent" className="mt-6 inline-block">
          <Button>Log in to resend</Button>
        </Link>
      )}
      {resent && (
        <p className="mt-4 text-sm text-ink" role="status">
          New link sent (demo).{" "}
          <Link className="font-semibold text-primary underline" href={resent}>
            Verify now
          </Link>
        </p>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense>
      <Verify />
    </React.Suspense>
  );
}
