"use client";
import * as React from "react";
import { toast } from "sonner";
import { MailWarning, ShieldCheck, Trash2 } from "lucide-react";
import { Badge, Button, ConfirmDialog, ErrorState, Field, Input, PageHeader, PageSkeleton } from "@/components/ui";
import { Avatar } from "@/components/brand";
import { VerifyGate } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { changePassword, getParentAccount, requestDataDeletion, updateProfile } from "@/lib/services/parent";
import { formatDate, formatDateTime } from "@/lib/utils";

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
  const { data, error, loading, reload } = useService(getParentAccount);
  const [nameInput, setName] = React.useState<string | null>(null);
  const [emailInput, setEmail] = React.useState<string | null>(null);
  const [cur, setCur] = React.useState("");
  const [next, setNext] = React.useState("");
  const [pwErr, setPwErr] = React.useState<string>();
  const [profileErr, setProfileErr] = React.useState<string>();
  const [busy, setBusy] = React.useState<string>();
  const [delOpen, setDelOpen] = React.useState(false);
  const [delPw, setDelPw] = React.useState("");
  const [delErr, setDelErr] = React.useState<string>();

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Error"} onRetry={reload} />;
  const { parent, loginActivity, children, dataRequests } = data;
  const name = nameInput ?? parent.name;
  const email = emailInput ?? parent.email;
  const pendingDeletion = dataRequests.find((r) => r.kind === "deletion" && r.status === "received");

  return (
    <div>
      <PageHeader title="Account Settings" description="Your details, password and privacy." />

      {!parent.verified && (
        <div id="verify" className="mb-6">
          <VerifyGate email={parent.email} />
        </div>
      )}

      <Block title="Profile">
        <form
          className="grid max-w-lg gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy("profile");
            setProfileErr(undefined);
            try {
              await updateProfile({ name, email });
              toast.success("Profile saved");
            } catch (er) {
              setProfileErr((er as Error).message);
            } finally {
              setBusy(undefined);
            }
          }}
        >
          <Field id="pname" label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field id="pemail" label="Email" error={profileErr}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Button type="submit" className="w-fit" loading={busy === "profile"}>
            Save profile
          </Button>
        </form>
      </Block>

      <Block title="Password">
        <form
          className="grid max-w-lg gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy("pw");
            setPwErr(undefined);
            try {
              await changePassword(cur, next);
              setCur("");
              setNext("");
              toast.success("Password changed");
            } catch (er) {
              setPwErr((er as Error).message);
            } finally {
              setBusy(undefined);
            }
          }}
        >
          <Field id="cur" label="Current password">
            <Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
          </Field>
          <Field id="new" label="New password" hint="At least 8 characters." error={pwErr}>
            <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
          </Field>
          <Button type="submit" className="w-fit" loading={busy === "pw"}>
            Change password
          </Button>
        </form>
      </Block>

      <Block title="Consent record" description="What you agreed to, and when (UK GDPR).">
        <dl className="grid max-w-xl grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-slate">Terms version</dt>
          <dd className="font-mono text-ink">{parent.consent.termsVersion}</dd>
          <dt className="text-slate">Privacy Notice version</dt>
          <dd className="font-mono text-ink">{parent.consent.privacyVersion}</dd>
          <dt className="text-slate">Accepted</dt>
          <dd className="text-ink tabular">{formatDateTime(parent.consent.acceptedAt)}</dd>
          <dt className="text-slate">Marketing emails</dt>
          <dd className="text-ink">{parent.consent.marketingOptIn ? "Yes" : "No"}</dd>
          <dt className="text-slate">Email verified</dt>
          <dd>{parent.verified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning"><MailWarning className="size-3" aria-hidden /> Not verified</Badge>}</dd>
        </dl>
      </Block>

      <Block id="activity" title="Child login activity" description="Every time a child logs in, enters a wrong PIN or is locked out.">
        {loginActivity.length === 0 ? (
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
                {loginActivity.map((a) => {
                  const c = children.find((x) => x.id === a.childId);
                  return (
                    <tr key={a.id}>
                      <td className="py-2 pr-4">
                        <span className="flex items-center gap-2">
                          {c && <Avatar id={c.avatarId} size={24} />} {c?.nickname ?? "Removed"}
                        </span>
                      </td>
                      <td className={a.outcome === "wrong_pin" || a.outcome === "locked" ? "py-2 pr-4 text-amber-text" : "py-2 pr-4 text-ink"}>{OUTCOME[a.outcome]}</td>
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
            <p className="text-sm text-slate">We delete your account and your children&apos;s learning data within 30 days. Payment records we must keep by law are kept for 6 years.</p>
            {pendingDeletion ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-ink" role="status">
                <ShieldCheck className="size-4 text-mint-text" aria-hidden /> Deletion requested on {formatDate(pendingDeletion.createdAt)}. We&apos;ve emailed a confirmation.
              </p>
            ) : (
              <Button variant="outline" className="mt-2 text-danger hover:border-danger hover:text-danger" onClick={() => { setDelErr(undefined); setDelPw(""); setDelOpen(true); }}>
                <Trash2 className="size-4" aria-hidden /> Request data deletion
              </Button>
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

      <ConfirmDialog
        open={delOpen}
        onOpenChange={setDelOpen}
        title="Delete your account?"
        body="Type your password to confirm. Your children will no longer be able to log in once the deletion is completed."
        confirmLabel="Request deletion"
        loading={busy === "del"}
        onConfirm={async () => {
          setBusy("del");
          setDelErr(undefined);
          try {
            await requestDataDeletion(delPw);
            toast.success("Deletion request received (demo)");
            setDelOpen(false);
          } catch (er) {
            setDelErr((er as Error).message);
          } finally {
            setBusy(undefined);
          }
        }}
      >
        <Field id="delpw" label="Password" error={delErr}>
          <Input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" />
        </Field>
      </ConfirmDialog>
    </div>
  );
}
