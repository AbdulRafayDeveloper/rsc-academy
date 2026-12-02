"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button, DemoTag, Field, Input, NativeSelect, Textarea } from "@/components/ui";
import { DrawnTick } from "@/components/brand";
import { submitContactRequest } from "@/lib/services/contact";
import { useHydrated } from "@/lib/hooks";

const schema = z.object({
  name: z.string().trim().min(2, "Please tell us your name."),
  email: z.string().trim().email("Please enter a valid email address."),
  topic: z.enum(["general", "billing", "technical", "content", "refund"]),
  message: z.string().trim().min(10, "Please write at least 10 characters.").max(2000, "Please keep it under 2,000 characters."),
  consent: z.literal(true, { message: "Please confirm we can reply to you by email." }),
});
type Values = z.infer<typeof schema>;

export function ContactForm() {
  const hydrated = useHydrated();
  const [done, setDone] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { topic: "general" } });

  const onSubmit = async (v: Values) => {
    try {
      const r = await submitContactRequest(v);
      setDone(r.number);
      reset();
      toast.success("Message sent", { description: `Reference ${r.number}` });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  if (done) {
    return (
      <div role="status" className="py-10">
        <DrawnTick className="size-14" />
        <h2 className="mt-4 font-display text-3xl font-extrabold text-ink">Thanks, we&apos;ve got it.</h2>
        <p className="mt-3 max-w-md text-lg text-slate">
          Your reference is <strong className="text-ink tabular">{done}</strong>. We usually reply within one working day.
        </p>
        <p className="mt-3 flex items-center gap-2 text-sm text-slate">
          <DemoTag /> In this demo, the message is emailed to the team and shows in the Email Outbox.
        </p>
        <Button variant="outline" className="mt-6" onClick={() => setDone(null)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field id="c-name" label="Your name" error={errors.name?.message}>
        <Input autoComplete="name" {...register("name")} />
      </Field>
      <Field id="c-email" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...register("email")} />
      </Field>
      <Field id="c-topic" label="What is it about?" className="sm:col-span-2" error={errors.topic?.message}>
        <NativeSelect {...register("topic")}>
          <option value="general">A general question</option>
          <option value="billing">Billing or plans</option>
          <option value="technical">Something isn&apos;t working</option>
          <option value="content">Lessons or questions</option>
          <option value="refund">A refund</option>
        </NativeSelect>
      </Field>
      <Field id="c-message" label="Your message" className="sm:col-span-2" hint="Please don't include your child's surname or school." error={errors.message?.message}>
        <Textarea rows={6} {...register("message")} />
      </Field>
      <div className="sm:col-span-2">
        <label className="flex items-start gap-3 text-[15px] text-ink">
          <input
            type="checkbox"
            className="mt-0.5 size-5 accent-[var(--primary)]"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? "c-consent-error" : undefined}
            {...register("consent")}
          />
          <span>I&apos;m happy for you to reply by email. We only use your details to answer this message.</span>
        </label>
        {errors.consent && (
          <p id="c-consent-error" role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
            {errors.consent.message}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Button type="submit" size="lg" loading={isSubmitting} disabled={!hydrated}>
          Send message
        </Button>
        <span className="text-sm text-slate">No support chat, just real replies from our team.</span>
      </div>
    </form>
  );
}
