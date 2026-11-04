"use client";
import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { Search } from "lucide-react";
import { useService } from "@/lib/hooks";
import { catalogueOptions, getProduct, saveProduct, type ProductInput } from "@/lib/services/admin";
import { Badge, Button, Checkbox, DemoTag, ErrorState, Field, Input, NativeSelect, PageHeader, PageSkeleton, SectionTitle, Switch, Textarea } from "@/components/ui";
import { BackLink } from "@/components/admin/common";
import { TYPE_LABEL, accessLabel } from "@/components/admin/labels";
import { formatGBP } from "@/lib/utils";
import type { Product } from "@/types";

const schema = z
  .object({
    title: z.string().trim().min(3, "Give the product a title (3+ characters)."),
    subtitle: z.string().trim().min(2, "Add a short subtitle."),
    description: z.string().trim().min(10, "Describe what's included (10+ characters)."),
    price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a price like 6.99"),
    extraChild: z.string().regex(/^(\d+(\.\d{1,2})?)?$/, "Enter a price like 9.99"),
    accessType: z.enum(["lifetime", "fixed_days", "subscription"]),
    fixedDays: z.string(),
    interval: z.enum(["month", "year"]),
  })
  .superRefine((v, ctx) => {
    if (v.accessType === "fixed_days" && !(Number(v.fixedDays) >= 1)) ctx.addIssue({ code: "custom", path: ["fixedDays"], message: "Enter the number of days (1 or more)." });
  });

type Form = {
  type: Product["type"];
  title: string;
  subtitle: string;
  description: string;
  price: string;
  extraChild: string;
  vatIncluded: boolean;
  accessType: Product["accessType"];
  fixedDays: string;
  interval: "month" | "year";
  childSeats: number;
  courseIds: string[];
  assessmentIds: string[];
  workbookIds: string[];
  yearGroups: Product["yearGroups"];
  highlights: string;
  status: Product["status"];
  mostPopular: boolean;
};

const empty: Form = {
  type: "workbook",
  title: "",
  subtitle: "",
  description: "",
  price: "6.99",
  extraChild: "",
  vatIncluded: true,
  accessType: "lifetime",
  fixedDays: "365",
  interval: "month",
  childSeats: 1,
  courseIds: [],
  assessmentIds: [],
  workbookIds: [],
  yearGroups: [],
  highlights: "",
  status: "draft",
  mostPopular: false,
};

function fromProduct(p: Product): Form {
  return {
    type: p.type,
    title: p.title,
    subtitle: p.subtitle,
    description: p.description,
    price: (p.pricePence / 100).toFixed(2),
    extraChild: p.extraChildPricePence ? (p.extraChildPricePence / 100).toFixed(2) : "",
    vatIncluded: p.vatIncluded,
    accessType: p.accessType,
    fixedDays: String(p.fixedDays ?? 365),
    interval: p.interval ?? "month",
    childSeats: p.childSeats,
    courseIds: [...p.unlocks.courseIds],
    assessmentIds: [...p.unlocks.assessmentIds],
    workbookIds: [...p.unlocks.workbookIds],
    yearGroups: [...p.yearGroups],
    highlights: p.highlights.join("\n"),
    status: p.status,
    mostPopular: !!p.mostPopular,
  };
}

export default function ProductEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const product = useService(() => (isNew ? Promise.resolve(undefined) : getProduct(id)), [id]);
  if (product.error) return <ErrorState error={product.error} onRetry={product.reload} />;
  if (product.loading) return <PageSkeleton rows={8} />;
  return <Editor key={product.data?.id ?? "new"} initial={product.data} />;
}

function Editor({ initial }: { initial?: Product }) {
  const router = useRouter();
  const [f, setF] = React.useState<Form>(initial ? fromProduct(initial) : empty);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const opts = React.useMemo(() => catalogueOptions(), []);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const toggle = (k: "courseIds" | "assessmentIds" | "workbookIds", id: string) =>
    setF((x) => ({ ...x, [k]: x[k].includes(id) ? x[k].filter((y) => y !== id) : [...x[k], id] }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(f);
    const errs: Record<string, string> = {};
    if (!parsed.success) parsed.error.issues.forEach((i) => (errs[String(i.path[0])] ??= i.message));
    if (f.status === "live" && f.courseIds.length + f.assessmentIds.length + f.workbookIds.length === 0)
      errs.unlocks = "A live product must unlock at least one course, assessment or workbook.";
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    const input: ProductInput = {
      id: initial?.id,
      slug: initial?.slug,
      type: f.type,
      title: f.title.trim(),
      subtitle: f.subtitle.trim(),
      description: f.description.trim(),
      pricePence: Math.round(Number(f.price) * 100),
      vatIncluded: f.vatIncluded,
      accessType: f.accessType,
      fixedDays: f.accessType === "fixed_days" ? Number(f.fixedDays) : undefined,
      interval: f.accessType === "subscription" ? f.interval : undefined,
      extraChildPricePence: f.type === "plan" && f.extraChild ? Math.round(Number(f.extraChild) * 100) : undefined,
      childSeats: f.childSeats,
      unlocks: { courseIds: f.courseIds, assessmentIds: f.assessmentIds, workbookIds: f.workbookIds },
      yearGroups: f.yearGroups,
      highlights: f.highlights.split("\n").map((s) => s.trim()).filter(Boolean),
      status: f.status,
      mostPopular: f.mostPopular || undefined,
    };
    setBusy(true);
    try {
      const newId = await saveProduct(input);
      toast.success(initial ? "Product saved" : "Product created", { description: "The change is recorded in the audit log." });
      if (!initial) router.replace(`/admin/products/${newId}`);
    } catch (er) {
      toast.error((er as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <BackLink href="/admin/products">Products & Plans</BackLink>
      <PageHeader
        title={initial ? initial.title : "New product"}
        description={initial ? `/${initial.slug} · ${TYPE_LABEL[initial.type]} · ${accessLabel(initial)}` : "Choose what it is, what it costs and exactly what it unlocks."}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={() => router.push("/admin/products")}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {initial ? "Save changes" : "Create product"}
            </Button>
          </>
        }
      />

      <div className="grid gap-12 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-10">
          <section aria-labelledby="basics">
            <SectionTitle>
              <span id="basics">Basics</span>
            </SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="type" label="Product type">
                <NativeSelect value={f.type} onChange={(e) => set("type", e.target.value as Product["type"])}>
                  {Object.entries(TYPE_LABEL).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field id="title" label="Title" error={errors.title}>
                <Input value={f.title} onChange={(e) => set("title", e.target.value)} />
              </Field>
              <Field id="subtitle" label="Subtitle" error={errors.subtitle} className="sm:col-span-2">
                <Input value={f.subtitle} onChange={(e) => set("subtitle", e.target.value)} />
              </Field>
              <Field id="description" label="Description (public)" error={errors.description} className="sm:col-span-2">
                <Textarea value={f.description} onChange={(e) => set("description", e.target.value)} />
              </Field>
              <Field id="highlights" label="Highlights (one per line)" hint="Shown on the catalogue and product page." className="sm:col-span-2">
                <Textarea value={f.highlights} onChange={(e) => set("highlights", e.target.value)} />
              </Field>
              <fieldset className="sm:col-span-2">
                <legend className="mb-2 text-sm font-semibold">Year groups</legend>
                <div className="flex flex-wrap gap-4">
                  {([3, 4, 5, 6] as const).map((y) => (
                    <label key={y} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={f.yearGroups.includes(y)}
                        onChange={() => set("yearGroups", f.yearGroups.includes(y) ? f.yearGroups.filter((x) => x !== y) : [...f.yearGroups, y].sort())}
                      />
                      Year {y}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </section>

          <section aria-labelledby="price">
            <SectionTitle>
              <span id="price">Price and access</span>
            </SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="price" label="Price (£, incl. VAT)" error={errors.price} hint={<span className="inline-flex items-center gap-1">Shown with a <DemoTag>Demo price</DemoTag> tag until prices are confirmed.</span>}>
                <Input inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value)} />
              </Field>
              <Field id="access" label="Access length">
                <NativeSelect value={f.accessType} onChange={(e) => set("accessType", e.target.value as Product["accessType"])}>
                  <option value="lifetime">Lifetime</option>
                  <option value="fixed_days">Fixed duration (days)</option>
                  <option value="subscription">Subscription</option>
                </NativeSelect>
              </Field>
              {f.accessType === "fixed_days" && (
                <Field id="fixedDays" label="Number of days" error={errors.fixedDays}>
                  <Input inputMode="numeric" value={f.fixedDays} onChange={(e) => set("fixedDays", e.target.value.replace(/\D/g, ""))} />
                </Field>
              )}
              {f.accessType === "subscription" && (
                <Field id="interval" label="Billing interval">
                  <NativeSelect value={f.interval} onChange={(e) => set("interval", e.target.value as "month" | "year")}>
                    <option value="month">Monthly</option>
                    <option value="year">Yearly</option>
                  </NativeSelect>
                </Field>
              )}
              <Field id="seats" label="Child seats included">
                <Input type="number" min={1} max={6} value={f.childSeats} onChange={(e) => set("childSeats", Math.max(1, Number(e.target.value) || 1))} />
              </Field>
              {f.type === "plan" && (
                <Field id="extraChild" label="Extra child add-on (£ per period)" error={errors.extraChild} hint="Base plan covers the included seats; each extra child costs this.">
                  <Input inputMode="decimal" value={f.extraChild} onChange={(e) => set("extraChild", e.target.value)} />
                </Field>
              )}
              <label className="flex items-center gap-3 text-sm sm:col-span-2">
                <Switch checked={f.vatIncluded} onCheckedChange={(v) => set("vatIncluded", v)} label="Price includes VAT" />
                Price includes VAT (shown as &ldquo;incl. VAT&rdquo;)
              </label>
            </div>
          </section>

          <section aria-labelledby="unlocks">
            <SectionTitle>
              <span id="unlocks">Exactly what it unlocks</span>
            </SectionTitle>
            {errors.unlocks && (
              <p className="mb-3 text-sm font-medium text-danger" role="alert">
                {errors.unlocks}
              </p>
            )}
            <p className="mb-4 text-sm text-slate">Buying this product gives access to the items ticked below, and nothing else.</p>
            <div className="grid gap-8 md:grid-cols-3">
              <Picker title="Courses" items={opts.courses} selected={f.courseIds} onToggle={(id) => toggle("courseIds", id)} />
              <Picker
                title="Quizzes, diagnostics & mocks"
                items={opts.assessments.map((a) => ({ id: a.id, label: a.label, meta: a.kind }))}
                selected={f.assessmentIds}
                onToggle={(id) => toggle("assessmentIds", id)}
                onSelectAll={(ids) => set("assessmentIds", ids)}
                searchable
              />
              <Picker title="Workbooks" items={opts.workbooks} selected={f.workbookIds} onToggle={(id) => toggle("workbookIds", id)} />
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start" aria-label="Publishing">
          <div>
            <h2 className="mb-3 font-display text-lg font-bold">Status</h2>
            <div className="flex flex-col gap-2">
              {(["draft", "live"] as const).map((s) => (
                <label key={s} className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-staff)] px-1 py-1.5 text-sm">
                  <input type="radio" name="status" className="mt-1 accent-[var(--primary)]" checked={f.status === s} onChange={() => set("status", s)} />
                  <span>
                    <span className="font-semibold">{s === "live" ? "Live" : "Draft"}</span>
                    <span className="block text-slate">{s === "live" ? "Visible in the public catalogue and the parent shop." : "Hidden from parents. Safe to edit."}</span>
                  </span>
                </label>
              ))}
            </div>
            {f.type === "plan" && (
              <label className="mt-3 flex items-center gap-3 text-sm">
                <Switch checked={f.mostPopular} onCheckedChange={(v) => set("mostPopular", v)} label="Mark as most popular" />
                Mark as &ldquo;Most popular&rdquo;
              </label>
            )}
          </div>
          <div className="border-t border-line pt-5">
            <h2 className="mb-2 font-display text-lg font-bold">Summary</h2>
            <p className="font-display text-3xl font-bold tabular">
              {/^\d+(\.\d{1,2})?$/.test(f.price) ? formatGBP(Math.round(Number(f.price) * 100)) : "—"}
              {f.accessType === "subscription" && <span className="text-base font-medium text-slate">/{f.interval === "year" ? "year" : "month"}</span>}
            </p>
            <p className="mt-1 text-sm text-slate">
              {TYPE_LABEL[f.type]} · {accessLabel({ accessType: f.accessType, fixedDays: Number(f.fixedDays), interval: f.interval })} · {f.childSeats} child seat{f.childSeats === 1 ? "" : "s"}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="primary">{f.courseIds.length} courses</Badge>
              <Badge tone="primary">{f.assessmentIds.length} assessments</Badge>
              <Badge tone="primary">{f.workbookIds.length} workbooks</Badge>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}

function Picker({
  title,
  items,
  selected,
  onToggle,
  onSelectAll,
  searchable,
}: {
  title: string;
  items: { id: string; label: string; meta?: string }[];
  selected: string[];
  onToggle: (id: string) => void;
  onSelectAll?: (ids: string[]) => void;
  searchable?: boolean;
}) {
  const [q, setQ] = React.useState("");
  const shown = items.filter((i) => !q || i.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 flex w-full items-center justify-between text-sm font-semibold">
        {title} <span className="text-xs font-medium text-slate tabular">{selected.length} selected</span>
      </legend>
      {searchable && (
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter…" aria-label={`Filter ${title}`} className="h-9 pl-8 text-sm" />
        </div>
      )}
      {onSelectAll && (
        <div className="mb-1 flex gap-3 text-xs">
          <button type="button" className="font-semibold text-primary hover:underline" onClick={() => onSelectAll([...new Set([...selected, ...shown.map((s) => s.id)])])}>
            Select shown
          </button>
          <button type="button" className="font-semibold text-slate hover:underline" onClick={() => onSelectAll(selected.filter((s) => !shown.some((x) => x.id === s)))}>
            Clear shown
          </button>
        </div>
      )}
      <ul className="max-h-72 divide-y divide-line overflow-y-auto border-y border-line">
        {shown.map((i) => (
          <li key={i.id}>
            <label className="flex cursor-pointer items-start gap-2.5 py-2 text-sm hover:text-primary">
              <Checkbox checked={selected.includes(i.id)} onChange={() => onToggle(i.id)} className="mt-0.5 size-4" />
              <span className="min-w-0">
                {i.label}
                {i.meta && <span className="ml-1.5 text-xs capitalize text-slate">{i.meta}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
