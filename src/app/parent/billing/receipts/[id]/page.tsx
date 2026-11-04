"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { Logo } from "@/components/brand";
import { Button, DemoTag, ErrorState, PageSkeleton } from "@/components/ui";
import { useService } from "@/lib/hooks";
import { getReceipt } from "@/lib/services/parent";
import { siteConfig } from "@/config/site";
import { formatDateTime, formatGBP } from "@/lib/utils";

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading, reload } = useService(() => getReceipt(id), [id]);
  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState error={error ?? "Not found"} onRetry={reload} />;
  const { receipt: r } = data;
  return (
    <div>
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link href="/parent/billing" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> Subscription & Billing
        </Link>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden /> Print or save as PDF
        </Button>
      </div>
      <article className="mx-auto max-w-2xl bg-white p-8 shadow-[var(--shadow-lift)] ring-1 ring-line sm:p-12 print:shadow-none print:ring-0">
        <header className="flex items-start justify-between border-b border-line pb-6">
          <Logo />
          <div className="text-right">
            <h1 className="font-display text-2xl font-bold text-ink">Receipt</h1>
            <p className="font-mono text-sm text-slate">{r.number}</p>
            <DemoTag className="mt-1">Demo receipt</DemoTag>
          </div>
        </header>
        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-slate">Billed to</dt>
            <dd className="font-semibold text-ink">{data.parentName}</dd>
            <dd className="text-slate">{data.parentEmail}</dd>
          </div>
          <div className="text-right">
            <dt className="text-slate">Date paid</dt>
            <dd className="font-semibold text-ink">{formatDateTime(r.issuedAt)}</dd>
            {data.card && <dd className="text-slate">{data.card}</dd>}
          </div>
        </dl>
        <table className="mt-8 w-full text-sm">
          <thead className="border-b border-ink text-left">
            <tr>
              <th scope="col" className="py-2">Description</th>
              <th scope="col" className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <td className="py-3 text-ink">{r.description}</td>
              <td className="py-3 text-right tabular">{formatGBP(r.amountPence)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td className="pt-3 text-slate">Net</td>
              <td className="pt-3 text-right tabular">{formatGBP(r.amountPence - r.vatPence)}</td>
            </tr>
            <tr>
              <td className="text-slate">VAT at {data.vatRate}%</td>
              <td className="text-right tabular">{formatGBP(r.vatPence)}</td>
            </tr>
            <tr className="font-display text-lg font-bold">
              <td className="pt-2">Total paid (incl. VAT)</td>
              <td className="pt-2 text-right tabular">{formatGBP(r.amountPence)}</td>
            </tr>
          </tfoot>
        </table>
        <footer className="mt-10 border-t border-line pt-4 text-xs text-slate">
          {siteConfig.name} by {siteConfig.parentBrand}. Questions? {siteConfig.supportEmail}. VAT number to be confirmed (demo). This is a
          demo receipt: no real payment was taken.
        </footer>
      </article>
    </div>
  );
}
