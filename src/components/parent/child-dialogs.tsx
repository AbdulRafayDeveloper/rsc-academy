"use client";
import * as React from "react";
import { toast } from "sonner";
import { Controller, useForm, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck } from "lucide-react";
import { Avatar, AVATAR_LABEL } from "@/components/brand";
import { Button, Dialog, DialogContent, Field, Input, NativeSelect } from "@/components/ui";
import { AVATAR_IDS, YEAR_GROUPS } from "@/config/accounts";
import {
  childPinSchema,
  createChildFormSchema,
  updateChildSchema,
  type ChildPinFormValues,
  type ChildPinRequest,
  type CreateChildFormOutput,
  type CreateChildFormValues,
  type UpdateChildFormValues,
  type UpdateChildRequest,
} from "@/forms/parent/child.form";
import { childrenService } from "@/services/parent/children/children.service";
import type { ChildDto } from "@/services/parent/children/children.types";
import { cn } from "@/lib/utils";
import { showFormError } from "@/lib/form-errors";

/** Add or edit a child. Data minimisation: nickname, year group and picture only. */
export function ChildFormDialog({
  open,
  onOpenChange,
  child,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  child?: ChildDto;
  onSaved?: (child: ChildDto, created: boolean) => void;
}) {
  const close = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={child ? `Edit ${child.nickname}` : "Add a child"} wide>
        <p className="mb-5 flex items-start gap-2 border-l-4 border-mint bg-mint-soft/50 px-4 py-3 text-sm text-ink">
          <ShieldCheck className="size-5 shrink-0 text-mint-text" aria-hidden />
          We only store a nickname, year group and picture. We never ask for a surname, school, photo or your child&apos;s email.
        </p>
        {/* Mounted only while open, so each opening starts with a fresh form. */}
        {child ? (
          <EditChildForm child={child} onClose={close} onSaved={(c) => onSaved?.(c, false)} />
        ) : (
          <AddChildForm onClose={close} onSaved={(c) => onSaved?.(c, true)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

type DetailsValues = { nickname: string; yearGroup: unknown; avatarId: (typeof AVATAR_IDS)[number] };

function ChildDetailsFields<T extends DetailsValues>({
  register,
  control,
  errors,
}: {
  register: UseFormRegister<T>;
  control: Control<T>;
  errors: FieldErrors<T>;
}) {
  const reg = register as unknown as UseFormRegister<DetailsValues>;
  const ctl = control as unknown as Control<DetailsValues>;
  const errs = errors as FieldErrors<DetailsValues>;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="nickname" label="First name or nickname" error={errs.nickname?.message}>
          <Input autoComplete="off" maxLength={24} {...reg("nickname")} />
        </Field>
        <Field id="yearGroup" label="Year group" error={errs.yearGroup?.message}>
          <NativeSelect {...reg("yearGroup")}>
            {YEAR_GROUPS.map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Picture</legend>
        <Controller
          control={ctl}
          name="avatarId"
          render={({ field }) => (
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-8" role="radiogroup" aria-label="Picture">
              {AVATAR_IDS.map((a) => (
                <button
                  type="button"
                  key={a}
                  role="radio"
                  aria-checked={field.value === a}
                  aria-label={AVATAR_LABEL[a]}
                  onClick={() => field.onChange(a)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-2xl p-1.5 text-xs font-semibold transition",
                    field.value === a ? "bg-primary-soft text-primary ring-2 ring-primary" : "text-slate hover:bg-lavender",
                  )}
                >
                  <Avatar id={a} size={52} />
                  {AVATAR_LABEL[a]}
                </button>
              ))}
            </div>
          )}
        />
        {errs.avatarId && (
          <p role="alert" className="mt-1 text-[13px] font-medium text-danger">
            {errs.avatarId.message}
          </p>
        )}
      </fieldset>
    </>
  );
}

/** A 4-digit PIN input that only accepts numbers. */
function PinInput({ value, onChange, onBlur }: { value: string; onChange: (v: string) => void; onBlur: () => void }) {
  return (
    <Input
      inputMode="numeric"
      type="password"
      autoComplete="off"
      maxLength={4}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
      onBlur={onBlur}
      className="tracking-[0.5em]"
    />
  );
}

function FormActions({ onClose, busy, label }: { onClose: () => void; busy: boolean; label: string }) {
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="ghost" onClick={onClose}>
        Cancel
      </Button>
      <Button type="submit" loading={busy}>
        {label}
      </Button>
    </div>
  );
}

function AddChildForm({ onClose, onSaved }: { onClose: () => void; onSaved: (child: ChildDto) => void }) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateChildFormValues, unknown, CreateChildFormOutput>({
    resolver: zodResolver(createChildFormSchema),
    mode: "onSubmit", reValidateMode: "onChange",
    defaultValues: { nickname: "", yearGroup: 5, avatarId: "fox", pin: "", pinConfirm: "" },
  });

  const onSubmit = handleSubmit(async ({ nickname, yearGroup, avatarId, pin }) => {
    try {
      const child = await childrenService.create({ nickname, yearGroup, avatarId, pin });
      toast.success(`${child.nickname} added`, { description: "Assign a purchase so they can start learning." });
      onSaved(child);
      onClose();
    } catch (e) {
      showFormError(e, setError);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <ChildDetailsFields register={register} control={control} errors={errors} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="pin" label="4-digit PIN" hint="Your child uses this to log in." error={errors.pin?.message}>
          <Controller control={control} name="pin" render={({ field }) => <PinInput {...field} />} />
        </Field>
        <Field id="pinConfirm" label="Confirm PIN" error={errors.pinConfirm?.message}>
          <Controller control={control} name="pinConfirm" render={({ field }) => <PinInput {...field} />} />
        </Field>
      </div>
      <FormActions onClose={onClose} busy={isSubmitting} label="Add child" />
    </form>
  );
}

function EditChildForm({ child, onClose, onSaved }: { child: ChildDto; onClose: () => void; onSaved: (child: ChildDto) => void }) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateChildFormValues, unknown, UpdateChildRequest>({
    resolver: zodResolver(updateChildSchema),
    mode: "onSubmit", reValidateMode: "onChange",
    defaultValues: { nickname: child.nickname, yearGroup: child.yearGroup, avatarId: child.avatarId },
  });

  const onSubmit = async (values: UpdateChildRequest) => {
    try {
      const updated = await childrenService.update(child.id, values);
      toast.success(`${updated.nickname} updated`);
      onSaved(updated);
      onClose();
    } catch (e) {
      showFormError(e, setError);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <ChildDetailsFields register={register} control={control} errors={errors} />
      <FormActions onClose={onClose} busy={isSubmitting} label="Save changes" />
    </form>
  );
}

/** Set a new PIN. On a locked profile this also unlocks it. */
export function PinDialog({
  open,
  onOpenChange,
  child,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  child?: ChildDto;
  onSaved?: (child: ChildDto) => void;
}) {
  if (!child) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={child.locked ? `Unlock ${child.nickname}` : `Reset ${child.nickname}'s PIN`}
        description={
          child.locked ? "The profile was locked after 5 wrong PIN attempts. Choose a new PIN to unlock it." : "Choose a new 4-digit PIN."
        }
      >
        <PinForm child={child} onClose={() => onOpenChange(false)} onSaved={onSaved} />
      </DialogContent>
    </Dialog>
  );
}

function PinForm({ child, onClose, onSaved }: { child: ChildDto; onClose: () => void; onSaved?: (child: ChildDto) => void }) {
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChildPinFormValues, unknown, ChildPinRequest>({ resolver: zodResolver(childPinSchema), mode: "onSubmit", reValidateMode: "onChange", defaultValues: { pin: "" } });

  const onSubmit = async ({ pin }: ChildPinRequest) => {
    try {
      const updated = await childrenService.setPin(child.id, pin);
      toast.success(child.locked ? `${child.nickname} is unlocked` : "PIN changed");
      onSaved?.(updated);
      onClose();
    } catch (e) {
      showFormError(e, setError);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <Field id="newpin" label="New PIN" error={errors.pin?.message}>
        <Controller control={control} name="pin" render={({ field }) => <PinInput {...field} />} />
      </Field>
      <FormActions onClose={onClose} busy={isSubmitting} label={child.locked ? "Unlock with new PIN" : "Save PIN"} />
    </form>
  );
}
