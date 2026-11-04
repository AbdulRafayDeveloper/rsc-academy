import { AlertTriangle } from "lucide-react";

export function LegalPage({
  title,
  version,
  intro,
  sections,
}: {
  title: string;
  version: string;
  intro: string;
  sections: { id: string; title: string; body: React.ReactNode }[];
}) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-sm font-bold text-amber-text">
          <AlertTriangle className="size-4" aria-hidden /> Draft, pending legal review
        </span>
        <span className="text-sm text-slate">Version {version}</span>
      </div>
      <h1 className="mt-5 font-display text-5xl font-extrabold tracking-tight text-ink sm:text-6xl">{title}</h1>
      <p className="mt-4 max-w-3xl text-lg text-slate">{intro}</p>
      <div className="mt-12 grid gap-12 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate">On this page</p>
          <ol className="mt-3 space-y-2 border-l border-ink/15 pl-4 text-[15px]">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-slate hover:text-primary">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="legal-prose max-w-3xl">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28">
              <h2>
                {i + 1}. {s.title}
              </h2>
              {s.body}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
