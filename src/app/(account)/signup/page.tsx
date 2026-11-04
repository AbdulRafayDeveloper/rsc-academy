"use client";
import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { MailCheck } from "lucide-react";
import { Button, Checkbox, Field, Input } from "@/components/ui";
import { DrawnArrow } from "@/components/brand";
import { PasswordStrength } from "@/components/parent/password-strength";
import { parentSignUp } from "@/lib/services/auth";
import { siteConfig } from "@/config/site";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/\d/, "Include at least one number"),
  terms: z.literal(true, { error: "You need to accept the Terms and Privacy Notice" }),
  adult: z.literal(true, { error: "Please confirm you are a parent or guardian aged 18 or over" }),
  marketing: z.boolean().optional(),
});
type FormValues = z.input<typeof schema>;

export default function SignupPage() {
  const [done, setDone] = React.useState<{ email: string; verifyUrl: string } | null>(null);
  const [serverError, setServerError] = React.useState<string>();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { marketing: false } });
  const password = watch("password") ?? "";

  const onSubmit = async (v: FormValues) => {
    setServerError(undefined);
    try {
      const res = await parentSignUp({ name: v.name, email: v.email, password: v.password, marketingOptIn: !!v.marketing });
      setDone({ email: v.email, verifyUrl: res.verifyUrl });
      toast.success("Verification email sent (demo)", {
        description: "Open the Email Outbox or use the link below.",
        action: { label: "Verify now", onClick: () => (window.location.href = res.verifyUrl) },
        duration: 10000,
      });
    } catch (e) {
      setServerError((e as Error).message);
    }
  };

  if (done) {
    return (
      <div>
        <MailCheck className="size-12 text-primary" aria-hidden />
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-ink">Check your inbox</h1>
        <p className="mt-3 text-lg text-slate">
          We&apos;ve sent a verification link to <strong className="text-ink">{done.email}</strong>. You need to verify before you can buy.
        </p>
        <div className="relative mt-8 border-l-4 border-sun bg-sun-soft/60 px-5 py-4">
          <p className="text-sm font-semibold text-amber-text">Demo: no real email was sent</p>
          <p className="mt-1 text-sm text-ink">The email is waiting in the demo Email Outbox. You can also verify straight away.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={done.verifyUrl}>
              <Button>Verify my email</Button>
            </Link>
            <Link href="/demo/outbox">
              <Button variant="outline">Open Email Outbox</Button>
            </Link>
          </div>
        </div>
        <p className="mt-6 text-sm text-slate">
          Already verified?{" "}
          <Link href="/parent" className="font-semibold text-primary hover:underline">
            Go to your dashboard
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight text-ink">Create your parent account</h1>
      <p className="mt-2 text-slate">
        One account for the whole family. You&apos;ll add children afterwards with a nickname only.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 flex flex-col gap-5">
        <Field id="name" label="Your name" error={errors.name?.message}>
          <Input autoComplete="name" {...register("name")} />
        </Field>
        <Field id="email" label="Email address" error={errors.email?.message}>
          <Input type="email" autoComplete="email" {...register("email")} />
        </Field>
        <div>
          <Field id="password" label="Password" hint="At least 8 characters with a letter and a number." error={errors.password?.message}>
            <Input type="password" autoComplete="new-password" {...register("password")} />
          </Field>
          <PasswordStrength password={password} />
        </div>

        <fieldset className="flex flex-col gap-3 border-t border-line pt-5">
          <legend className="sr-only">Consent</legend>
          <label className="flex items-start gap-3 text-sm text-ink">
            <Checkbox {...register("terms")} aria-describedby={errors.terms ? "terms-error" : undefined} className="mt-0.5" />
            <span>
              I agree to the{" "}
              <Link href="/terms" target="_blank" className="font-semibold text-primary underline">
                Terms
              </Link>{" "}
              and have read the{" "}
              <Link href="/privacy" target="_blank" className="font-semibold text-primary underline">
                Privacy Notice
              </Link>{" "}
              <span className="text-slate">(version {siteConfig.policyVersions.privacy})</span>.
            </span>
          </label>
          {errors.terms && (
            <p id="terms-error" role="alert" className="-mt-1 pl-8 text-[13px] font-medium text-danger">
              {errors.terms.message}
            </p>
          )}
          <label className="flex items-start gap-3 text-sm text-ink">
            <Checkbox {...register("adult")} aria-describedby={errors.adult ? "adult-error" : undefined} className="mt-0.5" />
            <span>I am a parent or guardian aged 18 or over.</span>
          </label>
          {errors.adult && (
            <p id="adult-error" role="alert" className="-mt-1 pl-8 text-[13px] font-medium text-danger">
              {errors.adult.message}
            </p>
          )}
          <label className="flex items-start gap-3 text-sm text-slate">
            <Checkbox {...register("marketing")} className="mt-0.5" />
            <span>Send me occasional news about new courses (optional). Children&apos;s learning data is never used for marketing.</span>
          </label>
          <p className="text-xs text-slate">We record the date, time and policy version you agree to. You can see it in Account Settings.</p>
        </fieldset>

        {serverError && (
          <p role="alert" className="border-l-4 border-danger bg-danger-soft px-4 py-3 text-sm text-danger">
            {serverError}{" "}
            {serverError.includes("already exists") && (
              <Link href="/login" className="font-semibold underline">
                Log in
              </Link>
            )}
          </p>
        )}
        <Button type="submit" size="lg" loading={isSubmitting}>
          Create account
        </Button>
      </form>
      <div className="mt-6 flex items-center gap-3 text-sm text-slate">
        <span>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>
        </span>
        <DrawnArrow className="hidden w-10 -rotate-12 sm:block" color="var(--coral)" />
      </div>
    </div>
  );
}
