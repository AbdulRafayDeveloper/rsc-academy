"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldAlert } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { Mascot } from "@/components/brand";
import { useSession } from "@/lib/hooks";
import { parentReauth } from "@/lib/services/auth";

/** Friendly "You do not have access" screen (staff/parents outside their role). */
export function AccessDenied({ panel }: { panel?: string }) {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-lavender px-6">
      <div className="max-w-md text-center">
        <ShieldAlert className="mx-auto size-12 text-primary" aria-hidden />
        <h1 className="mt-4 font-display text-3xl font-bold text-ink">You do not have access</h1>
        <p className="mt-2 text-slate">
          This page is outside your role{panel ? ` in the ${panel} area` : ""}. If you think you should be able to see it, ask a Super
          Admin. {panel && panel !== "parent" ? "This attempt has been recorded in the audit log." : ""}
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/">
            <Button variant="outline">Go to the homepage</Button>
          </Link>
          <Link href="/demo">
            <Button>Open demo guide</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}

/** Child tried to open a parent/staff page: needs the parent password (M3.3). */
export function AskAGrownUp() {
  const session = useSession();
  const router = useRouter();
  const [pw, setPw] = React.useState("");
  const [err, setErr] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  const parentId = session.kind === "child" ? session.parentId : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentId) return;
    setBusy(true);
    setErr(undefined);
    try {
      await parentReauth(parentId, pw);
      window.location.reload();
    } catch (er) {
      setErr((er as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-sky-soft px-6 font-kid">
      <div className="w-full max-w-md text-center">
        <Mascot mood="think" className="mx-auto w-36" />
        <h1 className="mt-2 text-4xl font-bold text-ink">Ask a grown-up</h1>
        <p className="mt-2 text-lg text-slate">This page is for grown-ups. Ask your grown-up to type their password.</p>
        <form onSubmit={submit} className="mt-6 text-left">
          <Field id="parent-pw" label={<span className="inline-flex items-center gap-2"><Lock className="size-4" aria-hidden /> Grown-up&apos;s password</span>} error={err}>
            <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
          </Field>
          <div className="mt-4 flex flex-col gap-3">
            <Button type="submit" loading={busy} size="lg">
              Unlock
            </Button>
            <Link href="/learn" className="text-center">
              <Button type="button" variant="secondary" size="kid" className="w-full">
                Back to my learning
              </Button>
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
