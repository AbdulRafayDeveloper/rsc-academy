"use client";
import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Smile } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { loginSchema, type LoginFormValues, type LoginRequest } from "@/forms/public/login.form";
import { publicAuthService } from "@/services/public/auth/auth.service";
import { showFormError } from "@/lib/form-errors";
import { FormAlert } from "@/components/shared/form-alert";

/** Only allow redirects back into the parent area (never to another site). */
function safeNext(next: string | null) {
  return next && /^\/(parent|checkout|who-is-learning)(\/|$|\?)/.test(next) ? next : "/parent";
}

function LoginForm() {
  const next = safeNext(useSearchParams().get("next"));
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues, unknown, LoginRequest>({ resolver: zodResolver(loginSchema), mode: "onSubmit", reValidateMode: "onChange" });

  const onSubmit = async (values: LoginRequest) => {
    try {
      await publicAuthService.login(values);
      window.location.assign(next);
    } catch (e) {
      showFormError(e, setError, { inline: true });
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
        <FormAlert message={errors.root?.server?.message} />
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
