"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Smile } from "lucide-react";
import { Logo } from "@/components/brand";
import { publicNav } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { buttonVariants } from "@/components/ui";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background,box-shadow] duration-300",
        scrolled ? "bg-cream/90 shadow-[0_1px_0_var(--line)] backdrop-blur" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-6 px-5 sm:px-8">
        <Link href="/" aria-label={`${siteConfig.fullName} home`} className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {publicNav.map((i) => {
              const active = pathname === i.href || pathname.startsWith(i.href + "/");
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative rounded-lg px-3 py-2 text-[15px] font-medium transition-colors hover:text-primary",
                      active ? "text-primary" : "text-ink",
                    )}
                  >
                    {i.label}
                    {active && <span className="absolute inset-x-3 -bottom-0.5 h-[3px] rounded-full bg-coral" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <Link href="/kids" className="group flex items-center gap-1.5 rounded-full px-3 py-2 text-[15px] font-semibold text-ink hover:text-primary">
            <Smile className="size-5 text-coral-text transition-transform group-hover:rotate-12" aria-hidden />
            Kids login
          </Link>
          <Link href="/login" className={buttonVariants({ variant: "ghost", size: "md" })}>
            Log in
          </Link>
          <Link href="/signup" className={buttonVariants({ variant: "primary", size: "md" })}>
            Get started
          </Link>
        </div>
        <button
          className="ml-auto inline-flex size-11 items-center justify-center rounded-xl text-ink hover:bg-primary-soft lg:hidden"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          <Menu className="size-6" />
        </button>
      </div>

      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-ink/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col overflow-y-auto bg-cream px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 shadow-[var(--shadow-float)]">
            <div className="flex items-center justify-between">
              <Logo />
              <button onClick={() => setOpen(false)} className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-primary-soft" aria-label="Close menu">
                <X className="size-6" />
              </button>
            </div>
            <nav aria-label="Mobile" className="mt-8">
              <ul className="flex flex-col">
                {publicNav.map((i, idx) => (
                  <li key={i.href} className="border-b border-line">
                    <Link href={i.href} className="flex items-baseline gap-3 py-4 font-display text-2xl font-bold text-ink hover:text-primary">
                      <span className="text-sm font-semibold text-coral-text tabular">0{idx + 1}</span>
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-auto flex flex-col gap-3 pt-8">
              <Link href="/kids" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                <Smile className="size-5" aria-hidden /> Kids login
              </Link>
              <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Log in
              </Link>
              <Link href="/signup" className={buttonVariants({ variant: "primary", size: "lg" })}>
                Get started
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
