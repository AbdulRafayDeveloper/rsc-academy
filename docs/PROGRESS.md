# Build progress

Live checklist following the build order. Status: ✅ done · 🔄 in progress · ⬜ not started.

| # | Step | Status | Notes |
|---|---|---|---|
| 0 | Verify repo (`rsc-academy`, branch `main`, remote origin), inspect files | ✅ | Empty repo, no commits; work committed locally on `main`, nothing pushed |
| 1 | Next.js (App Router, TS strict, Tailwind v4, `src/`, `@/*`), tokens, fonts, UI primitives | ✅ | Next 16.4, React 19.3; fonts Bricolage Grotesque / Plus Jakarta Sans / Lexend |
| 1b | `/design-system` page | 🔄 | Marketing/brand agent |
| 2 | Research docs, sitemap, page specs | 🔄 | `docs/research/COMPETITOR_MATRIX.md`, `docs/SITEMAP.md` |
| 3 | Demo data layer: types, seed, store, services, permissions, demo clock, toolbar, outbox | ✅ / 🔄 | Foundation done; outbox page by admin/demo agent |
| 3b | Seed content: 87 questions, 4 courses, lessons, assessments, workbooks, revision rules | ✅ | All numeric answers recomputed by unit tests |
| 3c | Demo assets: 4 PDFs, captions, placeholder video | ✅ | `npm run seed:assets` (ffmpeg found, MP4 generated) |
| 4 | Public site, catalogue, pricing, product detail, legal, sample lesson | 🔄 | |
| 5 | Auth: parent sign-up/verify/login/reset, staff login + MFA, kids login, who's learning | 🔄 | Auth service done; pages in progress |
| 6 | Checkout (demo Stripe), webhooks, entitlements, receipts, subscription lifecycle | 🔄 | Entitlements + scheduler done |
| 7 | Parent Portal (9 menu items) | 🔄 | |
| 8 | Learner Portal + library + video player + workbooks | 🔄 | |
| 9 | Assessment engine: quizzes, diagnostic, timed mocks, results, revision | 🔄 | Marking engine done and unit-tested |
| 10 | Studio (8 menu items) | 🔄 | |
| 11 | Admin Console (14 menu items) + webhook simulator | 🔄 | |
| 12 | SEO, icons, manifest, OG image, structured data | 🔄 | |
| 13 | Responsive, accessibility and no-boxes design review | ⬜ | `docs/DESIGN_REVIEW.md` |
| 14 | Unit + Playwright tests | 🔄 | Unit: 149 passing. Playwright not installed in this run |
| 15 | `/demo` guide and feedback export | 🔄 | |
| 16 | Final audit of `SCOPE_TRACEABILITY.md`; build, lint, typecheck, tests green | ⬜ | |
