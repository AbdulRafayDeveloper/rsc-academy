"use client";
import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { forgotPassword } from "@/lib/services/auth";

const schema = z.object({ email: z.string().trim().email("Enter a valid email address") });

export default function ForgotPasswordPage() {
  const [message, setMessage] = React.useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight text-ink">Reset your password</h1>
      <p className="mt-2 text-slate">Enter your email and we&apos;ll send a reset link. The link expires after 30 minutes.</p>
      {message ? (
        <div className="mt-8 border-l-4 border-primary bg-primary-soft/60 px-5 py-4" role="status">
          <Mail className="mb-2 size-6 text-primary" aria-hidden />
          <p className="text-ink">{message}</p>
          <p className="mt-2 text-sm text-slate">
            Demo: if the account exists, the email is in the{" "}
            <Link href="/demo/outbox" className="font-semibold text-primary underline">
              Email Outbox
            </Link>
            .
          </p>
        </div>
      ) : (
        <form
          noValidate
          className="mt-8 flex flex-col gap-5"
          onSubmit={handleSubmit(async (v) => setMessage(await forgotPassword(v.email)))}
        >
          <Field id="email" label="Email address" error={errors.email?.message}>
            <Input type="email" autoComplete="email" {...register("email")} />
          </Field>
          <Button type="submit" size="lg" loading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
      <p className="mt-6 text-sm">
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
