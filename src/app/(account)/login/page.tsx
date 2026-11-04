"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, Smile } from "lucide-react";
import { Button, DemoTag, Field, Input } from "@/components/ui";
import { demoSignIn, parentLogin } from "@/lib/services/auth";
import { siteConfig } from "@/config/site";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
type V = z.infer<typeof schema>;

const DEMO_PARENTS = [
  { email: "sarah@demo.rsc-academy.test", name: "Sarah K.", hint: "Monthly plan · Ayaan & Zara" },
  { email: "new@demo.rsc-academy.test", name: "Nadia R.", hint: "New, no purchases yet" },
  { email: "unverified@demo.rsc-academy.test", name: "Owen P.", hint: "Email not verified" },
  { email: "late@demo.rsc-academy.test", name: "James W.", hint: "Payment failed · grace period" },
];

function safeNext(next: string | null) {
  return next && (next.startsWith("/parent") || next.startsWith("/checkout")) ? next : "/parent";
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [err, setErr] = React.useState<string>();
  const [busyDemo, setBusyDemo] = React.useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<V>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: V) => {
    setErr(undefined);
    try {
      await parentLogin(v.email, v.password);
      window.location.assign(next);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight text-ink">Welcome back</h1>
      <p className="mt-2 text-slate">Log in to your parent account.</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 flex flex-col gap-5">
        <Field id="email" label="Email address" error={errors.email?.message}>
          <Input type="email" autoComplete="email" {...register("email")} />
        </Field>
        <Field id="password" label="Password" error={errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...register("password")} />
        </Field>
        <div className="-mt-2 flex justify-end">
          <Link href="/forgot-password" className="text-sm font-semibold text-primary hover:underline">
            Forgotten your password?
          </Link>
        </div>
        {err && (
          <p role="alert" className="border-l-4 border-danger bg-danger-soft px-4 py-3 text-sm text-danger">
            {err}
          </p>
        )}
        <Button type="submit" size="lg" loading={isSubmitting}>
          Log in
        </Button>
      </form>
      <p className="mt-5 text-sm text-slate">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
        <span className="mx-2 text-line">|</span>
        <Link href="/kids" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
          <Smile className="size-4" aria-hidden /> Kids login
        </Link>
      </p>

      {siteConfig.demoMode && (
        <section aria-labelledby="demo-accounts" className="mt-10 border-t border-dashed border-line pt-6">
          <div className="flex items-center gap-2">
            <h2 id="demo-accounts" className="font-display text-lg font-bold text-ink">
              One-click demo parents
            </h2>
            <DemoTag />
          </div>
          <p className="mt-1 text-sm text-slate">
            Password for all: <code className="rounded bg-white px-1.5 font-semibold">Demo@1234</code>
          </p>
          <ul className="mt-3 divide-y divide-line">
            {DEMO_PARENTS.map((p) => (
              <li key={p.email}>
                <button
                  className="group flex min-h-14 w-full items-center gap-3 py-2 text-left"
                  disabled={!!busyDemo}
                  onClick={async () => {
                    setBusyDemo(p.email);
                    await demoSignIn({ kind: "parent", email: p.email });
                    window.location.assign(next);
                  }}
                >
                  <span className="flex-1">
                    <span className="block font-semibold text-ink group-hover:text-primary">{p.name}</span>
                    <span className="block text-sm text-slate">{p.hint}</span>
                  </span>
                  <ArrowRight className="size-4 text-slate transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-slate">
            Staff?{" "}
            <Link href="/staff/login" className="font-semibold text-primary hover:underline">
              Staff sign-in
            </Link>
          </p>
        </section>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense>
      <LoginForm />
    </React.Suspense>
  );
}
