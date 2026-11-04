"use client";
import * as React from "react";
import { Download, FileText, ShieldCheck } from "lucide-react";
import { Mascot } from "@/components/brand";
import { KidButton, KidError, KidLoading } from "@/components/learner/kid-ui";
import { useRouter } from "next/navigation";
import { useService } from "@/lib/hooks";
import { createWorkbookLink, getMyWorkbooks } from "@/lib/services/library";
import { cn, formatDateTime } from "@/lib/utils";

const PAPER = ["bg-sky-soft -rotate-2", "bg-coral-soft rotate-1", "bg-mint-soft -rotate-1", "bg-sun-soft rotate-2"];

export default function WorkbooksPage() {
  const { data, error, loading, reload } = useService(() => getMyWorkbooks());
  const [links, setLinks] = React.useState<Record<string, { url: string; expiresAt: string }>>({});
  const [busy, setBusy] = React.useState<string>();
  const router = useRouter();
  if (loading) return <KidLoading />;
  if (error || !data) return <KidError error={error ?? new Error("Not found")} onRetry={reload} />;

  const getLink = async (id: string) => {
    setBusy(id);
    try {
      const l = await createWorkbookLink(id);
      setLinks((s) => ({ ...s, [id]: l }));
      router.push(l.url);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-4xl font-bold sm:text-5xl">Workbooks</h1>
        <p className="mt-2 text-xl text-slate">Print them out and practise with a pencil.</p>
      </div>
      {data.length === 0 ? (
        <div className="flex flex-col items-center py-6 text-center">
          <Mascot mood="think" className="w-32" />
          <p className="mt-4 max-w-md text-xl text-slate">No workbooks here yet. Ask your grown-up if you&apos;d like one.</p>
        </div>
      ) : (
        <ul className="flex flex-wrap gap-x-10 gap-y-12">
          {data.map((w, i) => (
            <li key={w.id} className="flex w-60 flex-col items-start">
              <div className={cn("relative grid h-64 w-48 place-items-center shadow-[8px_10px_0_0_rgb(22_22_63/0.07)]", PAPER[i % PAPER.length])}>
                <span aria-hidden className="absolute right-0 top-0 size-10 bg-white/70 [clip-path:polygon(0_0,100%_100%,0_100%)]" />
                <FileText className="size-14 text-ink/40" aria-hidden />
                <span className="absolute inset-x-4 bottom-5 text-center text-base font-bold leading-snug">{w.title}</span>
              </div>
              <p className="mt-4 text-lg text-slate">{w.pages} pages</p>
              <KidButton onClick={() => getLink(w.id)} disabled={busy === w.id} className="mt-2">
                <Download className="size-6" aria-hidden /> {busy === w.id ? "Getting it…" : "Download"}
              </KidButton>
              {links[w.id] && (
                <p className="mt-2 text-sm text-slate">Link expires {formatDateTime(links[w.id].expiresAt)}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="flex items-start gap-2 text-sm text-slate">
        <ShieldCheck className="size-4 shrink-0 text-mint-text" aria-hidden />
        Secure download (demo): each download uses a private, signed link that expires after 5 minutes.
      </p>
    </div>
  );
}
