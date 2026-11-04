# SEO checklist

## Implemented
- [x] `metadataBase` from `NEXT_PUBLIC_SITE_URL` (default `http://localhost:3000`), title template `%s | RSC Digital Academy` (root layout).
- [x] Unique title + description per public page, written for UK intent (e.g. "KS2 Maths Courses, 11+ Mock Tests & Workbooks", "Free Sample Maths Lesson").
- [x] Canonical URL on every public page (`alternates.canonical`).
- [x] `lang="en-GB"`, Open Graph locale `en_GB`, Twitter `summary_large_image`.
- [x] Dynamic branded Open Graph image (`src/app/opengraph-image.tsx`, next/og).
- [x] `sitemap.ts`: public pages + live product pages only.
- [x] `robots.ts`: allow public; disallow `/parent`, `/learn`, `/studio`, `/admin`, `/checkout`, `/demo`, `/design-system`, `/staff`, and auth pages (`/login`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-password`, `/kids`, `/who-is-learning`).
- [x] `noindex, nofollow` on portal layouts (parent/studio/admin) and `/design-system`. Other panels (learn, auth, checkout, demo) must set the same in their layouts.
- [x] Web manifest with theme colour, 192/512 PNG icons, maskable icon; `icon.svg`, `apple-icon.png` (180×180), `favicon.ico`.
- [x] JSON-LD: EducationalOrganization + WebSite (all marketing pages), BreadcrumbList (inner pages), FAQPage (`/faq`), Course (product pages that include a course), Product/Offer in GBP (product pages).
- [x] Premium content never rendered publicly: product pages show curriculum **titles only**; the sample lesson uses its own taster questions.
- [x] Fonts via next/font with `display: swap`; illustrations are inline SVG (no layout shift, no image requests in the hero).

## Needs the real domain / real data before launch
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the production domain (affects canonical, sitemap, OG and JSON-LD URLs).
- [ ] Confirm final brand name ("Raising Successful Children" vs "Access with Ease") in `src/config/site.ts`; regenerate icons if the logo changes (`node scripts/brand-icons.mjs`).
- [ ] **Confirm real prices** before keeping `Product`/`Offer` JSON-LD (currently demo prices, see TODO in `src/app/(marketing)/courses/[slug]/page.tsx`).
- [ ] Real support/safeguarding emails (placeholders `support@example.com`, `safeguarding@example.com`).
- [ ] Register in Google Search Console and Bing Webmaster Tools; submit the sitemap.
- [ ] Add social profile URLs to Organization `sameAs` once they exist (none invented).
- [ ] Founder story copy and real About content from Shola.
- [ ] Legal review of Terms and Privacy (currently drafts).
- [ ] Re-check Core Web Vitals on the production host.
