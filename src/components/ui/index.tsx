"use client";
/**
 * Shared UI primitives (brand-styled). Panels compose these; avoid boxing everything —
 * containers are for real objects only (forms, tables, dialogs, tiles the child taps).
 */
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------------- Button ---------------- */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background,color,box-shadow,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white hover:bg-primary-hover shadow-[0_6px_16px_-6px_rgb(61_59_190/0.6)]",
        secondary: "bg-primary-soft text-primary hover:bg-[#dedcff]",
        outline: "border border-line bg-white text-ink hover:border-primary hover:text-primary",
        ghost: "text-ink hover:bg-primary-soft hover:text-primary",
        coral: "bg-coral text-ink hover:bg-[#ff6a45]",
        danger: "bg-danger text-white hover:bg-[#b93030]",
        link: "text-primary underline-offset-4 hover:underline px-0 h-auto",
        dark: "bg-ink text-white hover:bg-[#25255c]",
      },
      size: {
        sm: "h-9 px-3 text-sm rounded-[var(--radius-staff)]",
        md: "h-11 px-5 text-[15px] rounded-xl",
        lg: "h-13 px-7 text-base rounded-2xl",
        kid: "min-h-14 px-8 text-xl rounded-3xl font-kid",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  ),
);
Button.displayName = "Button";

/* ---------------- Form fields ---------------- */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-slate/70 transition-colors",
        "hover:border-[#cfcde6] focus-visible:border-primary aria-[invalid=true]:border-danger disabled:bg-lavender disabled:opacity-70",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "min-h-24 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-slate/70",
        "hover:border-[#cfcde6] focus-visible:border-primary aria-[invalid=true]:border-danger",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export const NativeSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border border-line bg-white px-3 text-[15px] text-ink hover:border-[#cfcde6] focus-visible:border-primary",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
NativeSelect.displayName = "NativeSelect";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-sm font-semibold text-ink", className)} {...props} />;
}

/** Field wrapper: label + control + hint + error, wired with aria-describedby. */
export function Field({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactElement<Record<string, unknown>>;
  className?: string;
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {React.cloneElement(children, { id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[13px] text-slate">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-[13px] font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Checkbox({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type="checkbox" className={cn("size-5 rounded accent-[var(--primary)] cursor-pointer", className)} {...props} />;
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  disabled,
  id,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <SwitchPrimitive.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
      className="relative h-7 w-12 shrink-0 cursor-pointer rounded-full bg-[#d7d6e8] transition-colors data-[state=checked]:bg-primary disabled:opacity-50"
    >
      <SwitchPrimitive.Thumb className="block size-5 translate-x-1 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-6" />
    </SwitchPrimitive.Root>
  );
}

/* ---------------- Badges & pills ---------------- */
const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", {
  variants: {
    tone: {
      neutral: "bg-lavender text-slate ring-1 ring-line",
      primary: "bg-primary-soft text-primary",
      success: "bg-mint-soft text-mint-text",
      warning: "bg-amber-soft text-amber-text",
      danger: "bg-danger-soft text-danger",
      info: "bg-sky-soft text-[#0b5f86]",
      coral: "bg-coral-soft text-[#9a3412]",
      dark: "bg-ink text-white",
    },
  },
  defaultVariants: { tone: "neutral" },
});
export function Badge({
  tone,
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

/** Small "Demo price" / "Demo" tag (simulated things must be labelled). */
export function DemoTag({ children = "Demo", className }: { children?: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-dashed border-amber-text/40 bg-amber-soft px-1.5 py-px text-[11px] font-semibold uppercase tracking-wide text-amber-text",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** "After pilot" badge for P1 previews. */
export function AfterPilotBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-sky-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0b5f86]",
        className,
      )}
    >
      After pilot
    </span>
  );
}

/* ---------------- Skeleton / Empty / Error ---------------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-[#ecebf5]", className)} aria-hidden />;
}

export function PageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-5 w-96 max-w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  illustration,
  className,
}: {
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
  illustration?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 py-12 text-center", className)}>
      {illustration}
      <h3 className="font-display text-xl font-bold text-ink">{title}</h3>
      {body && <p className="max-w-md text-slate">{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error | string; onRetry?: () => void }) {
  const msg = typeof error === "string" ? error : error.message;
  return (
    <div role="alert" className="flex flex-col items-start gap-3 border-l-4 border-danger bg-danger-soft/60 px-5 py-4">
      <p className="font-semibold text-danger">Something went wrong</p>
      <p className="text-sm text-ink">{msg}</p>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/* ---------------- Page header (portals) ---------------- */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-sm font-semibold text-primary">{eyebrow}</div>}
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-slate">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Section heading inside a page (no box; a rule + heading). */
export function SectionTitle({ children, action, className }: { children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3 border-b border-line pb-2", className)}>
      <h2 className="font-display text-lg font-bold text-ink">{children}</h2>
      {action}
    </div>
  );
}

/** Big typographic figure for dashboards (instead of KPI boxes). */
export function Figure({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "default" | "warn" | "good" }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-1">
      <span className="text-[13px] font-medium uppercase tracking-wide text-slate">{label}</span>
      <span
        className={cn(
          "font-display text-3xl font-bold tabular sm:text-4xl",
          tone === "warn" ? "text-amber-text" : tone === "good" ? "text-mint-text" : "text-ink",
        )}
      >
        {value}
      </span>
      {hint && <span className="text-sm text-slate">{hint}</span>}
    </div>
  );
}

export function FigureRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-y-6 divide-line sm:flex sm:divide-x [&>*]:sm:flex-1 [&>*]:sm:px-6 [&>*:first-child]:sm:pl-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ---------------- Dialog ---------------- */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  title,
  description,
  children,
  className,
  wide,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px] data-[state=open]:animate-in" />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-[var(--shadow-float)] sm:p-8",
          wide ? "max-w-3xl" : "max-w-lg",
          className,
        )}
      >
        <DialogPrimitive.Title className="pr-8 font-display text-2xl font-bold text-ink">{title}</DialogPrimitive.Title>
        {description ? (
          <DialogPrimitive.Description className="mt-1 text-slate">{description}</DialogPrimitive.Description>
        ) : (
          <DialogPrimitive.Description className="sr-only">Dialog</DialogPrimitive.Description>
        )}
        <div className="mt-5">{children}</div>
        <DialogPrimitive.Close
          className="absolute right-4 top-4 rounded-full p-2 text-slate hover:bg-lavender hover:text-ink"
          aria-label="Close"
        >
          <X className="size-5" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** Confirmation dialog for destructive actions. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel = "Confirm",
  tone = "danger",
  onConfirm,
  loading,
  children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  body?: React.ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  onConfirm: () => void;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={title} description={body}>
        {children}
        <div className="mt-6 flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Tooltip (for disabled-with-explanation) ---------------- */
export function Tip({ content, children }: { content: React.ReactNode; children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={150}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>
          <span tabIndex={0} className="inline-flex">
            {children}
          </span>
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            sideOffset={6}
            className="z-50 max-w-xs rounded-lg bg-ink px-3 py-2 text-[13px] leading-snug text-white shadow-lg"
          >
            {content}
            <TooltipPrimitive.Arrow className="fill-ink" />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

/** A disabled button that explains why (visible text too, not tooltip-only). */
export function DisabledReason({ label, reason, icon }: { label: string; reason: string; icon?: React.ReactNode }) {
  return (
    <Tip content={reason}>
      <Button variant="outline" disabled aria-describedby={undefined} title={reason}>
        {icon}
        {label}
      </Button>
    </Tip>
  );
}

/* ---------------- Simple progress bar ---------------- */
export function Progress({ value, className, tone = "primary", label }: { value: number; className?: string; tone?: "primary" | "mint" | "sky" | "amber" | "coral"; label?: string }) {
  const bg = { primary: "bg-primary", mint: "bg-mint", sky: "bg-sky", amber: "bg-amber", coral: "bg-coral" }[tone];
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("h-2.5 w-full overflow-hidden rounded-full bg-[#e9e8f4]", className)}
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", bg)} style={{ width: `${v}%` }} />
    </div>
  );
}

/** Topic status with icon + text (never colour alone). */
export function TopicStatus({ pct, kid }: { pct: number; kid?: boolean }) {
  const band = pct >= 80 ? "secure" : pct >= 60 ? "getting" : "practice";
  const map = {
    secure: { label: kid ? "Super strong!" : "Secure", cls: "bg-mint-soft text-mint-text", icon: "✓" },
    getting: { label: kid ? "Getting there" : "Getting there", cls: "bg-sky-soft text-[#0b5f86]", icon: "↗" },
    practice: { label: kid ? "Let's practise" : "Needs practice", cls: "bg-amber-soft text-amber-text", icon: "●" },
  }[band];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold", map.cls)}>
      <span aria-hidden>{map.icon}</span>
      {map.label}
    </span>
  );
}
