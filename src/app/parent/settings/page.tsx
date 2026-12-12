"use client";
import * as React from "react";
import { toast } from "sonner";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, Trash2 } from "lucide-react";
import { Button, ConfirmDialog, ErrorState, Field, Input, PageHeader, PageSkeleton } from "@/components/ui";
import { Avatar } from "@/components/brand";
import { PasswordStrength } from "@/components/parent/password-strength";
import { useApiData } from "@/lib/use-api";
import { useFamilySession } from "@/lib/auth/hooks";
import { useSessionStore } from "@/lib/auth/session-store";
import {
  changePasswordFormSchema,
  deletionRequestSchema,
  profileSchema,
  type ChangePasswordFormValues,
  type DeletionRequestRequest,
  type ProfileFormValues,
  type ProfileRequest,
} from "@/forms/parent/account.form";
import { accountService } from "@/services/parent/account/account.service";
import { ApiError } from "@/services/http";
import type { AccountResponse } from "@/services/parent/account/account.types";
import { formatDate, formatDateTime } from "@/lib/utils";
import { showFormError } from "@/lib/form-errors";

function Block({ id, title, description, children }: { id?: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id ?? title}-h`} className="grid gap-4 border-t border-line py-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
      <div>
        <h2 id={`${id ?? title}-h`} className="font-display text-lg font-bold text-ink">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-slate">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const OUTCOME: Record<string, string> = { success: "Logged in", wrong_pin: "Wrong PIN", locked: "Locked", unlocked: "Unlocked", pin_reset: "PIN changed" };

export default function SettingsPage() {
  const account = useApiData(accountService.get);
  const family = useFamilySession();

  if (account.loading) return <PageSkeleton />;
  if (account.error || !account.data) return <ErrorState error={account.error ?? "Could not load your account."} onRetry={account.reload} />;
  const { consent, activity, dataRequests } = account.data;
  const children = family.session?.kind === "parent" ? family.session.children : [];
  const pendingDeletion = dataRequests.find((r) => r.kind === "deletion" && r.status === "received");

  return (
    <div>
      <PageHeader title="Account Settings" description="Your details, password and privacy." />

      <Block title="Profile">
        <ProfileForm account={account.data} />
      </Block>

      <Block title="Password" description="Changing your password signs you out on your other devices.">
        <PasswordForm />
      </Block>

      <Block title="Consent record" description="What you agreed to, and when (UK GDPR).">
        <dl className="grid max-w-xl grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-slate">Terms version</dt>
          <dd className="font-mono text-ink">{consent.termsVersion}</dd>
          <dt className="text-slate">Privacy Notice version</dt>
          <dd className="font-mono text-ink">{consent.privacyVersion}</dd>
          <dt className="text-slate">Accepted</dt>
          <dd className="text-ink tabular">{formatDateTime(consent.acceptedAt)}</dd>
          <dt className="text-slate">Marketing emails</dt>
          <dd className="text-ink">{consent.marketingOptIn ? "Yes" : "No"}</dd>
        </dl>
      </Block>

      <Block id="activity" title="Child login activity" description="Every time a child logs in, enters a wrong PIN or is locked out.">
        {activity.length === 0 ? (
          <p className="text-slate">No activity yet.</p>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-lavender text-xs uppercase tracking-wide text-slate">
                <tr>
                  <th scope="col" className="py-2 pr-4">Child</th>
                  <th scope="col" className="py-2 pr-4">What happened</th>
                  <th scope="col" className="py-2 pr-4">How</th>
                  <th scope="col" className="py-2">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {activity.map((a) => {
                  const c = children.find((x) => x.id === a.childId);
                  return (
                    <tr key={a.id}>
                      <td className="py-2 pr-4">
                        <span className="flex items-center gap-2">
                          {c && <Avatar id={c.avatarId} size={24} />} {c?.nickname ?? "Removed"}
                        </span>
                      </td>
                      <td className={a.outcome === "wrong_pin" || a.outcome === "locked" ? "py-2 pr-4 text-amber-text" : "py-2 pr-4 text-ink"}>
                        {OUTCOME[a.outcome]}
                      </td>
                      <td className="py-2 pr-4 text-slate">{a.method.replace(/_/g, " ")}</td>
                      <td className="py-2 text-slate tabular">{formatDateTime(a.at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Block>

      <Block title="Your data" description="Ask us to delete your account and your children's data.">
        <div className="flex flex-col gap-6">
          <div>
            <p className="font-semibold text-ink">Delete my account and data</p>
            <p className="text-sm text-slate">
              We delete your account and your children&apos;s learning data within 30 days. Payment records we must keep by law are kept for 6 years.
            </p>
            {pendingDeletion ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-ink" role="status">
                <ShieldCheck className="size-4 text-mint-text" aria-hidden /> Deletion requested on {formatDate(pendingDeletion.createdAt)}.
              </p>
            ) : (
              <DeletionRequest onDone={account.reload} />
            )}
          </div>
          {dataRequests.length > 0 && (
            <ul className="divide-y divide-line text-sm">
              {dataRequests.map((r) => (
                <li key={r.id} className="flex justify-between py-2">
                  <span className="text-ink">Deletion request</span>
                  <span className="text-slate">
                    {formatDateTime(r.createdAt)} · {r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Block>
    </div>
  );
}

function ProfileForm({ account }: { account: AccountResponse }) {
  const loadFamily = useSessionStore((s) => s.loadFamily);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues, unknown, ProfileRequest>({
    resolver: zodResolver(profileSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { name: account.parent.name, email: account.parent.email },
  });

  const onSubmit = async (values: ProfileRequest) => {
    try {
      await accountService.updateProfile(values);
      toast.success("Profile saved");
      loadFamily(true).catch(() => undefined);
    } catch (e) {
      if (e instanceof ApiError && e.code === "email_taken") setError("email", { type: "server", message: e.message });
      else showFormError(e, setError);
    }
  };

  return (
    <form className="grid max-w-lg gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Field id="pname" label="Name" error={errors.name?.message}>
        <Input autoComplete="name" {...register("name")} />
      </Field>
      <Field id="pemail" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...register("email")} />
      </Field>
      <Button type="submit" className="w-fit" loading={isSubmitting}>
        Save profile
      </Button>
    </form>
  );
}

function PasswordForm() {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { current: "", next: "", confirm: "" },
  });
  const newPassword = useWatch({ control, name: "next" }) ?? "";

  const onSubmit = async ({ current, next }: ChangePasswordFormValues) => {
    try {
      await accountService.changePassword({ current, next });
      reset();
      toast.success("Password changed", { description: "You've been signed out on your other devices." });
    } catch (e) {
      showFormError(e, setError);
    }
  };

  return (
    <form className="grid max-w-lg gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Field id="cur" label="Current password" error={errors.current?.message}>
        <Input type="password" autoComplete="current-password" {...register("current")} />
      </Field>
      <div>
        <Field id="new" label="New password" hint="At least 8 characters with a letter and a number." error={errors.next?.message}>
          <Input type="password" autoComplete="new-password" {...register("next")} />
        </Field>
        <PasswordStrength password={newPassword} />
      </div>
      <Field id="confirm" label="Confirm new password" error={errors.confirm?.message}>
        <Input type="password" autoComplete="new-password" {...register("confirm")} />
      </Field>
      <Button type="submit" className="w-fit" loading={isSubmitting}>
        Change password
      </Button>
    </form>
  );
}

function DeletionRequest({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = React.useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DeletionRequestRequest>({
    resolver: zodResolver(deletionRequestSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { password: "" },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await accountService.requestDeletion(values);
      toast.success("Deletion request received");
      setOpen(false);
      onDone();
    } catch (e) {
      showFormError(e, setError);
    }
  });

  return (
    <>
      <Button
        variant="outline"
        className="mt-2 text-danger hover:border-danger hover:text-danger"
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        <Trash2 className="size-4" aria-hidden /> Request data deletion
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete your account?"
        body="Type your password to confirm. Your children will no longer be able to log in once the deletion is completed."
        confirmLabel="Request deletion"
        loading={isSubmitting}
        onConfirm={() => void submit()}
      >
        <Field id="delpw" label="Password" error={errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...register("password")} />
        </Field>
      </ConfirmDialog>
    </>
  );
}
