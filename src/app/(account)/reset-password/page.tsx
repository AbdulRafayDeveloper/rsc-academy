"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Clock } from "lucide-react";
import { Button, Field, Input, Skeleton } from "@/components/ui";
import { PasswordStrength } from "@/components/parent/password-strength";
import { useHydrated } from "@/lib/hooks";
import { checkResetToken, resetPassword } from "@/lib/services/auth";

const schema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters").regex(/\d/, "Include at least one number"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });
type V = z.infer<typeof schema>;

function Reset() {
  const token = useSearchParams().get("token") ?? "";
  const hydrated = useHydrated();
  const [done, setDone] = React.useState(false);
  const [err, setErr] = React.useState<string>();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<V>({ resolver: zodResolver(schema) });

  if (!hydrated) return <Skeleton className="h-40 w-full" />;
  const state = done ? "done" : checkResetToken(token);

  if (state === "done")
    return (
      <div>
        <CheckCircle2 className="size-12 text-mint-text" aria-hidden />
        <h1 className="mt-4 font-display text-4xl font-bold text-ink">Password changed</h1>
        <p className="mt-3 text-slate">You can now log in with your new password.</p>
        <Link href="/login" className="mt-6 inline-block">
          <Button size="lg">Log in</Button>
        </Link>
      </div>
    );

  if (state !== "valid")
    return (
      <div>
        <Clock className="size-12 text-amber-text" aria-hidden />
        <h1 className="mt-4 font-display text-4xl font-bold text-ink">{state === "expired" ? "This link has expired" : "This link isn't valid"}</h1>
        <p className="mt-3 text-slate">
          {state === "expired"
            ? "Reset links last 30 minutes for your security. Request a new one below."
            : "It may have been used already. Request a new link below."}
        </p>
        <Link href="/forgot-password" className="mt-6 inline-block">
          <Button size="lg">Request a new link</Button>
        </Link>
      </div>
    );

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight text-ink">Choose a new password</h1>
      <form
        noValidate
        className="mt-8 flex flex-col gap-5"
        onSubmit={handleSubmit(async (v) => {
          setErr(undefined);
          try {
            await resetPassword(token, v.password);
            setDone(true);
          } catch (e) {
            setErr((e as Error).message);
          }
        })}
      >
        <div>
          <Field id="password" label="New password" error={errors.password?.message}>
            <Input type="password" autoComplete="new-password" {...register("password")} />
          </Field>
          <PasswordStrength password={watch("password") ?? ""} />
        </div>
        <Field id="confirm" label="Confirm new password" error={errors.confirm?.message}>
          <Input type="password" autoComplete="new-password" {...register("confirm")} />
        </Field>
        {err && (
          <p role="alert" className="text-sm font-medium text-danger">
            {err}
          </p>
        )}
        <Button type="submit" size="lg" loading={isSubmitting}>
          Save new password
        </Button>
      </form>
      <p className="mt-4 text-xs text-slate">Tip: advance the demo clock by 1 day to see the expired-link state.</p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense>
      <Reset />
    </React.Suspense>
  );
}
