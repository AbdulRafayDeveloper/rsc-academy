"use client";
import * as React from "react";
import { toast } from "sonner";
import { QrCode, ShieldCheck } from "lucide-react";
import type { AvatarId, Child, YearGroup } from "@/types";
import { Avatar, AVATAR_IDS, AVATAR_LABEL } from "@/components/brand";
import {
  AfterPilotBadge,
  Button,
  Dialog,
  DialogContent,
  Field,
  Input,
  NativeSelect,
} from "@/components/ui";
import { addChild, resetChildPin, updateChild } from "@/lib/services/parent";
import { cn } from "@/lib/utils";

const YEARS: YearGroup[] = [3, 4, 5, 6];

/** Add / edit child. Data minimisation (M3): nickname, year group, avatar only. */
export function ChildFormDialog({
  open,
  onOpenChange,
  child,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  child?: Child;
  onSaved?: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={child ? `Edit ${child.nickname}` : "Add a child"}
        wide
      >
        <ChildForm
          child={child}
          onSaved={onSaved}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Mounted only while the dialog is open, so state starts fresh each time. */
function ChildForm({
  child,
  onSaved,
  onClose,
}: {
  child?: Child;
  onSaved?: (id: string) => void;
  onClose: () => void;
}) {
  const onOpenChange = (v: boolean) => !v && onClose();
  const [nickname, setNickname] = React.useState(child?.nickname ?? "");
  const [year, setYear] = React.useState<YearGroup>(child?.yearGroup ?? 5);
  const [avatar, setAvatar] = React.useState<AvatarId>(
    child?.avatarId ?? "fox",
  );
  const [pin, setPin] = React.useState("");
  const [pin2, setPin2] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!nickname.trim()) errs.nickname = "Enter a first name or nickname";
    else if (nickname.trim().length > 20)
      errs.nickname = "Keep it to 20 letters or fewer";
    if (!child) {
      if (!/^\d{4}$/.test(pin)) errs.pin = "Choose 4 digits";
      else if (pin !== pin2) errs.pin2 = "The PINs do not match";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      if (child) {
        await updateChild(child.id, {
          nickname,
          yearGroup: year,
          avatarId: avatar,
        });
        toast.success(`${nickname} updated`);
        onSaved?.(child.id);
      } else {
        const id = await addChild({
          nickname,
          yearGroup: year,
          avatarId: avatar,
          pin,
        });
        toast.success(`${nickname} added`, {
          description: "Assign a purchase so they can start learning.",
        });
        onSaved?.(id);
      }
      onOpenChange(false);
    } catch (er) {
      setErrors({ form: (er as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="mb-5 flex items-start gap-2 border-l-4 border-mint bg-mint-soft/50 px-4 py-3 text-sm text-ink">
        <ShieldCheck className="size-5 shrink-0 text-mint-text" aria-hidden />
        We only store a nickname, year group and avatar. We never ask for a
        surname, school, photo or your child&apos;s email.
      </p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="nickname"
            label="First name or nickname"
            error={errors.nickname}
          >
            <Input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              autoComplete="off"
              maxLength={24}
            />
          </Field>
          <Field id="year" label="Year group">
            <NativeSelect
              value={year}
              onChange={(e) => setYear(Number(e.target.value) as YearGroup)}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">
            Avatar
          </legend>
          <div
            className="grid grid-cols-4 gap-3 sm:grid-cols-8"
            role="radiogroup"
            aria-label="Avatar"
          >
            {AVATAR_IDS.map((a) => (
              <button
                type="button"
                key={a}
                role="radio"
                aria-checked={avatar === a}
                aria-label={AVATAR_LABEL[a]}
                onClick={() => setAvatar(a)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-2xl p-1.5 text-xs font-semibold transition",
                  avatar === a
                    ? "bg-primary-soft text-primary ring-2 ring-primary"
                    : "text-slate hover:bg-lavender",
                )}
              >
                <Avatar id={a} size={52} />
                {AVATAR_LABEL[a]}
              </button>
            ))}
          </div>
        </fieldset>
        {!child && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="pin"
              label="4-digit PIN"
              hint="Your child uses this to log in."
              error={errors.pin}
            >
              <Input
                inputMode="numeric"
                type="password"
                autoComplete="off"
                maxLength={4}
                value={pin}
                onChange={(e) =>
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                className="tracking-[0.5em]"
              />
            </Field>
            <Field id="pin2" label="Confirm PIN" error={errors.pin2}>
              <Input
                inputMode="numeric"
                type="password"
                autoComplete="off"
                maxLength={4}
                value={pin2}
                onChange={(e) =>
                  setPin2(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                className="tracking-[0.5em]"
              />
            </Field>
          </div>
        )}
        {errors.form && (
          <p role="alert" className="text-sm font-medium text-danger">
            {errors.form}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {child ? "Save changes" : "Add child"}
          </Button>
        </div>
      </form>
    </>
  );
}

export function PinDialog({
  open,
  onOpenChange,
  child,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  child?: Child;
}) {
  if (!child) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={
          child.lockedAt
            ? `Unlock ${child.nickname}`
            : `Reset ${child.nickname}'s PIN`
        }
        description={
          child.lockedAt
            ? "The profile was locked after 5 wrong PIN attempts. Choose a new PIN to unlock it."
            : "Choose a new 4-digit PIN."
        }
      >
        <PinForm child={child} onOpenChange={onOpenChange} />
      </DialogContent>
    </Dialog>
  );
}

function PinForm({
  child,
  onOpenChange,
}: {
  child: Child;
  onOpenChange: (v: boolean) => void;
}) {
  const [pin, setPin] = React.useState("");
  const [err, setErr] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!/^\d{4}$/.test(pin)) return setErr("Choose 4 digits");
        setBusy(true);
        try {
          await resetChildPin(child.id, pin);
          toast.success(
            child.lockedAt ? `${child.nickname} is unlocked` : "PIN changed",
          );
          onOpenChange(false);
        } catch (er) {
          setErr((er as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className="flex flex-col gap-4"
    >
      <Field id="newpin" label="New PIN" error={err}>
        <Input
          inputMode="numeric"
          type="password"
          autoComplete="off"
          maxLength={4}
          value={pin}
          onChange={(e) =>
            setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
          }
          className="tracking-[0.5em]"
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          {child.lockedAt ? "Unlock with new PIN" : "Save PIN"}
        </Button>
      </div>
    </form>
  );
}

/** M3.5 P1 preview: magic link / QR login. */
export function MagicLinkDialog({
  open,
  onOpenChange,
  child,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  child?: Child;
}) {
  if (!child) return null;
  // Deterministic decorative "QR" pattern (sample only)
  const cells = Array.from({ length: 21 * 21 }, (_, i) => {
    const x = i % 21,
      y = Math.floor(i / 21);
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    if (finder) {
      const fx = x > 13 ? x - 14 : x,
        fy = y > 13 ? y - 14 : y;
      return (
        fx === 0 ||
        fx === 6 ||
        fy === 0 ||
        fy === 6 ||
        (fx > 1 && fx < 5 && fy > 1 && fy < 5)
      );
    }
    return (x * 7 + y * 13 + x * y + child.nickname.length) % 5 < 2;
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={
          <span className="flex items-center gap-2">
            Magic link / QR login <AfterPilotBadge />
          </span>
        }
        description="Preview of a feature planned after the pilot."
      >
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <svg
            viewBox="0 0 21 21"
            className="size-44 shrink-0 rounded-xl bg-white p-2 ring-1 ring-line"
            role="img"
            aria-label="Sample QR code (not functional)"
          >
            {cells.map((on, i) =>
              on ? (
                <rect
                  key={i}
                  x={i % 21}
                  y={Math.floor(i / 21)}
                  width="1"
                  height="1"
                  fill="var(--ink)"
                />
              ) : null,
            )}
          </svg>
          <div className="text-sm text-ink">
            <p className="flex items-center gap-2 font-semibold">
              <QrCode className="size-4" aria-hidden /> For {child.nickname}
              &apos;s own tablet
            </p>
            <p className="mt-2 text-slate">
              Scan once to sign {child.nickname} in without typing a family
              code.
            </p>
            <p className="mt-2 font-semibold">
              This link expires after use or after 15 minutes.
            </p>
            <p className="mt-3 text-xs text-slate">
              Sample only. In the pilot, children log in with the family code
              and PIN.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
