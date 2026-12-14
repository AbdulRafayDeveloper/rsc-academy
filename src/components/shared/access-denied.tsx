"use client";
import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { Mascot } from "@/components/brand";
import { parentUnlockSchema, type ParentUnlockFormValues, type ParentUnlockRequest } from "@/forms/public/parent-unlock.form";
import { publicAuthService } from "@/services/public/auth/auth.service";
import { showFormError } from "@/lib/form-errors";
import { FormAlert } from "./form-alert";

/** A child's session opened a parent page: the parent types their password to take over this device. */
export function AskAGrownUp() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ParentUnlockFormValues, unknown, ParentUnlockRequest>({ resolver: zodResolver(parentUnlockSchema), mode: "onSubmit", reValidateMode: "onChange" });

  const onSubmit = async (values: ParentUnlockRequest) => {
    try {
      await publicAuthService.parentUnlock(values);
      window.location.reload();
    } catch (e) {
      showFormError(e, setError, { inline: true });
    }
  };

  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-sky-soft px-6 font-kid">
      <div className="w-full max-w-md text-center">
        <Mascot mood="think" className="mx-auto w-36" />
        <h1 className="mt-2 text-4xl font-bold text-ink">Ask a grown-up</h1>
        <p className="mt-2 text-lg text-slate">This page is for grown-ups. Ask your grown-up to type their password.</p>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 text-left">
          <Field
            id="parent-pw"
            label={
              <span className="inline-flex items-center gap-2">
                <Lock className="size-4" aria-hidden /> Grown-up&apos;s password
              </span>
            }
            error={errors.password?.message}
          >
            <Input type="password" autoComplete="current-password" {...register("password")} />
          </Field>
          <FormAlert message={errors.root?.server?.message} className="mt-4" />
          <div className="mt-4 flex flex-col gap-3">
            <Button type="submit" loading={isSubmitting} size="lg">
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
