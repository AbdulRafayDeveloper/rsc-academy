import Link from "next/link";
import { Logo, DrawnTick } from "@/components/brand";
import { siteConfig } from "@/config/site";

const cols = [
  {
    title: "Learn",
    links: [
      { href: "/courses", label: "Courses & workbooks" },
      { href: "/pricing", label: "Plans & pricing" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/sample-lesson", label: "Try a sample lesson" },
    ],
  },
  {
    title: "Families",
    links: [
      { href: "/signup", label: "Create an account" },
      { href: "/login", label: "Parent log in" },
      { href: "/kids", label: "Kids login" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about", label: "Our story" },
      { href: "/contact", label: "Contact us" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <svg className="absolute -right-24 -top-24 w-[28rem] opacity-[0.07]" viewBox="0 0 200 200" aria-hidden>
        <path d="M44 -5c40 0 70 30 90 60s60 40 60 80-40 70-90 70S10 170 10 120 4-5 44-5z" fill="#fff" />
      </svg>
      <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo mono="white" />
            <p className="mt-5 max-w-sm font-display text-2xl font-bold leading-snug">
              Maths that clicks, at home. <span className="text-sun">One workbook or the whole year.</span>
            </p>
            <p className="mt-4 text-sm text-white/65">
              {siteConfig.name} is the online academy from {siteConfig.parentBrand}. {siteConfig.pilotLine}.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {cols.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-sun">{c.title}</h2>
                <ul className="mt-4 space-y-2.5">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-[15px] text-white/80 underline-offset-4 hover:text-white hover:underline">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-14 border-t border-white/15 pt-8">
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">Child safety, in short</h2>
          <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/85">
            {["Nickname-only profiles", "PIN login, no child email", "No chat, no ads, no leaderboards", "No tracking on learner pages", "Parents control everything"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <DrawnTick className="size-5" color="var(--mint)" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 flex flex-col gap-3 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {siteConfig.parentBrand}. Prices shown are demo prices.
          </p>
          <p>
            Questions? <a href={`mailto:${siteConfig.supportEmail}`} className="text-white/80 underline underline-offset-4 hover:text-white">{siteConfig.supportEmail}</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
