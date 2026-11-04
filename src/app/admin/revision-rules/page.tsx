"use client";
import * as React from "react";
import { toast } from "sonner";
import { History, Plus } from "lucide-react";
import { useService } from "@/lib/hooks";
import { listRevisionRules, saveRevisionRule, setRevisionRuleActive } from "@/lib/services/admin";
import { Badge, Button, Checkbox, Dialog, DialogClose, DialogContent, ErrorState, Field, Input, NativeSelect, PageHeader, PageSkeleton, Switch } from "@/components/ui";
import { Drawer } from "@/components/admin/common";
import { formatDateTime } from "@/lib/utils";

type Data = Awaited<ReturnType<typeof listRevisionRules>>;
type Rule = Data["rules"][number];

export default function RevisionRulesPage() {
  const { data, error, loading, reload } = useService(listRevisionRules);
  const [edit, setEdit] = React.useState<{ id?: string; topicId: string; threshold: string; lessonIds: string[]; assessmentIds: string[] } | null>(null);
  const [history, setHistory] = React.useState<Rule | null>(null);
  const [q, setQ] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) return <PageSkeleton />;

  const rules = data.rules.filter((r) => !q || `${r.topicTitle} ${r.courseTitle}`.toLowerCase().includes(q.toLowerCase()));
  const topicsWithoutRule = data.topics.filter((t) => !data.rules.some((r) => r.topicId === t.id));

  const openEdit = (r?: Rule) =>
    setEdit(
      r
        ? { id: r.id, topicId: r.topicId, threshold: String(r.current.thresholdPct), lessonIds: [...r.current.lessonIds], assessmentIds: [...r.current.assessmentIds] }
        : { topicId: topicsWithoutRule[0]?.id ?? data.topics[0].id, threshold: "60", lessonIds: [], assessmentIds: [] },
    );

  const lessonsFor = (topicId: string) => data.lessons.filter((l) => l.topicId === topicId);
  const quizzesFor = (topicId: string) => data.assessments.filter((a) => a.topicIds.includes(topicId));

  return (
    <>
      <PageHeader
        title="Revision Rules"
        description="If a child scores below the threshold on a topic, the system assigns the revision you choose. Only items the child is entitled to are suggested. Every edit creates a new version."
        actions={
          <Button onClick={() => openEdit()} disabled={topicsWithoutRule.length === 0}>
            <Plus className="size-4" aria-hidden /> New rule
          </Button>
        }
      />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by topic or course…" aria-label="Filter rules" className="mb-4 h-10 max-w-sm" />
      <ul className="divide-y divide-line border-y border-line">
        {rules.map((r) => (
          <li key={r.id} className="grid gap-3 py-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="min-w-0">
              <p className="text-[15px] leading-relaxed text-ink">
                If <span className="font-semibold">{r.topicTitle}</span> <span className="text-slate">({r.courseTitle})</span> score is below{" "}
                <span className="rounded-md bg-amber-soft px-1.5 font-bold tabular text-amber-text">{r.current.thresholdPct}%</span> → assign{" "}
                {[...r.lessonTitles.map((t) => `lesson “${t}”`), ...r.assessmentTitles.map((t) => `quiz “${t}”`)].join(" and ")}
              </p>
              <p className="mt-1 text-xs text-slate">
                v{r.currentVersion} · edited {formatDateTime(r.current.editedAt)} by {r.editorNames[r.currentVersion]}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={r.active}
                  label={`Rule for ${r.topicTitle} active`}
                  onCheckedChange={async (v) => {
                    await setRevisionRuleActive(r.id, v);
                    toast.success(v ? "Rule activated" : "Rule deactivated");
                  }}
                />
                {r.active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Inactive</Badge>}
              </label>
              <Button size="sm" variant="ghost" onClick={() => setHistory(r)}>
                <History className="size-4" aria-hidden /> {r.versions.length} version{r.versions.length === 1 ? "" : "s"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => openEdit(r)}>
                Edit
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        <DialogContent wide title={edit?.id ? "Edit revision rule" : "New revision rule"} description={edit?.id ? "Saving creates a new version. Earlier recommendations keep the version they came from." : undefined}>
          {edit && (
            <div className="flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
                <Field id="rr-topic" label="Topic">
                  <NativeSelect value={edit.topicId} disabled={!!edit.id} onChange={(e) => setEdit({ ...edit, topicId: e.target.value, lessonIds: [], assessmentIds: [] })}>
                    {(edit.id ? data.topics : topicsWithoutRule).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.courseTitle}: {t.title}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field id="rr-th" label="If score is below (%)">
                  <Input inputMode="numeric" value={edit.threshold} onChange={(e) => setEdit({ ...edit, threshold: e.target.value.replace(/\D/g, "").slice(0, 3) })} />
                </Field>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Assign lesson(s)</legend>
                  <ul className="max-h-56 space-y-2 overflow-y-auto">
                    {lessonsFor(edit.topicId).map((l) => (
                      <li key={l.id}>
                        <label className="flex items-start gap-2 text-sm">
                          <Checkbox
                            className="mt-0.5 size-4"
                            checked={edit.lessonIds.includes(l.id)}
                            onChange={() => setEdit({ ...edit, lessonIds: edit.lessonIds.includes(l.id) ? edit.lessonIds.filter((x) => x !== l.id) : [...edit.lessonIds, l.id] })}
                          />
                          {l.title}
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Assign quiz(zes)</legend>
                  <ul className="max-h-56 space-y-2 overflow-y-auto">
                    {quizzesFor(edit.topicId).map((a) => (
                      <li key={a.id}>
                        <label className="flex items-start gap-2 text-sm">
                          <Checkbox
                            className="mt-0.5 size-4"
                            checked={edit.assessmentIds.includes(a.id)}
                            onChange={() =>
                              setEdit({ ...edit, assessmentIds: edit.assessmentIds.includes(a.id) ? edit.assessmentIds.filter((x) => x !== a.id) : [...edit.assessmentIds, a.id] })
                            }
                          />
                          {a.title}
                        </label>
                      </li>
                    ))}
                    {quizzesFor(edit.topicId).length === 0 && <li className="text-sm text-slate">No published quizzes for this topic yet.</li>}
                  </ul>
                </fieldset>
              </div>
            </div>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              loading={busy}
              onClick={async () => {
                if (!edit) return;
                setBusy(true);
                try {
                  await saveRevisionRule({ id: edit.id, topicId: edit.topicId, thresholdPct: Number(edit.threshold), lessonIds: edit.lessonIds, assessmentIds: edit.assessmentIds });
                  toast.success(edit.id ? "New version saved" : "Rule created");
                  setEdit(null);
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {edit?.id ? "Save as new version" : "Create rule"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Drawer open={!!history} onOpenChange={(v) => !v && setHistory(null)} title={`Versions: ${history?.topicTitle}`} description="Who changed what and when.">
        {history && (
          <ol className="space-y-5">
            {[...history.versions].reverse().map((v) => (
              <li key={v.version} className="border-l-2 border-line pl-4">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">v{v.version}</span>
                  {v.version === history.currentVersion && <Badge tone="primary">Current</Badge>}
                </div>
                <div className="text-sm text-ink">
                  Below {v.thresholdPct}% → {v.lessonIds.length} lesson(s), {v.assessmentIds.length} quiz(zes)
                </div>
                <div className="text-xs text-slate">
                  {formatDateTime(v.editedAt)} · {history.editorNames[v.version]}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Drawer>
    </>
  );
}
