# Scope traceability

Every MVP requirement → route(s) → main component(s) → demo logic → test → status.

Status key: **Built (pending verification)** = implemented in the planned location, still awaiting the coordinator's line-by-line audit. **Verified** = checked in the running app and/or covered by a passing test. **Preview (P1)** = badged "After pilot".

Unit tests live in `tests/unit/` (Vitest, passing). E2E names refer to the planned Playwright suite (`tests/e2e/`), **not run in this build** (see `TEST_REPORT.md`).

## Functional requirements

| ID | Pri | Requirement | Route(s) | Main component(s) | Demo logic | Test | Status |
|---|---|---|---|---|---|---|---|
| M1.1 | P0 | Home, About, How it works, FAQ, Contact, Terms, Privacy | `/`, `/about`, `/how-it-works`, `/faq`, `/contact`, `/terms`, `/privacy` | `components/marketing/*` | Contact → demo ticket (`services/support.ts`) | e2e `smoke-public` | Built (pending verification) |
| M1.2 | P0 | Catalogue of live products only; premium content not public; portals noindex | `/courses`, `/courses/[slug]`, `/pricing` | `components/marketing/catalogue*` | `db.products` filtered `status === "live"`; `robots.ts`, portal layouts `robots: noindex` | unit `seed integrity: draft products exist`; e2e `smoke-public`, `seo-noindex` | Built (pending verification) |
| M1.3 | P1 | Sample lesson + 3-question taster | `/sample-lesson` | `components/marketing/sample-lesson*` | Pure marking (`services/marking.ts`) | e2e `sample-lesson` | Preview (P1) |
| M2.1 | P0 | Parent sign-up + email verification; unverified cannot buy | `/signup`, `/verify-email`, `/checkout/[productId]` | sign-up form, verify gate | `services/auth.ts` `parentSignUp`, `verifyEmail`, `resendVerification`; checkout gate | e2e `flow-a-signup-to-assign` | Built (pending verification) |
| M2.2 | P0 | Login, logout, forgot/reset (30 min expiry), no enumeration | `/login`, `/forgot-password`, `/reset-password` | auth forms | `auth.ts` `forgotPassword` (neutral message), `checkResetToken`, `resetPassword` | e2e `auth-reset-expiry` | Built (pending verification) |
| M2.3 | P0 | Staff roles, each sees only own menus and data | `/studio/*`, `/admin/*` | `components/shared/app-shell.tsx` | `lib/permissions.ts`, `config/navigation.ts` `requiredPermFor`, `_base.ts` `requireStaff` | **unit `permission matrix` (passing)**; e2e `role-menus` | Built (pending verification) |
| M2.4 | P0 | Staff MFA (6-digit, demo code shown) | `/staff/login`, `/staff/mfa` | staff auth pages | `auth.ts` `staffLogin`, `staffVerifyMfa`; shell redirects if `!mfaPassed` | e2e `staff-mfa` | Built (pending verification) |
| M2.5 | P0 | Consent + policy version + timestamp | `/signup`, `/parent/settings` | consent checkboxes, consent record | `Parent.consent` set in `parentSignUp` | e2e `flow-a-signup-to-assign` | Built (pending verification) |
| M3.1 | P0 | Add/edit/remove children (nickname, year, avatar) | `/parent/children`, `/parent/children/[id]` | add-child form (data-minimisation note) | parent services (`services/parent.ts`) | e2e `children-crud` | Built (pending verification) |
| M3.2 | P0 | Child login: Who's learning + PIN; Kids login with family code | `/who-is-learning`, `/kids` | avatar picker, PIN pad | `auth.ts` `childPinLogin`, `lookupFamily`, `rememberedFamilyCode` | e2e `child-family-code-login` | Built (pending verification) |
| M3.3 | P0 | Child session restricted; parent pages need password | any non-`/learn` route | `components/shared/access-denied.tsx` `AskAGrownUp` | `AppShell` guard, `auth.ts` `parentReauth`, `requireChildAccess` | e2e `child-restriction` | Built (pending verification) |
| M3.4 | P0 | 5 wrong PINs lock; parent sees activity log | `/kids`, `/parent/children`, `/parent/settings` | lock state, activity log | `childPinLogin` lockout (settings.pinLockoutCount), `db.loginActivity` | e2e `pin-lockout` | Built (pending verification) |
| M3.5 | P1 | Magic link / QR login | `/parent/children` | QR preview modal | none (preview) | n/a | Preview (P1) |
| M4.1 | P0 | Admin creates products without a developer | `/admin/products`, `/admin/products/[id]` | product editor | admin product service | e2e `admin-products` | Built (pending verification) |
| M4.2 | P0 | Product defines exactly what it unlocks | `/admin/products/[id]`, `/courses/[slug]` | unlocks picker | `Product.unlocks`, `services/entitlements.ts` | **unit `checklist #1` (passing)**; e2e `checklist-01-buy-one-workbook` | Built (pending verification) |
| M4.3 | P0 | Assign purchases to a child; seats | `/parent/children`, `/parent/purchases` | assign dialog with seat count | `entitlements.ts` `seatInfo`, `childAccess` | **unit `checklist #3` (passing)**; e2e `checklist-03-two-children` | Built (pending verification) |
| M4.4 | P0 | Access start/end, ends automatically | `/parent/purchases` | access dates | `isEntitlementActive`, `services/scheduler.ts` + demo clock | **unit `entitlement dates` (passing)** | Built (pending verification) |
| M4.5 | P1 | Coupons, configurable bundles | checkout coupon field, admin Coupons tab | preview | none | n/a | Preview (P1); bundles live as products |
| M5.1 | P0 | Demo Stripe Checkout, GBP, VAT; 4242 success, 0002 decline | `/checkout/[productId]`, `/checkout/success`, `/checkout/failed` | demo checkout page | `services/checkout.ts` (stores brand + last 4 only) | **unit `no full card numbers` (passing)**; e2e `flow-a`, `checklist-08` | Built (pending verification) |
| M5.2 | P0 | Webhooks + idempotency; simulator incl. duplicate | `/admin/settings` (webhook simulator) | simulator panel | `services/webhooks.ts` `processWebhookEvent` (processed event ID set) | e2e `checklist-08-webhook-twice` | Built (pending verification) |
| M5.3 | P0 | Receipts emailed and listed; printable receipt | `/parent/billing`, `/parent/billing/receipts/[id]`, `/demo/outbox` | receipts list, print page | `db.receipts`, `email.ts` `sendEmail` | e2e `receipts` | Built (pending verification) |
| M5.4 | P0 | Manage plan: cancel, change card, up/downgrade (demo portal) | `/parent/billing` | demo Customer Portal | subscription service | e2e `checklist-02-monthly-plan` | Built (pending verification) |
| M5.5 | P0 | Failed payment grace (7 days) + reminders, then pause | `/parent/billing`, `/parent` alerts | alerts | `scheduler.ts` `runJobs` (grace reminder, pause), demo clock | **unit `subscription lifecycle` (passing)**; e2e `flow-f` | Built (pending verification) |
| M6.1 | P0 | Year → Subject → Strand → Topic → Lesson → Resource | `/learn/courses`, `/learn/courses/[id]` | course map | `seed/content.ts` structure, `services/library.ts` | **unit `content structure` (passing)** | Built (pending verification) |
| M6.2 | P0 | Video with captions/transcript, "signed" streaming | `/learn/lessons/[id]` | accessible video player, transcript panel | `/demo/lesson.mp4`, `/demo/lesson.vtt`, signed-URL text in library service | e2e `lesson-player` | Built (pending verification) |
| M6.3 | P0 | PDF workbooks via time-limited links; access denied otherwise | `/learn/workbooks` | download buttons, denied screen | generated PDFs in `public/demo/workbooks`, `canChildOpen` | **unit `checklist #1` (passing)**; e2e `workbook-download` | Built (pending verification) |
| M6.4 | P0 | Completion tracking + continue where you left off | `/learn`, `/parent` | continue banner | `db.lessonProgress` | e2e `lesson-complete` | Built (pending verification) |
| M7.1 | P0 | Single, multiple, numeric (tolerance) marked correctly | `/learn/attempt/[attemptId]` | quiz player | `services/marking.ts` | **unit `marking` (passing)** | Verified (unit) |
| M7.2 | P0 | Diagnostic + topic quizzes; per-topic scores | `/learn/quizzes` | quiz list | `services/assessment.ts`, `markAttempt` topic breakdown | **unit `per-topic breakdown` (passing)** | Built (pending verification) |
| M7.3 | P0 | Timed mock: deadline, autosave, resume, auto-submit | `/learn/attempt/[attemptId]` | mock player, timer, saved indicator, offline banner | `Attempt.deadlineAt`, `remainingMs`, store `connectionDropped` | **unit `timer` (passing)**; e2e `checklist-04-mock-connection-drop` | Built (pending verification) |
| M7.4 | P0 | Attempt limit, pass mark, reveal rule, randomise, partial credit | `/studio/builder/[id]`, `/learn/results/[attemptId]` | settings panel | `AssessmentSettings` | **unit `partial credit` (passing)**; e2e `reveal-rule` | Built (pending verification) |
| M7.5 | P0 | Attempt stores answer-key version | `/learn/results/[attemptId]`, `/studio/versions` | results page | `Attempt.answerKeyVersions`, `markAttempt` | **unit `stored answer-key version` (passing)**; e2e `checklist-06` | Verified (unit) |
| M7.6 | P0 | No AI / free-text marking | n/a | n/a | only objective types exist in `QuestionType` | type system | Verified |
| M8.1 | P0 | Admin revision rules, editable, versioned | `/admin/revision-rules` | rules editor | `RevisionRule.versions`, `services/revision.ts` | e2e `revision-rules` | Built (pending verification) |
| M8.2 | P0 | Recommendations to child and parent; entitlement-aware | `/learn/revision`, `/parent/progress/[childId]` | Revision for Me, "Unlock with…" | `productsUnlocking`, `childAccess` | **unit `unlock suggestion`, `Ayaan weak fractions` (passing)**; e2e `checklist-05` | Built (pending verification) |
| M9.1 | P0 | Per-child attempts, topic scores, completion, next steps | `/parent`, `/parent/progress/[childId]` | child rows, topic heatmap | `services/progress.ts` | e2e `checklist-03`, `flow-d` | Built (pending verification) |
| M9.2 | P0 | Mock history trend chart | `/parent/progress/[childId]` | Recharts line | seeded 8 weeks of attempts | **unit `≥4 mock attempts` (passing)** | Built (pending verification) |
| M9.3 | P0 | Weekly summary email (opt-in/out), parent only | `/parent/settings`, `/demo/outbox` | toggle, email preview | `scheduler.ts` weekly summary (verified parents, opted in) | e2e `flow-d-weekly-email` | Built (pending verification) |
| M10.1 | P0 | Courses/lessons, uploads with type/size validation | `/studio/courses`, `/studio/lessons/[id]` | tree editor, upload validation | studio services | e2e `studio-upload-validation` | Built (pending verification) |
| M10.2 | P0 | Question bank fields, required enforced | `/studio/questions`, `/studio/questions/[id]` | question editor, table | zod schema | e2e `question-required-fields` | Built (pending verification) |
| M10.3 | P0 | Draft → In Review → Published/Rejected; no self-approval | `/studio/review`, `/studio/review/[id]` | review queue, disabled approve | `services/content-workflow.ts` | **unit `approver vs teacher` (passing)**; e2e `author-cannot-approve-own` | Built (pending verification) |
| M10.4 | P0 | Versioning + change history | `/studio/versions` | timeline | `db.versionLog`, `Question.versions` | e2e `checklist-06` | Built (pending verification) |
| M10.5 | P0 | Bulk import CSV/XLSX template; row errors; nothing saved until valid | `/studio/import` | import wizard | Papa Parse in browser, zod row validation | e2e `bulk-import-invalid`, `bulk-import-valid` | Built (pending verification) |
| M11.1 | P0 | Welcome, verify, reset emails | `/demo/outbox` | branded email renderer | `email.ts` called from `auth.ts` | e2e `emails` | Built (pending verification) |
| M11.2 | P0 | Payment success/failed, renewal, cancellation, refund emails | `/demo/outbox` | email renderer | webhooks + scheduler call `sendEmail` | e2e `checklist-09` | Built (pending verification) |
| M11.3 | P0 | Progress summary, parent only | `/demo/outbox` | weekly summary template | `scheduler.ts` | e2e `flow-d-weekly-email` | Built (pending verification) |
| M11.4 | P1 | Admin-editable templates | `/admin/email-templates` | read-only editor | none | n/a | Preview (P1) |
| M12.1 | P0 | Products, orders, subscriptions, refunds | `/admin/products`, `/admin/orders`, `/admin/subscriptions`, `/admin/refunds` | tables, order timeline | admin services, `Order.events` | e2e `admin-orders` | Built (pending verification) |
| M12.2 | P0 | Parents, learners, staff, roles; least privilege | `/admin/parents`, `/admin/learners`, `/admin/staff` | tables, roles matrix | `permissions.ts` (only Super Admin changes roles) | **unit `ops admin no roles` (passing)**; e2e `role-menus` | Built (pending verification) |
| M12.3 | P0 | Manual grant/revoke with mandatory reason, logged | `/admin/parents/[id]` | grant/revoke dialog | `Entitlement.source = manual_grant`, `writeAudit` | e2e `manual-grant` | Built (pending verification) |
| M12.4 | P0 | Support tickets: request → reply → closed | `/parent/support`, `/admin/support/[id]` | ticket thread | `services/support.ts` | e2e `support-ticket` | Built (pending verification) |
| M12.5 | P0 | Reports; CSV export Super Admin only | `/admin/reports` | charts, disabled export for Ops | `can(…, "admin.reports.export")` | **unit `ops no export` (passing)**; e2e `reports-export` | Built (pending verification) |
| M12.6 | P0 | Audit log: actor, action, time, record; filterable | `/admin/audit-log` | filterable table | `services/audit.ts` `writeAudit` | e2e `audit-log` | Built (pending verification) |

## User flows (3.5)

| Flow | Route path | Demo logic | Test | Status |
|---|---|---|---|---|
| A. Parent sign up and buy (+ payment fails, duplicate webhook, unverified gate) | `/courses` → `/signup` → `/demo/outbox` → `/verify-email` → `/checkout/[id]` → `/checkout/success` → `/parent/children` | `auth.ts`, `checkout.ts`, `webhooks.ts`, `entitlements.ts`, `email.ts` | e2e `flow-a-signup-to-assign` | Built (pending verification) |
| B. Child learn and test (+ weak topic → revision) | `/who-is-learning` or `/kids` → `/learn` → `/learn/lessons/[id]` → `/learn/attempt/[id]` → `/learn/results/[id]` → `/learn/revision` | `library.ts`, `assessment.ts`, `marking.ts`, `revision.ts` | e2e `flow-b` | Built (pending verification) |
| C. Timed 11+ mock (+ connection drop, auto-submit) | `/learn/quizzes` → `/learn/attempt/[id]` | `deadlineAt`, autosave queue, `connectionDropped` | unit `timer`; e2e `checklist-04` | Built (pending verification) |
| D. Parent track progress (+ weekly email) | `/parent` → `/parent/progress/[childId]` → `/demo/outbox` | `progress.ts`, `scheduler.ts` | e2e `flow-d` | Built (pending verification) |
| E. Content teacher → live (+ reject, v2, no self-approval) | `/studio/questions/[id]` → `/studio/review/[id]` → `/studio/versions` | `content-workflow.ts`, `versions.ts` | e2e `flow-e`, `checklist-06` | Built (pending verification) |
| F. Subscription lifecycle (renew, fail, grace, pause, cancel, refund, single items) | `/parent/billing`, demo clock, `/admin/settings` simulator, `/admin/refunds` | `scheduler.ts`, `webhooks.ts`, `subscriptionGivesAccess` | unit `subscription lifecycle`; e2e `flow-f` | Built (pending verification) |

## Sidebar items (3.6)

### Parent Portal

| # | Item | Route | Status |
|---|---|---|---|
| 1 | Dashboard | `/parent` | Built (pending verification) |
| 2 | My Children | `/parent/children`, `/parent/children/[id]` | Built (pending verification) |
| 3 | Shop | `/parent/shop` | Built (pending verification) |
| 4 | My Purchases | `/parent/purchases` | Built (pending verification) |
| 5 | Subscription & Billing | `/parent/billing`, `/parent/billing/receipts/[id]` | Built (pending verification) |
| 6 | Progress Reports | `/parent/progress`, `/parent/progress/[childId]` | Built (pending verification) |
| 7 | Notifications | `/parent/notifications` | Built (pending verification) |
| 8 | Help & Support | `/parent/support`, `/parent/support/[ticketId]` | Built (pending verification) |
| 9 | Account Settings | `/parent/settings` | Built (pending verification) |

### Learner Portal

| # | Item | Route | Status |
|---|---|---|---|
| 1 | My Learning | `/learn` | Built (pending verification) |
| 2 | My Courses | `/learn/courses`, `/learn/courses/[id]`, `/learn/lessons/[id]` | Built (pending verification) |
| 3 | Quizzes & Mocks | `/learn/quizzes`, `/learn/attempt/[attemptId]` | Built (pending verification) |
| 4 | Revision for Me | `/learn/revision` | Built (pending verification) |
| 5 | My Results | `/learn/results`, `/learn/results/[attemptId]` | Built (pending verification) |
| 6 | Workbooks | `/learn/workbooks` | Built (pending verification) |
| 7 | Log out | learner shell | Built (pending verification) |

### Teacher & Approver Studio

| # | Item | Route | Status |
|---|---|---|---|
| 1 | Dashboard | `/studio` | Built (pending verification) |
| 2 | Courses & Lessons | `/studio/courses`, `/studio/courses/[id]`, `/studio/lessons/[id]` | Built (pending verification) |
| 3 | Question Bank | `/studio/questions`, `/studio/questions/[id]` | Built (pending verification) |
| 4 | Quizzes & Mocks Builder | `/studio/builder`, `/studio/builder/[id]` | Built (pending verification) |
| 5 | Uploads / Bulk Import | `/studio/import` | Built (pending verification) |
| 6 | My Drafts | `/studio/drafts` | Built (pending verification) |
| 7 | Review Queue (Approver) | `/studio/review`, `/studio/review/[id]` | Built (pending verification) |
| 8 | Version History | `/studio/versions` | Built (pending verification) |

### Admin Console

| # | Item | Route | Status |
|---|---|---|---|
| 1 | Dashboard | `/admin` | Built (pending verification) |
| 2 | Products & Plans | `/admin/products`, `/admin/products/[id]` | Built (pending verification) |
| 3 | Orders & Payments | `/admin/orders`, `/admin/orders/[id]` | Built (pending verification) |
| 4 | Subscriptions | `/admin/subscriptions` | Built (pending verification) |
| 5 | Refunds | `/admin/refunds` | Built (pending verification) |
| 6 | Parents | `/admin/parents`, `/admin/parents/[id]` | Built (pending verification) |
| 7 | Learners | `/admin/learners` | Built (pending verification) |
| 8 | Staff & Roles | `/admin/staff` | Built (pending verification) |
| 9 | Revision Rules | `/admin/revision-rules` | Built (pending verification) |
| 10 | Email Templates (P1 editor) | `/admin/email-templates` | Built (pending verification) |
| 11 | Support Tickets | `/admin/support`, `/admin/support/[id]` | Built (pending verification) |
| 12 | Reports | `/admin/reports` | Built (pending verification) |
| 13 | Audit Log | `/admin/audit-log` | Built (pending verification) |
| 14 | Settings (integrations, VAT, grace, PIN lockout, backups, security, webhook simulator) | `/admin/settings` | Built (pending verification) |

## Launch test checklist (3.10)

| # | Test | Demo route | Unit test | E2E test | Status |
|---|---|---|---|---|---|
| 1 | Buy one workbook → only that workbook | `/checkout/prod-wb-…` as `new@` → `/learn/workbooks` | `entitlements: checklist #1` ✅ | `checklist-01-buy-one-workbook` | Built (pending verification) |
| 2 | Monthly plan: starts on payment, renews, cancellation shown | `/checkout/prod-monthly`, demo clock, `/parent/billing` | `subscription lifecycle` ✅ | `checklist-02-monthly-plan` | Built (pending verification) |
| 3 | Two children separate | Sarah → `/parent/progress/ch-ayaan` vs `ch-zara` | `checklist #3`, `seed integrity` ✅ | `checklist-03-two-children` | Built (pending verification) |
| 4 | Timed mock + internet drop | `a-mock-demo` + toolbar "Drop connection" | `timer` ✅ | `checklist-04-mock-connection-drop` | Built (pending verification) |
| 5 | Low diagnostic → revision; parent sees breakdown | diagnostic as Zara/Ayaan → `/learn/revision`, `/parent/progress/[id]` | `Ayaan weak fractions` ✅ | `checklist-05-low-diagnostic-revision` | Built (pending verification) |
| 6 | Teacher fixes answer → needs approval; old attempts on old version | Q-0036 v2 in review; `/studio/versions` | `stored answer-key version`, `Q-0036 v2 pending` ✅ | `checklist-06-answer-fix-versioning` | Built (pending verification) |
| 7 | Child/stranger → other child's results or admin = denied | `/parent/*`, `/admin/*` as child; `requireChildAccess` | `permission matrix` ✅ | `checklist-07-access-denied` | Built (pending verification) |
| 8 | Failed payment / webhook twice → no duplicate order or wrong access | card `4000 0000 0000 0002`; simulator "send twice" | (webhook idempotency unit test to add) | `checklist-08-failed-payment-webhook-twice` | Built (pending verification) |
| 9 | Emails, backup restore, data deletion end to end | `/demo/outbox`, `/admin/settings` backups, `/parent/settings` deletion | n/a | `checklist-09-emails-backup-deletion` | Built (pending verification) |
