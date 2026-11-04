"use client";
import * as React from "react";
import { toast } from "sonner";
import { CheckCircle2, CircleDot, Copy, DatabaseBackup, Lock, Play, RotateCcw, ShieldCheck, Webhook } from "lucide-react";
import { useService } from "@/lib/hooks";
import { useDemoStore } from "@/lib/demo-db/store";
import { getSettings, runBackup, staffCan, testRestore, updateSecurity, updateSettings } from "@/lib/services/admin";
import { simulateWebhook } from "@/lib/services/webhooks";
import { logAccessDenied } from "@/lib/services/auth";
import { Badge, Button, DemoTag, ErrorState, Field, Input, NativeSelect, PageHeader, PageSkeleton, SectionTitle, Switch } from "@/components/ui";
import { DL, RestrictedNote } from "@/components/admin/common";
import { cn, formatDateTime } from "@/lib/utils";
import type { WebhookType } from "@/types";

type Tab = "general" | "integrations" | "webhooks" | "backups" | "security";
const TABS: { id: Tab; label: string }[] = [
  { id: "general", label: "General" },
  { id: "integrations", label: "Integrations" },
  { id: "webhooks", label: "Webhook simulator" },
  { id: "backups", label: "Backups" },
  { id: "security", label: "Security" },
];

export default function SettingsPage() {
  const [tab, setTab] = React.useState<Tab>(() => {
    const h = (typeof window === "undefined" ? "" : window.location.hash.replace("#", "")) as Tab;
    return TABS.some((t) => t.id === h) ? h : "general";
  });
  const { data, error, loading, reload } = useService(getSettings);
  const canSecurity = staffCan("admin.security");

  const loggedInitial = React.useRef(false);
  React.useEffect(() => {
    if (loggedInitial.current) return;
    loggedInitial.current = true;
    if (tab === "security" && !canSecurity) logAccessDenied("/admin/settings#security");
  }, [tab, canSecurity]);

  const choose = (t: Tab) => {
    setTab(t);
    window.history.replaceState(null, "", `#${t}`);
    if (t === "security" && !canSecurity) logAccessDenied("/admin/settings#security");
  };

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton rows={6} />;

  return (
    <>
      <PageHeader title="Settings" description="Integrations, VAT, grace period, PIN lockout, backups and security. Every change is recorded in the audit log." />
      <div className="mb-8 flex gap-1 overflow-x-auto border-b border-line" role="tablist" aria-label="Settings sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => choose(t.id)}
            className={cn(
              "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold",
              tab === t.id ? "border-primary text-primary" : "border-transparent text-slate hover:text-ink",
            )}
          >
            {t.id === "security" && !canSecurity && <Lock className="size-3.5" aria-label="Restricted" />}
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "general" && <General settings={data.settings} />}
        {tab === "integrations" && <Integrations />}
        {tab === "webhooks" && <WebhookSimulator events={data.webhookEvents} />}
        {tab === "backups" && <Backups settings={data.settings} />}
        {tab === "security" && (canSecurity ? <Security mfa={data.settings.mfaRequiredForStaff} /> : <SecurityDenied />)}
      </div>
    </>
  );
}

type Settings = Awaited<ReturnType<typeof getSettings>>["settings"];

function General({ settings }: { settings: Settings }) {
  const [vat, setVat] = React.useState(String(settings.vatRatePct));
  const [grace, setGrace] = React.useState(String(settings.gracePeriodDays));
  const [pin, setPin] = React.useState(String(settings.pinLockoutCount));
  const [busy, setBusy] = React.useState(false);
  return (
    <form
      className="max-w-xl"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await updateSettings({ vatRatePct: Number(vat), gracePeriodDays: Number(grace), pinLockoutCount: Number(pin) });
          toast.success("Settings saved");
        } catch (er) {
          toast.error((er as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-5">
        <Field id="vat" label="VAT rate (%)" hint="Prices are shown as “incl. VAT”. UK standard rate is 20%.">
          <Input inputMode="numeric" value={vat} onChange={(e) => setVat(e.target.value.replace(/[^\d.]/g, ""))} />
        </Field>
        <Field id="grace" label="Failed-payment grace period (days)" hint="Children keep access while the parent updates their card. Reminder emails are sent.">
          <Input inputMode="numeric" value={grace} onChange={(e) => setGrace(e.target.value.replace(/\D/g, ""))} />
        </Field>
        <Field id="pin" label="PIN lockout after wrong attempts" hint="After this many wrong PINs, the child profile locks until a parent resets it.">
          <Input inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
        </Field>
      </div>
      <Button type="submit" className="mt-6" loading={busy}>
        Save settings
      </Button>
    </form>
  );
}

function Integrations() {
  const items = [
    { name: "Stripe", what: "Payments, subscriptions, receipts, Customer Portal", plan: "Stripe Checkout + Billing" },
    { name: "Video hosting", what: "Secure lesson streaming with signed, expiring URLs", plan: "Bunny Stream or Vimeo" },
    { name: "File storage", what: "Private PDF workbooks via time-limited signed links", plan: "S3-compatible private bucket" },
    { name: "Email", what: "Transactional emails (verify, receipts, summaries)", plan: "Resend or SendGrid" },
  ];
  return (
    <ul className="max-w-3xl divide-y divide-line border-y border-line">
      {items.map((i) => (
        <li key={i.name} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr_auto] sm:items-center">
          <span className="font-semibold">{i.name}</span>
          <span className="text-sm text-slate">
            {i.what}
            <span className="block text-xs">Planned: {i.plan}</span>
          </span>
          <span className="flex items-center gap-2">
            <CircleDot className="size-4 text-amber-text" aria-hidden />
            <DemoTag>Demo mode</DemoTag>
          </span>
        </li>
      ))}
    </ul>
  );
}

const EVENT_TYPES: { type: WebhookType; label: string; needs: "order" | "subscription" | "checkout" }[] = [
  { type: "checkout.session.completed", label: "Payment completed (checkout.session.completed)", needs: "checkout" },
  { type: "invoice.paid", label: "Renewal paid (invoice.paid)", needs: "subscription" },
  { type: "invoice.payment_failed", label: "Payment failed (invoice.payment_failed)", needs: "subscription" },
  { type: "customer.subscription.deleted", label: "Subscription cancelled (customer.subscription.deleted)", needs: "subscription" },
  { type: "charge.refunded", label: "Charge refunded (charge.refunded)", needs: "order" },
];

function WebhookSimulator({ events }: { events: Awaited<ReturnType<typeof getSettings>>["webhookEvents"] }) {
  const db = useDemoStore((s) => s.db);
  const [type, setType] = React.useState<WebhookType>("invoice.paid");
  const [parentEmail, setParentEmail] = React.useState("sarah@demo.rsc-academy.test");
  const [orderId, setOrderId] = React.useState("");
  const [subId, setSubId] = React.useState("");
  const [busy, setBusy] = React.useState<string | null>(null);
  const [last, setLast] = React.useState<{ eventId: string; result: string; replay?: string } | null>(null);
  const meta = EVENT_TYPES.find((e) => e.type === type)!;
  const parent = db.parents.find((p) => p.email === parentEmail);
  const orders = db.orders.filter((o) => o.parentId === parent?.id && (meta.needs === "order" ? o.status === "paid" : o.status === "pending"));
  const subs = db.subscriptions.filter((s) => s.parentId === parent?.id);

  const fire = async (twice: boolean) => {
    setBusy(twice ? "twice" : "once");
    try {
      const r = await simulateWebhook(type, {
        parentEmail,
        orderId: meta.needs !== "subscription" ? orderId || undefined : undefined,
        subscriptionId: meta.needs === "subscription" ? subId || undefined : undefined,
      });
      let replay: string | undefined;
      if (twice) {
        const r2 = await simulateWebhook(type, { duplicateOf: r.eventId });
        replay = r2.result;
      }
      setLast({ ...r, replay });
      toast.success(twice ? "Event sent twice" : "Event processed", { description: twice ? "The second delivery was ignored (idempotency)." : r.result });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const replayLast = async () => {
    if (!last) return;
    setBusy("replay");
    try {
      const r = await simulateWebhook(type, { duplicateOf: last.eventId });
      setLast({ ...last, replay: r.result });
      toast.success("Same event sent again", { description: r.result });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-12 xl:grid-cols-[26rem_1fr]">
      <section aria-labelledby="sim-h">
        <h2 id="sim-h" className="mb-1 flex items-center gap-2 font-display text-xl font-bold">
          <Webhook className="size-5 text-primary" aria-hidden /> Fire a Stripe event <DemoTag>Demo</DemoTag>
        </h2>
        <p className="mb-5 text-sm text-slate">Each event has an ID. Processing the same ID twice never creates a second order or changes access.</p>
        <div className="grid gap-4">
          <Field id="wh-type" label="Event type">
            <NativeSelect value={type} onChange={(e) => setType(e.target.value as WebhookType)}>
              {EVENT_TYPES.map((e) => (
                <option key={e.type} value={e.type}>
                  {e.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field id="wh-parent" label="Parent">
            <NativeSelect
              value={parentEmail}
              onChange={(e) => {
                setParentEmail(e.target.value);
                setOrderId("");
                setSubId("");
              }}
            >
              {db.parents.map((p) => (
                <option key={p.id} value={p.email}>
                  {p.name} ({p.email})
                </option>
              ))}
            </NativeSelect>
          </Field>
          {meta.needs === "subscription" && (
            <Field id="wh-sub" label="Subscription" hint={subs.length === 0 ? "This parent has no subscription." : undefined}>
              <NativeSelect value={subId} onChange={(e) => setSubId(e.target.value)}>
                <option value="">Their current subscription</option>
                {subs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · {s.status}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          {meta.needs !== "subscription" && (
            <Field id="wh-order" label="Order" hint={meta.needs === "checkout" ? "Leave on “new” to simulate a fresh workbook checkout." : orders.length === 0 ? "This parent has no paid orders." : undefined}>
              <NativeSelect value={orderId} onChange={(e) => setOrderId(e.target.value)}>
                <option value="">{meta.needs === "checkout" ? "New pending order (workbook)" : "Their latest paid order"}</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.number} · {db.products.find((p) => p.id === o.productId)?.title}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          <div className="flex flex-wrap gap-2">
            <Button loading={busy === "once"} onClick={() => fire(false)}>
              <Play className="size-4" aria-hidden /> Send event
            </Button>
            <Button variant="outline" loading={busy === "twice"} onClick={() => fire(true)}>
              <Copy className="size-4" aria-hidden /> Send the same event twice
            </Button>
          </div>
        </div>
        {last && (
          <div className="mt-6 border-l-4 border-mint pl-4 text-sm" aria-live="polite">
            <div className="font-mono text-xs text-slate">{last.eventId}</div>
            <p className="mt-1 text-ink">
              <CheckCircle2 className="mr-1 inline size-4 text-mint-text" aria-hidden />
              {last.result}
            </p>
            {last.replay && (
              <p className="mt-2 text-ink">
                <RotateCcw className="mr-1 inline size-4 text-amber-text" aria-hidden />
                Second delivery: {last.replay}
              </p>
            )}
            {!last.replay && (
              <Button size="sm" variant="ghost" className="mt-2" loading={busy === "replay"} onClick={replayLast}>
                Replay this exact event ID
              </Button>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="evlog-h" className="min-w-0">
        <SectionTitle>
          <span id="evlog-h">Event log (latest first)</span>
        </SectionTitle>
        {events.length === 0 ? (
          <p className="text-sm text-slate">No webhook events received yet in this demo session. Fire one, or buy something as a parent.</p>
        ) : (
          <ul className="divide-y divide-line">
            {events.map((e, i) => (
              <li key={`${e.id}-${i}`} className="grid gap-1 py-3 text-sm md:grid-cols-[11rem_1fr]">
                <div>
                  <div className="font-mono text-xs text-slate">{e.id}</div>
                  <div className="text-xs text-slate tabular">{formatDateTime(e.receivedAt)}</div>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold">{e.type}</span>
                    {e.duplicate ? <Badge tone="warning">Duplicate ignored</Badge> : <Badge tone="success">Processed</Badge>}
                  </div>
                  <p className="mt-0.5 text-ink">{e.result}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Backups({ settings }: { settings: Settings }) {
  const [busy, setBusy] = React.useState<"backup" | "restore" | null>(null);
  const [result, setResult] = React.useState<Awaited<ReturnType<typeof testRestore>> | null>(null);
  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-center gap-3">
        <DatabaseBackup className="size-6 text-primary" aria-hidden />
        <p className="text-slate">
          Daily automatic backups with a tested restore. <DemoTag>Demo</DemoTag> In this prototype the restore test copies the demo database and checks every table.
        </p>
      </div>
      <DL
        items={[
          ["Schedule", "Daily at 02:00 (UK time), kept for 30 days"],
          ["Last backup", formatDateTime(settings.lastBackupAt)],
          ["Last restore test", settings.lastRestoreTestAt ? formatDateTime(settings.lastRestoreTestAt) : "Never"],
          [
            "Result",
            settings.lastRestoreTestResult ? (
              <Badge key="r" tone={settings.lastRestoreTestResult === "passed" ? "success" : "danger"}>
                {settings.lastRestoreTestResult === "passed" ? "✓ Passed" : "Failed"}
              </Badge>
            ) : (
              "—"
            ),
          ],
        ]}
      />
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          variant="outline"
          loading={busy === "backup"}
          onClick={async () => {
            setBusy("backup");
            try {
              await runBackup();
              toast.success("Backup completed (demo)");
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              setBusy(null);
            }
          }}
        >
          Run backup now
        </Button>
        <Button
          loading={busy === "restore"}
          onClick={async () => {
            setBusy("restore");
            try {
              const r = await testRestore();
              setResult(r);
              toast[r.passed ? "success" : "error"](r.passed ? "Restore test passed" : "Restore test failed");
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              setBusy(null);
            }
          }}
        >
          Test restore
        </Button>
      </div>
      {result && (
        <div className="mt-8" aria-live="polite">
          <h3 className="mb-2 font-semibold">
            Restore test {result.passed ? "passed" : "failed"} · {(result.bytes / 1024).toFixed(0)} KB snapshot
          </h3>
          <table className="w-full max-w-md text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase text-slate">
                <th className="py-1.5">Table</th>
                <th className="py-1.5 text-right">Expected</th>
                <th className="py-1.5 text-right">Restored</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.checks.map((c) => (
                <tr key={c.table}>
                  <td className="py-1.5 font-mono text-xs">{c.table}</td>
                  <td className="py-1.5 text-right tabular">{c.expected}</td>
                  <td className="py-1.5 text-right tabular">
                    {c.restored} {c.expected === c.restored ? "✓" : "✗"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Security({ mfa }: { mfa: boolean }) {
  const [busy, setBusy] = React.useState(false);
  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <ShieldCheck className="size-6 text-primary" aria-hidden />
        <p className="text-slate">Security settings are visible to Super Admins only.</p>
      </div>
      <ul className="divide-y divide-line border-y border-line">
        <li className="flex items-center justify-between gap-4 py-4">
          <div>
            <div className="font-semibold">Require MFA for all staff</div>
            <div className="text-sm text-slate">Staff must enter a 6-digit code at every sign-in. Strongly recommended; required for launch.</div>
          </div>
          <Switch
            checked={mfa}
            disabled={busy}
            label="Require MFA for all staff"
            onCheckedChange={async (v) => {
              if (!v && !confirm("Turning off MFA weakens security for every staff account. Continue?")) return;
              setBusy(true);
              try {
                await updateSecurity({ mfaRequiredForStaff: v });
                toast.success(`MFA requirement ${v ? "on" : "off"}`);
              } finally {
                setBusy(false);
              }
            }}
          />
        </li>
        <li className="flex items-center justify-between gap-4 py-4">
          <div>
            <div className="font-semibold">Staff session timeout</div>
            <div className="text-sm text-slate">Sign staff out after 30 minutes of inactivity.</div>
          </div>
          <Badge tone="success">On</Badge>
        </li>
        <li className="flex items-center justify-between gap-4 py-4">
          <div>
            <div className="font-semibold">Children&apos;s learning data</div>
            <div className="text-sm text-slate">Never shared with marketing or CRM tools. No tracking scripts on learner pages.</div>
          </div>
          <Badge tone="success">Enforced</Badge>
        </li>
        <li className="flex items-center justify-between gap-4 py-4">
          <div>
            <div className="font-semibold">Unrestricted data exports</div>
            <div className="text-sm text-slate">CSV exports limited to Super Admins and recorded in the audit log.</div>
          </div>
          <Badge tone="success">Restricted</Badge>
        </li>
      </ul>
    </div>
  );
}

function SecurityDenied() {
  return (
    <div className="max-w-lg py-6">
      <Lock className="size-8 text-amber-text" aria-hidden />
      <h2 className="mt-3 font-display text-2xl font-bold">You do not have access</h2>
      <RestrictedNote className="mt-2">Security settings are limited to Super Admins. This attempt has been recorded in the audit log.</RestrictedNote>
    </div>
  );
}
