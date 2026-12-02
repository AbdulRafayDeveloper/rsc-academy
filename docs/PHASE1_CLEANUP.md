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
| Role system | Teacher, Approver, Ops Admin, Super Admin, permission matrix (`lib/permissions.ts`) | One Admin role. Any signed-in admin (with MFA) can use the whole panel |
| Staff & Roles page | `/admin/staff` (invite, change roles, disable) | Gone |
| Email Templates page | `/admin/email-templates` | Gone. System emails (verify, reset, payment, renewal) still send |
| Plan switching and seat changes | Parent billing: switch monthly ↔ yearly, change number of children | Gone. Parents buy monthly or yearly, renew, cancel/resume, update card |

## Where content lives now

| Admin menu | Route |
|---|---|
| Courses & Lessons | `/admin/courses`, `/admin/courses/[id]`, `/admin/lessons/[id]` |
| Question Bank | `/admin/questions`, `/admin/questions/[id]` |
| Quizzes & Mocks | `/admin/quizzes`, `/admin/quizzes/[id]` |
| Bulk Import | `/admin/import` |

## What stays

- **Admin:** Dashboard (parent accounts, learners, subscribers, revenue), content (above), Parents, Learners, Subscriptions, Plans & Products, Orders & Payments, Refunds, Revision Rules, Support, Reports, **Audit Log**, Settings.
- **Parent:** sign-up, buy a plan, add children, progress, billing, support.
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
  A[Admin signs in + MFA] --> D[Admin dashboard<br/>parents · learners · subscribers]
  D --> C[Content]
  D --> U[Accounts & subscriptions]
  D --> O[Operations]
  C --> C1[Courses → Strands → Topics → Lessons<br/>video, captions, transcript]
  C --> C2[Question Bank]
  C --> C3[Quizzes & Mocks]
  C --> C4[Bulk Import]
  C1 & C2 & C3 & C4 --> P{Save draft<br/>or Save & publish}
  P -->|publish| L[Live for children]
  U --> U1[Parents] & U2[Learners] & U3[Subscriptions<br/>monthly / yearly] & U4[Orders, refunds]
  O --> O1[Audit log] & O2[Support] & O3[Reports] & O4[Settings]
  L --> K[Child: lesson video → progress → quiz → results]
  P2[Parent buys plan] --> U3
```
