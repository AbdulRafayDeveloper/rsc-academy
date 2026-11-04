import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { AVATAR_IDS, Avatar, DrawnArrow, DrawnCircle, DrawnTick, Logo, Mascot, Scribble } from "@/components/brand";
import { DesignSystemInteractive } from "@/components/marketing/design-system-interactive";
import { Blob, ProductObject, Wave } from "@/components/marketing/mockups";
import { AfterPilotBadge, Badge, DemoTag, EmptyState, Figure, FigureRow, Progress, SectionTitle, TopicStatus } from "@/components/ui";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const COLOURS = [
  ["ink", "#16163F", "Main text, dark sections", "text-white"],
  ["primary", "#3D3BBE", "Buttons, links, active nav", "text-white"],
  ["primary-soft", "#ECEBFF", "Tinted surfaces", "text-ink"],
  ["coral", "#FF7A59", "Highlights, illustration (dark text only)", "text-ink"],
  ["sun", "#FFC83D", "Stars, celebration", "text-ink"],
  ["mint", "#22C08A", "Success, secure (text: #0F7F5C)", "text-ink"],
  ["amber", "#F5A524", "Needs practice (text: #8A5200)", "text-ink"],
  ["sky", "#4CC3FF", "Learner accents, info", "text-ink"],
  ["cream", "#FFF8EF", "Public site background", "text-ink"],
  ["lavender", "#F6F5FF", "Parent & staff backgrounds", "text-ink"],
  ["slate", "#5B5F7A", "Muted text", "text-white"],
  ["danger", "#D33C3C", "Errors, destructive only", "text-white"],
] as const;

const CONTRAST = [
  ["Ink on white", "17.20 : 1", "AAA"],
  ["Ink on cream", "16.32 : 1", "AAA"],
  ["White on primary", "8.18 : 1", "AAA"],
  ["Slate on white", "6.24 : 1", "AA"],
  ["Ink on coral", "6.70 : 1", "AA"],
  ["Ink on sun", "11.13 : 1", "AAA"],
  ["Coral-text on cream", "5.32 : 1", "AA"],
  ["Amber-text on amber-soft", "5.63 : 1", "AA"],
  ["White on danger", "4.69 : 1", "AA"],
  ["Mint-text on mint-soft", "4.39 : 1", "Large only"],
];

export default function DesignSystemPage() {
  return (
    <main id="main" className="min-h-dvh bg-white">
      <header className="border-b border-line bg-cream">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <Logo />
          <span className="text-sm text-slate">Internal reference · noindex · see docs/DESIGN_SYSTEM.md</span>
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-20 px-6 py-14">
        <div>
          <h1 className="font-display text-5xl font-extrabold text-ink">Design system</h1>
          <p className="mt-3 max-w-2xl text-lg text-slate">
            One palette, one type system, one illustration style. Containers only for real objects; sections are shaped by type, rules, colour
            fields and hand-drawn marks.
          </p>
        </div>

        <section>
          <SectionTitle>Colour tokens</SectionTitle>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
            {COLOURS.map(([name, hex, use, txt]) => (
              <li key={name}>
                <div className={`flex h-20 items-end rounded-[1.25rem] p-3 text-sm font-bold ring-1 ring-line ${txt}`} style={{ background: hex }}>
                  {hex}
                </div>
                <div className="mt-2 font-semibold text-ink">{name}</div>
                <div className="text-sm text-slate">{use}</div>
              </li>
            ))}
          </ul>
          <table className="mt-10 w-full max-w-xl text-left text-sm">
            <caption className="mb-2 text-left font-semibold text-ink">Checked pairings (WCAG 2.2)</caption>
            <tbody>
              {CONTRAST.map(([p, r, l]) => (
                <tr key={p} className="border-b border-line">
                  <th scope="row" className="py-2 font-medium text-ink">{p}</th>
                  <td className="py-2 tabular text-slate">{r}</td>
                  <td className="py-2"><Badge tone={l === "Large only" ? "warning" : "success"}>{l}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <SectionTitle>Typography</SectionTitle>
          <div className="space-y-5">
            <p className="font-display text-6xl font-extrabold tracking-tight text-ink">Bricolage Grotesque · display</p>
            <p className="font-display text-4xl font-bold italic text-primary">Mixed sizes, one italic word</p>
            <p className="text-lg text-ink">Plus Jakarta Sans · UI and body text for parents and staff. 16–18px body, generous line height.</p>
            <p className="font-kid text-2xl text-ink">Lexend · Learner Portal, 18px+ body, 20px+ buttons</p>
            <p className="font-display text-5xl font-extrabold text-ink tabular">£19.99 · 74% · 44:59</p>
            <p className="text-sm text-slate">Tabular numbers for prices, scores and timers.</p>
          </div>
        </section>

        <DesignSystemInteractive />

        <section>
          <SectionTitle>Badges & status</SectionTitle>
          <div className="flex flex-wrap items-center gap-3">
            <Badge>Neutral</Badge>
            <Badge tone="primary">Primary</Badge>
            <Badge tone="success">Active</Badge>
            <Badge tone="warning">Grace period</Badge>
            <Badge tone="danger">Failed</Badge>
            <Badge tone="info">In review</Badge>
            <DemoTag>Demo price</DemoTag>
            <AfterPilotBadge />
            <TopicStatus pct={88} />
            <TopicStatus pct={66} />
            <TopicStatus pct={41} />
            <TopicStatus pct={41} kid />
          </div>
        </section>

        <section>
          <SectionTitle>Figures (not KPI boxes) & list rows</SectionTitle>
          <FigureRow>
            <Figure label="Latest mock" value="74%" hint="+8 since last" tone="good" />
            <Figure label="Lessons done" value="16" />
            <Figure label="Needs practice" value="1" hint="Fractions" tone="warn" />
          </FigureRow>
          <ul className="mt-10 divide-y divide-line border-y border-line">
            {[
              { a: "fox" as const, n: "Ayaan", y: "Year 5", s: 74 },
              { a: "panda" as const, n: "Zara", y: "Year 3", s: 82 },
            ].map((r) => (
              <li key={r.n} className="flex items-center gap-4 py-4">
                <Avatar id={r.a} size={44} />
                <div className="flex-1">
                  <div className="font-semibold text-ink">{r.n}</div>
                  <div className="text-sm text-slate">{r.y}</div>
                </div>
                <div className="w-40">
                  <Progress value={r.s} tone="mint" label={`${r.n} progress`} />
                </div>
                <span className="w-12 text-right font-semibold tabular text-ink">{r.s}%</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionTitle>Empty state</SectionTitle>
          <EmptyState
            title="No purchases yet"
            body="When you buy a workbook, mock pack or plan, it will appear here."
            illustration={<Inbox className="size-12 text-primary/40" aria-hidden />}
          />
          <EmptyState title="Nothing to revise right now!" body="Fenn will add revision here if a topic needs practice." illustration={<Mascot className="w-24" />} />
        </section>

        <section>
          <SectionTitle>Brand: avatars, mascot, objects</SectionTitle>
          <div className="flex flex-wrap items-end gap-4">
            {AVATAR_IDS.map((a) => (
              <Avatar key={a} id={a} size={64} label={a} />
            ))}
            <Mascot className="w-28" />
            <Mascot mood="wave" className="w-28" />
            <Mascot mood="think" className="w-28" />
          </div>
          <div className="mt-8 flex flex-wrap items-end gap-8">
            {(["workbook", "mock_pack", "course", "bundle", "plan"] as const).map((t) => (
              <ProductObject key={t} type={t} />
            ))}
          </div>
        </section>

        <section>
          <SectionTitle>Human touches</SectionTitle>
          <div className="grid gap-10 sm:grid-cols-2">
            <div>
              <p className="relative inline-block font-display text-4xl font-extrabold text-ink">
                Hand underline
                <Scribble className="absolute -bottom-2 left-0" />
              </p>
            </div>
            <div>
              <p className="relative inline-block px-4 py-2 font-display text-3xl font-extrabold text-ink">
                Drawn circle
                <DrawnCircle />
              </p>
            </div>
            <div className="flex items-center gap-3 font-display text-xl font-bold italic text-ink">
              annotation note <DrawnArrow />
            </div>
            <div className="flex items-center gap-3 font-display text-xl font-bold text-ink">
              <DrawnTick className="size-8" /> Hand-drawn tick
            </div>
            <div className="relative h-40 overflow-hidden rounded-[1.75rem] bg-cream">
              <Blob variant={1} className="absolute -right-10 -top-10 w-48" />
              <Blob variant={2} color="var(--sun)" className="absolute -bottom-12 left-6 w-36" />
              <span className="absolute left-5 top-5 font-display font-bold text-ink">Organic blobs bleeding off the edge</span>
            </div>
            <div className="overflow-hidden rounded-[1.75rem]">
              <div className="h-16 bg-white" />
              <Wave color="var(--sky)" />
              <div className="h-12 bg-sky" />
            </div>
            <div className="flex items-center gap-4">
              <span className="-rotate-6 rounded-md bg-sun px-3 py-1.5 font-display font-bold text-ink shadow-[var(--shadow-lift)]">sticker</span>
              <span className="font-display text-8xl font-extrabold leading-none text-primary">4</span>
              <span className="text-slate">oversized numeral</span>
            </div>
            <div className="grain flex h-24 items-center justify-center rounded-[1.75rem] bg-cream font-display font-bold text-ink">Subtle paper grain</div>
          </div>
        </section>

        <section>
          <SectionTitle>Radius, shadow, motion</SectionTitle>
          <ul className="space-y-2 text-slate">
            <li>Radius: public & learner 16–28px (--radius-soft, --radius-blob); staff 8–12px (--radius-staff).</li>
            <li>Shadow: --shadow-lift (hover, stickers), --shadow-float (devices, dialogs).</li>
            <li>Motion: 150ms UI, 300–600ms reveals, ease-out; everything disabled under prefers-reduced-motion.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
