"use client";
import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { Button, DemoTag, Field, Input } from "@/components/ui";
import { StaffAuthFrame } from "@/components/content/staff-auth-frame";
import { demoSignIn, staffLogin, syncSessionCookie } from "@/lib/services/auth";
import { useHydrated, useSession } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { siteConfig } from "@/config/site";
import { DEMO_PASSWORD } from "@/lib/demo-db/seed";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

const DEMO_STAFF = [{ email: "admin@demo.rsc-academy.test", name: "Daniel", note: "Admin: content, accounts, subscriptions" }];

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") && next.startsWith("/admin") ? next : null;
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
      window.location.replace(next ?? "/admin");
    }
  }, [hydrated, session, next, router]);

  const onSubmit = async (v: Values) => {
    setFormError(undefined);
    try {
      await staffLogin(v.email, v.password);
      window.location.assign(next ?? "/admin");
    } catch (e) {
      setFormError((e as Error).message);
    }
  };

  const oneClick = async (email: string) => {
    setDemoBusy(email);
    await demoSignIn({ kind: "staff", email });
    const u = staff.find((s) => s.email === email);
    toast.success(`Signed in as ${u?.name}`);
    window.location.assign(next ?? "/admin");
  };

  return (
    <StaffAuthFrame
      title="Admin sign-in"
      intro="For Raising Successful Children administrators. Sign in with your email and password."
      aside={
        <>
          <p className="font-display text-3xl font-bold leading-tight">
            Lessons, quizzes
            <br />
            and subscriptions in one place.
          </p>
          <p className="mt-3 max-w-sm text-white/70">Manage content, accounts and subscriptions. Every action lands in the audit log.</p>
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
          Sign in <ArrowRight className="size-4" aria-hidden />
        </Button>
      </form>

      {siteConfig.demoMode && (
        <section aria-labelledby="demo-staff" className="mt-10 border-t border-line pt-6">
          <div className="flex items-center gap-2">
            <h2 id="demo-staff" className="font-semibold text-ink">
              Demo admin account
            </h2>
            <DemoTag />
          </div>
          <p className="mt-1 text-sm text-slate">
            Password <code className="rounded bg-lavender px-1">{DEMO_PASSWORD}</code>
          </p>
          <ul className="mt-3 divide-y divide-line">
            {DEMO_STAFF.map((d) => {
              const u = staff.find((s) => s.email === d.email);
              return (
                <li key={d.email} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="font-medium text-ink">
                      {u?.name ?? d.name} <span className="text-xs font-normal text-slate">Admin</span>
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
