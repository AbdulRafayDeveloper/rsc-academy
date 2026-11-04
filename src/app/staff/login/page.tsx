"use client";
import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, KeyRound } from "lucide-react";
import { Button, DemoTag, Field, Input } from "@/components/ui";
import { StaffAuthFrame } from "@/components/studio/staff-auth-frame";
import { demoSignIn, staffLogin, syncSessionCookie } from "@/lib/services/auth";
import { useHydrated, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { siteConfig } from "@/config/site";
import { STAFF_MFA_CODE, DEMO_PASSWORD } from "@/lib/demo-db/seed";
import { ROLE_LABELS } from "@/lib/permissions";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

const DEMO_STAFF = [
  { email: "teacher@demo.rsc-academy.test", name: "Tom", note: "Teacher: drafts and a rejected item" },
  { email: "shola@demo.rsc-academy.test", name: "Shola", note: "Approver + Teacher: review queue" },
  { email: "ops@demo.rsc-academy.test", name: "Priya", note: "Operations Admin: no security, no export" },
  { email: "super@demo.rsc-academy.test", name: "Daniel", note: "Super Admin: everything" },
];

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && (next.startsWith("/studio") || next.startsWith("/admin")) ? next : null;
}

function StaffLoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const hydrated = useHydrated();
  const session = useSession();
  const staff = useDemoStore((s) => s.db.staff);
  const [formError, setFormError] = React.useState<string>();
  const [demoBusy, setDemoBusy] = React.useState<string>();

  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  // Already signed in (e.g. cookie expired but demo session kept): continue.
  React.useEffect(() => {
    if (!hydrated) return;
    if (session.kind === "staff") {
      syncSessionCookie();
      window.location.replace(session.mfaPassed ? (next ?? `/${session.workspace}`) : `/staff/mfa${next ? `?next=${encodeURIComponent(next)}` : ""}`);
    }
  }, [hydrated, session, next, router]);

  const onSubmit = async (v: Values) => {
    setFormError(undefined);
    try {
      await staffLogin(v.email, v.password);
      window.location.assign(`/staff/mfa${next ? `?next=${encodeURIComponent(next)}` : ""}`);
    } catch (e) {
      setFormError((e as Error).message);
    }
  };

  const oneClick = async (email: string) => {
    setDemoBusy(email);
    await demoSignIn({ kind: "staff", email });
    const u = staff.find((s) => s.email === email);
    toast.success(`Signed in as ${u?.name} (MFA simulated for the demo)`);
    const ws = u?.roles.some((r) => r === "ops_admin" || r === "super_admin") ? "admin" : "studio";
    window.location.assign(next ?? `/${ws}`);
  };

  return (
    <StaffAuthFrame
      title="Staff sign-in"
      intro="For teachers, approvers and administrators. Every staff sign-in needs a 6-digit security code."
      aside={
        <>
          <p className="font-display text-3xl font-bold leading-tight">
            No content goes live
            <br />
            without a second check.
          </p>
          <p className="mt-3 max-w-sm text-white/70">Authors write, approvers publish, and every action lands in the audit log.</p>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Field id="email" label="Work email" error={formState.errors.email?.message}>
          <Input type="email" autoComplete="username" {...register("email")} />
        </Field>
        <Field id="password" label="Password" error={formState.errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...register("password")} />
        </Field>
        {formError && (
          <p role="alert" className="border-l-4 border-danger bg-danger-soft/60 px-3 py-2 text-sm font-medium text-danger">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" loading={formState.isSubmitting}>
          Continue <ArrowRight className="size-4" aria-hidden />
        </Button>
      </form>

      {siteConfig.demoMode && (
        <section aria-labelledby="demo-staff" className="mt-10 border-t border-line pt-6">
          <div className="flex items-center gap-2">
            <h2 id="demo-staff" className="font-semibold text-ink">
              Demo staff accounts
            </h2>
            <DemoTag />
          </div>
          <p className="mt-1 text-sm text-slate">
            Password <code className="rounded bg-lavender px-1">{DEMO_PASSWORD}</code> · security code{" "}
            <code className="rounded bg-lavender px-1 font-semibold text-ink">
              <KeyRound className="mr-1 inline size-3.5" aria-hidden />
              {STAFF_MFA_CODE}
            </code>
          </p>
          <ul className="mt-3 divide-y divide-line">
            {DEMO_STAFF.map((d) => {
              const u = staff.find((s) => s.email === d.email);
              return (
                <li key={d.email} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="font-medium text-ink">
                      {u?.name ?? d.name}{" "}
                      <span className="text-xs font-normal text-slate">{u?.roles.map((r) => ROLE_LABELS[r]).join(" + ")}</span>
                    </div>
                    <div className="truncate text-xs text-slate">{d.note}</div>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => oneClick(d.email)} loading={demoBusy === d.email}>
                    Sign in
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </StaffAuthFrame>
  );
}

export default function StaffLoginPage() {
  return (
    <Suspense fallback={null}>
      <StaffLoginInner />
    </Suspense>
  );
}
