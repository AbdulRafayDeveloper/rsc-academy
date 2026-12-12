# Raising Successful Children Online Academy: clickable MVP prototype

The MVP of **Raising Successful Children (RSC)**, the product built in the Raising Successful Children Online Academy project. It is a private, paid online academy for KS2 maths (Years 3 to 5) and 11+ maths, for UK families.

> **Moving from demo to production, module by module.** Authentication is real: accounts, passwords, PINs and sessions live in MongoDB behind the Next.js API (`src/app/api`, `src/server`). The other modules (purchases, learning, progress, content, email) still run on demo data in your browser (`localStorage`) until their phase. See `../ARCHITECTURE_STANDARDS.md` for how the code is organised.

One-line flow: **Parent buys → Child learns and tests → System marks → Parent sees results → Founder does not need to run every session.**

## Run it

```bash
npm install
cp .env.example .env.local          # fill in MONGODB_URI, JWT secrets and the seed passwords
npm run db:seed                     # creates the admin account and the database indexes
npm run db:seed -- --families       # development only: also creates the families below
npm run seed:assets                 # generates demo PDFs, captions and (if ffmpeg is installed) a placeholder lesson video
npm run dev                         # http://localhost:3000
```

Open **http://localhost:3000/demo** for the guided walkthrough.

## Development accounts (`npm run db:seed -- --families`)

Parents use the password in `SEED_FAMILY_PASSWORD`; the admin uses `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

| Who | Login | Notes |
|---|---|---|
| Parent: Sarah | `sarah@rsc-academy.test` | Monthly Plan for 2 children: **Ayaan** (fox, Year 5, PIN `1234`) and **Zara** (panda, Year 3, PIN `5678`). Family code `FAM-7K2Q` |
| Parent: Nadia | `nadia@rsc-academy.test` | No children or purchases yet. Family code `FAM-3MPX` |
| Parent: James | `james@rsc-academy.test` | Subscription in grace period. **Leo** (PIN `1111`). Family code `FAM-4TRL` |
| Parent: Emma | `emma@rsc-academy.test` | **Mia** (PIN `2222`) is locked after 5 wrong PINs. Family code `FAM-8BNC` |
| Admin: Daniel | `SEED_ADMIN_EMAIL` | Sign in at `/staff/login`. There is no admin sign-up |

Sign-in: parents at `/login` (or `/signup`), children at `/kids` (family code, picture, PIN) or "Who's learning?" on a signed-in parent's device, admin at `/staff/login`. Email verification and password reset come with the email (Resend) module.

**Phase 1 cleanup:** there is no teacher portal, no review/approval step, no version history screen, no staff roles, no MFA, no email-template editor, no support tickets, no reports page, no revision-rules page, no settings page, no refunds (Phase 2), no data download and no notifications. Parents get one Customer Support page. The admin creates content and publishes it directly. See `docs/PHASE1_CLEANUP.md`.

Demo checkout cards: `4242 4242 4242 4242` succeeds and `4000 0000 0000 0002` is declined. No card data is stored, only the brand and last 4 digits.

## Demo controls

A floating **Demo** button (bottom left) opens the demo toolbar:

- **Demo clock**: advance by 1 day, 7 days or 1 month. This runs the demo scheduler: renewals, failed renewals, grace period then pause, cancel at period end, fixed-duration access expiry, reset-link expiry, reminder and weekly-summary emails.
- **Drop connection**: simulates Wi-Fi loss during a timed mock (offline banner, answers queued, resume on reconnect).
- **Email Outbox** (`/demo/outbox`): every email the system "sent", rendered as branded HTML.
- **Reset data**: restores the original demo data (purchases, progress, content). Accounts are not affected.

Set `NEXT_PUBLIC_DEMO_MODE=false` to hide demo controls.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm test` | Vitest unit tests (marking, entitlements, permissions, timer, seed answers, seed integrity) |
| `npm run test:e2e` | Playwright end-to-end tests (Playwright must be installed: `npm i -D @playwright/test && npx playwright install`) |
| `npm run db:seed` | Creates the admin account and database indexes (`-- --families` adds the development families) |
| `npm run seed:assets` | Generates `public/demo/workbooks/*.pdf`, `public/demo/lesson.vtt`, `public/demo/lesson.mp4` (ffmpeg optional) |
| `npm run format` | Prettier |

## Environment variables (names only)

See `.env.example`:

- `NEXT_PUBLIC_SITE_URL`: public base URL (default `http://localhost:3000`)
- `NEXT_PUBLIC_DEMO_MODE`: `true` / `false` (default `true`)

## Folder structure

```
src/
  app/                 routes: public site, (auth), checkout, parent, learn, admin (incl. content), demo, design-system
  components/          ui/ (primitives), brand/ (logo, avatars, mascot, hand-drawn marks),
                       shared/ (app shell, demo toolbar, access screens), marketing/, parent/, learner/, content/ (admin content editors), admin/
  config/              site.ts (all brand strings), navigation.ts (parent and admin menus)
  lib/
    demo-db/           schema seed (seed/content.ts, seed/questions.ts, seed/index.ts), store.ts (Zustand + localStorage), clock.ts, hash.ts
    services/          async service layer: auth, entitlements, checkout, webhooks, scheduler, marking, email, audit, ...
    permissions.ts     staff permission matrix
    hooks.ts           useService / useSession / useNow / useHydrated
  types/               domain types (the shared contract)
public/demo/           generated demo PDFs, captions, placeholder video
scripts/               seed-assets.mjs
tests/unit/            Vitest
docs/                  OPEN_ITEMS, PROGRESS, SCOPE_TRACEABILITY, TEST_REPORT, DESIGN_SYSTEM, SITEMAP, SEO_CHECKLIST, research/
```

## Swapping the demo layer for the real backend later

Pages never touch the store. They call **async service functions** in `src/lib/services/*`, which have typed inputs and outputs and a small artificial latency. To go live, re-implement each service as API calls to the Node.js/PostgreSQL backend without changing pages:

| Demo piece | Real replacement |
|---|---|
| `lib/demo-db/store.ts` (localStorage) | PostgreSQL behind a Node.js API; services become `fetch()` calls |
| `services/auth.ts` (hashed demo passwords, demo cookie) | Server sessions / JWT with argon2 or bcrypt, real email verification, TOTP MFA for staff |
| `services/checkout.ts` demo checkout page | **Stripe Checkout** sessions (GBP, VAT via Stripe Tax) and **Stripe Billing** for subscriptions; Customer Portal for card and plan changes |
| `services/webhooks.ts` + webhook simulator | Real Stripe webhook endpoint with signature verification; keep the same idempotency rule (store processed event IDs) |
| `services/scheduler.ts` + demo clock | Stripe renewal events plus a server cron for reminders, grace periods and weekly summaries |
| Lesson player with `/demo/lesson.mp4` and "signed URL" text | **Bunny Stream** or **Vimeo** private videos with signed, expiring playback tokens |
| Workbook "signed link" | **S3-compatible private storage** with pre-signed URLs (short expiry) checked against entitlements server-side |
| `services/email.ts` + `/demo/outbox` | **Resend** or **SendGrid** transactional templates |
| `services/audit.ts` | Append-only audit table written server-side |

Business rules (entitlements, marking, revision rules, versioning, permissions) are pure functions and can move to the server unchanged.

## Notes

- British English, GBP and UK dates throughout. All prices are **demo prices** (see `docs/OPEN_ITEMS.md`).
- No deployment and no push: this repository is committed locally only.
