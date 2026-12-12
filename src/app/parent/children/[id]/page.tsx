"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, KeyRound, Lock, Pencil } from "lucide-react";
import { Avatar } from "@/components/brand";
import { Badge, Button, ErrorState, PageSkeleton, SectionTitle } from "@/components/ui";
import { ChildFormDialog, PinDialog } from "@/components/parent/child-dialogs";
import { accessLabel } from "@/components/parent/shared";
import { useService } from "@/lib/hooks";
import { useApiData } from "@/lib/use-api";
import { useSessionStore } from "@/lib/auth/session-store";
import { getChildAssignments } from "@/lib/services/parent";
import { childrenService } from "@/services/parent/children/children.service";
import { formatDate, formatDateTime } from "@/lib/utils";

const OUTCOME: Record<string, string> = {
  success: "Logged in",
  wrong_pin: "Wrong PIN",
  locked: "Locked after 5 wrong PINs",
  unlocked: "Unlocked",
  pin_reset: "PIN changed",
};

export default function ChildDetailPage() {
  const { id } = useParams<{ id: string }>();
  const details = useApiData(() => childrenService.get(id), [id]);
  const assignments = useService(() => getChildAssignments(id), [id]);
  const loadFamily = useSessionStore((s) => s.loadFamily);
  const [edit, setEdit] = React.useState(false);
  const [pin, setPin] = React.useState(false);
  if (details.loading || assignments.loading) return <PageSkeleton />;
  if (details.error || !details.data) return <ErrorState error={details.error ?? "Not found"} onRetry={details.reload} />;
  const { child, activity } = details.data;
  const assigned = assignments.data ?? [];
  const refresh = () => {
    details.reload();
    loadFamily(true).catch(() => undefined);
  };

  return (
    <div>
      <Link href="/parent/children" className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> My Children
      </Link>
      <header className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar id={child.avatarId} size={96} ring />
        <div className="flex-1">
          <h1 className="font-display text-4xl font-bold text-ink">{child.nickname}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-slate">
            Year {child.yearGroup} · added {formatDate(child.createdAt)}
            {child.locked ? (
              <Badge tone="warning">
                <Lock className="size-3" aria-hidden /> Locked
              </Badge>
            ) : (
              <Badge tone="success">PIN set</Badge>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setEdit(true)}>
            <Pencil className="size-4" aria-hidden /> Edit
          </Button>
          <Button variant={child.locked ? "primary" : "outline"} onClick={() => setPin(true)}>
            <KeyRound className="size-4" aria-hidden /> {child.locked ? "Unlock" : "Reset PIN"}
          </Button>
          <Link href={`/parent/progress/${child.id}`}>
            <Button>View progress</Button>
          </Link>
        </div>
      </header>

      <section className="mb-10">
        <SectionTitle>What {child.nickname} can use</SectionTitle>
        {assigned.length === 0 ? (
          <p className="py-3 text-slate">
            Nothing assigned.{" "}
            <Link href="/parent/children" className="font-semibold text-primary underline">
              Assign a purchase
            </Link>
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {assigned.map(({ entitlement, product, active }) => (
              <li key={entitlement.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex-1 font-semibold text-ink">{product?.title}</span>
                <span className="text-sm text-slate">{product ? accessLabel(product) : ""}</span>
                <Badge tone={active ? "success" : "neutral"}>{active ? "Active" : "Ended"}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle>Login activity</SectionTitle>
        {activity.length === 0 ? (
          <p className="py-3 text-slate">No logins yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {activity.map((a) => (
              <li key={a.id} className="flex justify-between py-2.5">
                <span className="text-ink">{OUTCOME[a.outcome] ?? a.outcome}</span>
                <span className="text-slate tabular">{formatDateTime(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ChildFormDialog open={edit} onOpenChange={setEdit} child={child} onSaved={refresh} />
      <PinDialog open={pin} onOpenChange={setPin} child={child} onSaved={refresh} />
    </div>
  );
}
