"use client";
/**
 * Floating demo toolbar (6.4): role switch, Email Outbox, demo clock, connection drop,
 * reset demo data, link to /demo. Only rendered when NEXT_PUBLIC_DEMO_MODE=true.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Clock, FlaskConical, Mail, RotateCcw, WifiOff, Wifi, X, BookOpenCheck, UserRound } from "lucide-react";
import { useDemoStore } from "@/lib/demo-db/store";
import { advanceClock, DAY_MS } from "@/lib/demo-db/clock";
import { useHydrated, useNow } from "@/lib/hooks";
import { demoSignIn, type DemoTarget, syncSessionCookie } from "@/lib/services/auth";
import { runScheduledJobs } from "@/lib/services/scheduler";
import { cn, formatDateTime } from "@/lib/utils";

export const DEMO_ACCOUNTS: { label: string; hint: string; target: DemoTarget; home: string }[] = [
  { label: "Parent: Sarah (rich data)", hint: "Monthly plan, 2 children", target: { kind: "parent", email: "sarah@demo.rsc-academy.test" }, home: "/parent" },
  { label: "Parent: Nadia (new)", hint: "No purchases yet", target: { kind: "parent", email: "new@demo.rsc-academy.test" }, home: "/parent" },
  { label: "Parent: Owen (unverified)", hint: "Verify-email gate", target: { kind: "parent", email: "unverified@demo.rsc-academy.test" }, home: "/parent" },
  { label: "Parent: James (failed payment)", hint: "Grace period", target: { kind: "parent", email: "late@demo.rsc-academy.test" }, home: "/parent/billing" },
  { label: "Child: Ayaan (Year 5, 11+)", hint: "PIN 1234", target: { kind: "child", childId: "ch-ayaan" }, home: "/learn" },
  { label: "Child: Zara (Year 3)", hint: "PIN 5678", target: { kind: "child", childId: "ch-zara" }, home: "/learn" },
  { label: "Teacher: Tom", hint: "Drafts + a rejected item", target: { kind: "staff", email: "teacher@demo.rsc-academy.test" }, home: "/studio" },
  { label: "Approver + Teacher: Shola", hint: "Review queue", target: { kind: "staff", email: "shola@demo.rsc-academy.test" }, home: "/studio/review" },
  { label: "Operations Admin: Priya", hint: "No security, no export", target: { kind: "staff", email: "ops@demo.rsc-academy.test" }, home: "/admin" },
  { label: "Super Admin: Daniel", hint: "Everything", target: { kind: "staff", email: "super@demo.rsc-academy.test" }, home: "/admin" },
];

export function DemoToolbar() {
  const hydrated = useHydrated();
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const reset = useDemoStore((s) => s.reset);
  const dropped = useDemoStore((s) => s.connectionDropped);
  const setDropped = useDemoStore((s) => s.setConnectionDropped);
  const offset = useDemoStore((s) => s.db.clockOffsetMs);
  const session = useDemoStore((s) => s.db.session);
  const now = useNow(30_000);

  React.useEffect(() => {
    if (hydrated) syncSessionCookie();
  }, [hydrated, session]);

  if (!hydrated) return null;
  // Keep the toolbar out of the way inside timed tests on small screens
  const inPlayer = pathname.startsWith("/learn/attempt");

  const advance = async (ms: number, label: string) => {
    advanceClock(ms);
    const notes = await runScheduledJobs();
    toast.success(`Demo clock moved forward ${label}`, { description: notes.length ? notes.join(" · ") : "No scheduled events were due." });
  };

  const roleLabel =
    session.kind === "none" ? "Signed out" : session.kind === "staff" ? "Staff" : session.kind === "child" ? "Child" : "Parent";

  return (
    <div
      className={cn(
        "fixed z-[70] print:hidden",
        inPlayer ? "bottom-3 left-3" : "bottom-20 left-3 lg:bottom-4 lg:left-4",
      )}
    >
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-[var(--shadow-float)] hover:bg-[#25255c]"
          aria-expanded={false}
          aria-controls="demo-toolbar"
        >
          <FlaskConical className="size-4 text-sun" aria-hidden />
          Demo
          <span className="hidden text-white/60 sm:inline">· {roleLabel}</span>
          {offset > 0 && <Clock className="size-3.5 text-sun" aria-label="Clock advanced" />}
          {dropped && <WifiOff className="size-3.5 text-coral" aria-label="Connection dropped" />}
        </button>
      ) : (
        <div
          id="demo-toolbar"
          role="region"
          aria-label="Demo controls"
          className="w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl bg-ink p-4 text-sm text-white shadow-[var(--shadow-float)]"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 font-semibold">
              <FlaskConical className="size-4 text-sun" aria-hidden /> Demo controls
            </span>
            <button onClick={() => setOpen(false)} className="rounded-full p-1.5 hover:bg-white/10" aria-label="Close demo controls">
              <X className="size-4" />
            </button>
          </div>
          <p className="mb-3 text-xs text-white/60">Clickable prototype. No real payments, emails or uploads.</p>

          <label htmlFor="demo-role" className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-white/60">
            <UserRound className="size-3.5" aria-hidden /> Switch role
          </label>
          <select
            id="demo-role"
            className="mb-3 h-10 w-full rounded-lg bg-white/10 px-2 text-white [&>option]:text-ink"
            defaultValue=""
            onChange={async (e) => {
              const acc = DEMO_ACCOUNTS[Number(e.target.value)];
              if (!acc) return;
              await demoSignIn(acc.target);
              toast.success(`Signed in as ${acc.label}`);
              window.location.assign(acc.home);
              e.target.value = "";
            }}
          >
            <option value="" disabled>
              Current: {roleLabel}
            </option>
            {DEMO_ACCOUNTS.map((a, i) => (
              <option key={a.label} value={i}>
                {a.label}
              </option>
            ))}
          </select>

          <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-white/60">
            <Clock className="size-3.5" aria-hidden /> Demo clock
          </div>
          <div className="mb-1 text-xs text-white/80 tabular">{formatDateTime(new Date(now).toISOString())}</div>
          <div className="mb-3 grid grid-cols-3 gap-1.5">
            <ToolbarBtn onClick={() => advance(DAY_MS, "1 day")}>+1 day</ToolbarBtn>
            <ToolbarBtn onClick={() => advance(7 * DAY_MS, "7 days")}>+7 days</ToolbarBtn>
            <ToolbarBtn onClick={() => advance(31 * DAY_MS, "1 month")}>+1 month</ToolbarBtn>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <ToolbarBtn onClick={() => setDropped(!dropped)} active={dropped}>
              {dropped ? <Wifi className="size-4" aria-hidden /> : <WifiOff className="size-4" aria-hidden />}
              {dropped ? "Reconnect" : "Drop connection"}
            </ToolbarBtn>
            <Link href="/demo/outbox" className="contents">
              <ToolbarBtn>
                <Mail className="size-4" aria-hidden /> Email Outbox
              </ToolbarBtn>
            </Link>
            <Link href="/demo" className="contents">
              <ToolbarBtn>
                <BookOpenCheck className="size-4" aria-hidden /> Demo guide
              </ToolbarBtn>
            </Link>
            <ToolbarBtn
              onClick={() => {
                if (!confirm("Reset all demo data? This signs everyone out and restores the original demo.")) return;
                reset();
                toast.success("Demo data reset");
                window.location.assign("/demo");
              }}
            >
              <RotateCcw className="size-4" aria-hidden /> Reset data
            </ToolbarBtn>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolbarBtn({ children, onClick, active }: { children: React.ReactNode; onClick?: () => void; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold transition-colors",
        active ? "bg-coral text-ink" : "bg-white/10 hover:bg-white/20",
      )}
    >
      {children}
    </button>
  );
}
