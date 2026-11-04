"use client";
import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Download, ShieldAlert, ShieldCheck } from "lucide-react";
import { Mascot } from "@/components/brand";
import { KidLink, KidLoading } from "@/components/learner/kid-ui";
import { useService } from "@/lib/hooks";
import { resolveWorkbookDownload } from "@/lib/services/library";
import { formatDateTime } from "@/lib/utils";

export default function WorkbookDownloadPage() {
  return (
    <Suspense fallback={<KidLoading />}>
      <Resolver />
    </Suspense>
  );
}

function Resolver() {
  const token = useSearchParams().get("token") ?? "";
  const { data, loading } = useService(() => resolveWorkbookDownload(token), [token]);
  if (loading || !data) return <KidLoading label="Checking your link" />;

  if (!data.ok) {
    const msg = {
      expired: "This download link has run out of time. Links only last 5 minutes to keep workbooks private.",
      invalid: "This download link doesn't look right.",
      denied: "This workbook isn't in your learning space.",
    }[data.reason];
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <Mascot mood="think" className="w-32" />
        <h1 className="mt-3 flex items-center gap-2 text-4xl font-bold">
          <ShieldAlert className="size-8 text-amber-text" aria-hidden /> Access denied
        </h1>
        <p className="mt-2 max-w-md text-xl text-slate">{msg}</p>
        <KidLink href="/learn/workbooks" className="mt-6">
          Back to Workbooks
        </KidLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center py-10 text-center">
      <Mascot mood="wave" className="w-32" />
      <h1 className="mt-3 text-4xl font-bold">Your workbook is ready</h1>
      <p className="mt-2 text-xl text-slate">{data.workbook.title}</p>
      <a
        href={data.fileUrl}
        download
        className="mt-6 inline-flex min-h-16 items-center gap-3 rounded-3xl bg-primary px-10 text-2xl font-bold text-white shadow-[0_5px_0_0_#2a289a]"
      >
        <Download className="size-7" aria-hidden /> Download PDF
      </a>
      <p className="mt-4 flex items-center gap-2 text-sm text-slate">
        <ShieldCheck className="size-4 text-mint-text" aria-hidden /> Signed link (demo) valid until {formatDateTime(data.expiresAt)}
      </p>
      <KidLink href="/learn/workbooks" tone="white" className="mt-8">
        Back to Workbooks
      </KidLink>
    </div>
  );
}
