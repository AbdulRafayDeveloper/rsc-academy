"use client";
import * as React from "react";
import { toast } from "sonner";
import { Check, Minus, ShieldCheck, UserPlus } from "lucide-react";
import { useService } from "@/lib/hooks";
import { currentStaff, inviteStaff, listStaff, setStaffRoles, setStaffStatus, staffCan } from "@/lib/services/admin";
import { can, ROLE_LABELS, type Permission } from "@/lib/permissions";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DisabledReason,
  ErrorState,
  Field,
  Input,
  PageHeader,
  PageSkeleton,
  SectionTitle,
} from "@/components/ui";
import { RestrictedNote } from "@/components/admin/common";
import { formatDateTime } from "@/lib/utils";
import type { StaffRole, StaffUser } from "@/types";

const ROLES: StaffRole[] = ["teacher", "approver", "ops_admin", "super_admin"];

const MATRIX_ROWS: { label: string; perm: Permission }[] = [
  { label: "Create lessons and questions", perm: "studio.author" },
  { label: "Approve and publish content", perm: "studio.publish" },
  { label: "Products and prices", perm: "admin.products" },
  { label: "Orders, subscriptions", perm: "admin.orders" },
  { label: "Refunds", perm: "admin.refunds" },
  { label: "Parents, learners, staff list", perm: "admin.users" },
  { label: "Support tickets", perm: "admin.support" },
  { label: "Reports", perm: "admin.reports" },
  { label: "CSV export", perm: "admin.reports.export" },
  { label: "Audit log", perm: "admin.audit" },
  { label: "Change staff roles", perm: "admin.staff.roles" },
  { label: "Security settings", perm: "admin.security" },
];

export default function StaffPage() {
  const { data, error, loading, reload } = useService(listStaff);
  const canEdit = staffCan("admin.staff.roles");
  const me = currentStaff();
  const [editing, setEditing] = React.useState<StaffUser | null>(null);
  const [roles, setRoles] = React.useState<StaffRole[]>([]);
  const [invite, setInvite] = React.useState(false);
  const [inv, setInv] = React.useState({ name: "", email: "", roles: ["teacher"] as StaffRole[] });
  const [busy, setBusy] = React.useState(false);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  const toggle = (list: StaffRole[], r: StaffRole) => (list.includes(r) ? list.filter((x) => x !== r) : [...list, r]);

  return (
    <>
      <PageHeader
        title="Staff & Roles"
        description="Least privilege: give each person only the roles they need. One person can hold several roles."
        actions={
          canEdit ? (
            <Button onClick={() => setInvite(true)}>
              <UserPlus className="size-4" aria-hidden /> Invite staff
            </Button>
          ) : (
            <DisabledReason label="Invite staff" reason="Only a Super Admin can invite staff or change roles." icon={<UserPlus className="size-4" aria-hidden />} />
          )
        }
      />
      {!canEdit && <RestrictedNote className="mb-6">You can see the team, but only a Super Admin can invite staff or change roles.</RestrictedNote>}

      <section aria-labelledby="team-h">
        <SectionTitle>
          <span id="team-h">Team</span>
        </SectionTitle>
        <ul className="divide-y divide-line">
          {data.map((u) => (
            <li key={u.id} className="grid gap-2 py-3.5 md:grid-cols-[1.4fr_2fr_auto_auto] md:items-center">
              <div className="min-w-0">
                <div className="font-semibold">
                  {u.name} {u.id === me?.id && <span className="text-xs font-medium text-slate">(you)</span>}
                </div>
                <div className="truncate text-sm text-slate">{u.email}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {u.roles.map((r) => (
                  <Badge key={r} tone={r === "super_admin" ? "dark" : r === "ops_admin" ? "primary" : "info"}>
                    {ROLE_LABELS[r]}
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {u.mfaEnabled ? (
                  <Badge tone="success">
                    <ShieldCheck className="size-3" aria-hidden /> MFA on
                  </Badge>
                ) : (
                  <Badge tone="warning">MFA not set up</Badge>
                )}
                {u.status !== "active" && <Badge tone="neutral">{u.status === "invited" ? "Invited" : "Disabled"}</Badge>}
                <span className="text-slate">{u.lastLoginAt ? `Last in ${formatDateTime(u.lastLoginAt)}` : "Never signed in"}</span>
              </div>
              <div className="flex gap-2 md:justify-end">
                {canEdit ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(u);
                        setRoles(u.roles);
                      }}
                    >
                      Edit roles
                    </Button>
                    {u.id !== me?.id && u.status !== "invited" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          try {
                            await setStaffStatus(u.id, u.status === "disabled" ? "active" : "disabled");
                            toast.success(u.status === "disabled" ? "Account enabled" : "Account disabled");
                          } catch (e) {
                            toast.error((e as Error).message);
                          }
                        }}
                      >
                        {u.status === "disabled" ? "Enable" : "Disable"}
                      </Button>
                    )}
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="matrix-h">
        <SectionTitle>
          <span id="matrix-h">What each role can do</span>
        </SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <caption className="sr-only">Role permissions matrix</caption>
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-slate">
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Permission
                </th>
                {ROLES.map((r) => (
                  <th key={r} scope="col" className="px-3 py-2 text-center font-semibold">
                    {ROLE_LABELS[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {MATRIX_ROWS.map((row) => (
                <tr key={row.perm}>
                  <th scope="row" className="py-2 pr-4 text-left font-medium text-ink">
                    {row.label}
                  </th>
                  {ROLES.map((r) => (
                    <td key={r} className="px-3 py-2 text-center">
                      {can([r], row.perm) ? (
                        <Check className="mx-auto size-4 text-mint-text" aria-label="Allowed" />
                      ) : (
                        <Minus className="mx-auto size-4 text-[#c3c2d6]" aria-label="Not allowed" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-slate">An author can never approve or publish their own work, even if they also hold the Approver role.</p>
      </section>

      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent title={`Roles for ${editing?.name}`} description="Changes are recorded in the audit log.">
          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">Roles</legend>
            {ROLES.map((r) => (
              <label key={r} className="flex items-center gap-3 text-sm">
                <Checkbox checked={roles.includes(r)} onChange={() => setRoles((x) => toggle(x, r))} />
                <span className="font-semibold">{ROLE_LABELS[r]}</span>
              </label>
            ))}
          </fieldset>
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              loading={busy}
              onClick={async () => {
                if (!editing) return;
                setBusy(true);
                try {
                  await setStaffRoles(editing.id, roles);
                  toast.success("Roles updated");
                  setEditing(null);
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Save roles
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={invite} onOpenChange={setInvite}>
        <DialogContent title="Invite a staff member" description="They get an invitation and must set up MFA before their first sign-in. (Demo: no email is sent.)">
          <div className="flex flex-col gap-4">
            <Field id="inv-name" label="Name">
              <Input value={inv.name} onChange={(e) => setInv((x) => ({ ...x, name: e.target.value }))} />
            </Field>
            <Field id="inv-email" label="Work email">
              <Input type="email" value={inv.email} onChange={(e) => setInv((x) => ({ ...x, email: e.target.value }))} />
            </Field>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Roles</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {ROLES.map((r) => (
                  <label key={r} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={inv.roles.includes(r)} onChange={() => setInv((x) => ({ ...x, roles: toggle(x.roles, r) }))} />
                    {ROLE_LABELS[r]}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              loading={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await inviteStaff(inv);
                  toast.success(`Invitation created for ${inv.name}`);
                  setInvite(false);
                  setInv({ name: "", email: "", roles: ["teacher"] });
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Send invitation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
