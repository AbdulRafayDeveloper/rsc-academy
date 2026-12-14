"use client";
import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { StaffAuthFrame } from "@/components/content/staff-auth-frame";
import { adminLoginSchema, type AdminLoginFormValues, type AdminLoginRequest } from "@/forms/admin/admin-login.form";
import { adminAuthService } from "@/services/admin/auth/auth.service";
import { useAdminSession } from "@/lib/auth/hooks";
import { showFormError } from "@/lib/form-errors";
import { FormAlert } from "@/components/shared/form-alert";

/** Only allow redirects back into the admin area. */
function safeNext(next: string | null) {
  return next && /^\/admin(\/|$|\?)/.test(next) ? next : "/admin";
}

function StaffLoginInner() {
  const next = safeNext(useSearchParams().get("next"));
  const { admin } = useAdminSession();
  const { register, handleSubmit, setError, formState } = useForm<AdminLoginFormValues, unknown, AdminLoginRequest>({
    resolver: zodResolver(adminLoginSchema),
    mode: "onSubmit", reValidateMode: "onChange",
    defaultValues: { email: "", password: "" },
  });

  // Already signed in: continue to the admin panel.
  React.useEffect(() => {
    if (admin) window.location.replace(next);
  }, [admin, next]);

  const onSubmit = async (values: AdminLoginRequest) => {
    try {
      await adminAuthService.login(values);
      window.location.assign(next);
    } catch (e) {
      showFormError(e, setError, { inline: true });
    }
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
        <FormAlert message={formState.errors.root?.server?.message} />
        <Button type="submit" size="lg" loading={formState.isSubmitting}>
          Sign in <ArrowRight className="size-4" aria-hidden />
        </Button>
      </form>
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
