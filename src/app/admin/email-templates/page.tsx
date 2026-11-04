"use client";
import * as React from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import type { EmailTemplateId } from "@/types";
import { useDemoStore } from "@/lib/demo-db/store";
import { AfterPilotBadge, Button, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { EmailRender, sampleEmail, TEMPLATE_META } from "@/components/shared/email-render";
import { EMAIL_SUBJECTS } from "@/lib/services/email";
import { RestrictedNote } from "@/components/admin/common";
import { cn } from "@/lib/utils";

const GROUPS = ["Account", "Payments", "Progress", "Support"] as const;

export default function EmailTemplatesPage() {
  const db = useDemoStore((s) => s.db);
  const [sel, setSel] = React.useState<EmailTemplateId>("welcome");
  const [editorOpen, setEditorOpen] = React.useState(false);
  const ids = Object.keys(TEMPLATE_META) as EmailTemplateId[];
  const sentCount = (id: EmailTemplateId) => db.emails.filter((e) => e.template === id).length;

  return (
    <>
      <PageHeader
        title="Email Templates"
        description="Every transactional email the academy sends. Preview them here; see the real ones in the demo Email Outbox."
        actions={
          <Link href="/demo/outbox">
            <Button variant="outline">Open Email Outbox</Button>
          </Link>
        }
      />
      <div className="grid gap-10 lg:grid-cols-[18rem_1fr]">
        <nav aria-label="Templates">
          {GROUPS.map((g) => (
            <div key={g} className="mb-5">
              <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate">{g}</h2>
              <ul>
                {ids
                  .filter((id) => TEMPLATE_META[id].group === g)
                  .map((id) => (
                    <li key={id}>
                      <button
                        onClick={() => {
                          setSel(id);
                          setEditorOpen(false);
                        }}
                        aria-current={sel === id ? "true" : undefined}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-[var(--radius-staff)] px-3 py-2 text-left text-sm",
                          sel === id ? "bg-primary-soft font-semibold text-primary" : "text-ink hover:bg-lavender",
                        )}
                      >
                        {TEMPLATE_META[id].label}
                        <span className="text-xs text-slate tabular">{sentCount(id)} sent</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>

        <section aria-label="Template preview" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold">{TEMPLATE_META[sel].label}</h2>
              <p className="text-sm text-slate">Sent when: {TEMPLATE_META[sel].trigger}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setEditorOpen((v) => !v)} aria-expanded={editorOpen}>
              <Pencil className="size-4" aria-hidden /> {editorOpen ? "Hide editor" : "Edit wording"}
            </Button>
          </div>

          {editorOpen && (
            <div className="mb-6 border-l-4 border-sky pl-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <AfterPilotBadge />
                <RestrictedNote>Editing email wording is planned after the pilot (M11.4). The editor is read-only in this MVP.</RestrictedNote>
              </div>
              <div className="grid gap-4">
                <Field id="tpl-subject" label="Subject line">
                  <Input value={EMAIL_SUBJECTS[sel]} readOnly disabled />
                </Field>
                <Field id="tpl-body" label="Body" hint="Placeholders such as {name}, {amount} and {date} are filled in automatically.">
                  <Textarea readOnly disabled rows={5} value={`Hi {name},\n\n(Wording managed by the development team during the pilot.)`} />
                </Field>
                <div>
                  <Button disabled>Save template (after pilot)</Button>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl ring-1 ring-line">
            <EmailRender email={sampleEmail(sel)} db={db} />
          </div>
        </section>
      </div>
    </>
  );
}
