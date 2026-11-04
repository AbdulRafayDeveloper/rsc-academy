import Link from "next/link";
import { Logo, Mascot } from "@/components/brand";
import { buttonVariants } from "@/components/ui/variants";
import { Blob } from "@/components/marketing/mockups";

export default function NotFound() {
  return (
    <main id="main" className="relative flex min-h-dvh flex-col overflow-hidden bg-cream">
      <Blob variant={1} color="var(--coral)" className="absolute -right-40 -top-40 w-[30rem] opacity-80" />
      <div className="relative px-6 pt-6">
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
      </div>
      <div className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-start justify-center gap-6 px-6 py-16 sm:flex-row sm:items-center">
        <Mascot mood="think" className="w-32 shrink-0 sm:w-44" />
        <div>
          <p className="font-display text-[6rem] font-extrabold leading-none text-primary tabular">404</p>
          <h1 className="font-display text-4xl font-extrabold text-ink">This page has wandered off.</h1>
          <p className="mt-3 max-w-md text-lg text-slate">Fenn looked everywhere. The link may be old, or the page may have moved.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/" className={buttonVariants({ size: "lg" })}>
              Back to the homepage
            </Link>
            <Link href="/courses" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Browse courses
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
