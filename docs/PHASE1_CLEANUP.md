# Phase 1 cleanup

Branch `phase1/cleanup`. The state before the cleanup is kept on `backup/pre-phase1-cleanup`.

Phase 1 runs with **one Admin**. The separate teacher portal (`/studio`) is gone and its core content tools now live inside the Admin panel. Learner lessons, videos and progress are unchanged.

## What was removed

| Removed | Was | Now |
|---|---|---|
| Teacher portal | `/studio` with its own sidebar and a Studio/Admin switcher | Gone. Content tools moved into Admin (see below) |
| Teacher dashboard, My Drafts | `/studio`, `/studio/drafts` | Gone. Drafts are filtered in the Question Bank (`?status=draft`); the Admin dashboard shows a draft count |
| Review system | Draft → In review → Approved/Rejected → Published, approver queue, no self-approval, withdraw | Gone. Content is **Draft** or **Published**. Admin presses "Save & publish" |
| Version history | `/studio/versions`, version panels, "v2 pending" notices, change notes | Gone from the UI. Editing live content goes live at once |
| Role system | Teacher, Approver, Ops Admin, Super Admin, permission matrix (`lib/permissions.ts`) | One Admin role. Any signed-in admin can use the whole panel |
| Staff & Roles page | `/admin/staff` (invite, change roles, disable) | Gone |
| Email Templates page | `/admin/email-templates` | Gone. System emails (verify, reset, payment, renewal) still send |
| MFA | 6-digit code after the password (`/staff/mfa`) | Simple email + password sign-in, straight into `/admin` |
| Support tickets | Admin inbox (`/admin/support`), parent requests and replies (`/parent/support/[id]`) | Gone. The public contact form emails the team |
| Reports page | `/admin/reports` with charts and CSV export | Gone. The dashboard keeps the headline figures |
| Revision Rules page | `/admin/revision-rules` | Gone. Children's "Revision for Me" still works on the default rules |
| Settings page | `/admin/settings`: VAT, grace period, webhook simulator, backups, security | Gone. Defaults stay in the data (VAT 20%, 7-day grace, 5 PIN tries) |
| Refunds | Parent refund requests, admin Refunds page, "Refund order" button | Phase 2. A refund made directly in Stripe still removes access automatically |
| Download my data | Parent JSON export in Account Settings | Gone. "Delete my account" stays |
| Notifications | Parent Notifications page, in-app alerts, weekly progress email and its setting | Gone. Parents follow results in Progress Reports; payment and account emails still send |
| Support tickets → Customer Support | Ticket conversations | One Customer Support page: FAQ, support email, message form that emails the team |
| Plan switching and seat changes | Parent billing: switch monthly ↔ yearly, change number of children | Gone. Parents buy monthly or yearly, renew, cancel/resume, update card |

## Where content lives now

| Admin menu | Route |
|---|---|
| Courses & Lessons | `/admin/courses`, `/admin/courses/[id]`, `/admin/lessons/[id]` |
| Question Bank | `/admin/questions`, `/admin/questions/[id]` |
| Quizzes & Mocks | `/admin/quizzes`, `/admin/quizzes/[id]` |
| Bulk Import | `/admin/import` |

## What stays

- **Admin:** Dashboard (parent accounts, learners, subscribers, revenue), content (above), Parents, Learners, Subscriptions, Plans & Products, Orders & Payments, **Audit Log**.
- **Parent:** sign-up, buy a plan, add children, progress reports, billing, Customer Support, account settings.
- **Learner:** lessons with video, captions and transcript, progress bar, quizzes and mocks, results, revision, workbooks. Not changed.

## Kept internally (not shown as "versions")

Questions and quizzes still keep an internal answer-key snapshot when live content is edited. A child's past result stays marked against the answer they actually saw. This is data integrity, not a version-history feature.

## Open decisions

- **One-off products** (workbooks, mock packs, bundles, single courses) are still in the shop. Phase 1 may be monthly/yearly plans only.
- **Per-child pricing** (extra-child add-on at checkout) is still in place. The family/multi-child package is to be decided.
- The client's curriculum document asks for an authorised reviewer before publishing and separate drafts/versions. Phase 1 removes this on instruction; confirm with the client.
- `SCOPE_TRACEABILITY.md`, `TEST_REPORT.md` and `PROGRESS.md` describe the pre-cleanup build.

## Flow

```mermaid
flowchart TD
  A[Admin signs in<br/>email + password] --> D[Admin dashboard<br/>parents · learners · subscribers]
  D --> C[Content]
  D --> U[Accounts & subscriptions]
  D --> O[Records]
  C --> C1[Courses → Strands → Topics → Lessons<br/>video, captions, transcript]
  C --> C2[Question Bank]
  C --> C3[Quizzes & Mocks]
  C --> C4[Bulk Import]
  C1 & C2 & C3 & C4 --> P{Save draft<br/>or Save & publish}
  P -->|publish| L[Live for children]
  U --> U1[Parents] & U2[Learners] & U3[Subscriptions<br/>monthly / yearly] & U4[Orders and payments]
  O --> O1[Audit log]
  L --> K[Child: lesson video → progress → quiz → results]
  P2[Parent buys plan] --> U3
```
