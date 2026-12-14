"use client";
import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Checkbox, Field, Input } from "@/components/ui";
import { DrawnArrow } from "@/components/brand";
import { PasswordStrength } from "@/components/parent/password-strength";
import { signupSchema, type SignupFormValues, type SignupRequest } from "@/forms/public/signup.form";
import { publicAuthService } from "@/services/public/auth/auth.service";
import { ApiError } from "@/services/http";
import { showFormError } from "@/lib/form-errors";
import { FormAlert } from "@/components/shared/form-alert";
import { POLICY_VERSIONS } from "@/config/accounts";

export default function SignupPage() {
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues, unknown, SignupRequest>({ resolver: zodResolver(signupSchema), mode: "onSubmit", reValidateMode: "onChange", defaultValues: { marketing: false } });
  const password = useWatch({ control, name: "password" }) ?? "";

  const onSubmit = async (values: SignupRequest) => {
    try {
      await publicAuthService.signup(values);
      window.location.assign("/parent/children?add=1");
    } catch (e) {
      if (e instanceof ApiError && e.code === "email_taken") {
        setError("email", { type: "server", message: "This email already has an account." });
      }
      showFormError(e, setError, { inline: true });
    }
  };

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
              <span className="text-slate">(version {POLICY_VERSIONS.privacy})</span>.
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

        <FormAlert message={errors.root?.server?.message}>
          {errors.email?.type === "server" && (
            <>
              {" "}
              <Link href="/login" className="font-semibold underline">
                Log in
              </Link>
            </>
          )}
        </FormAlert>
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
