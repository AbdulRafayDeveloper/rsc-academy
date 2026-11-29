# Open items and placeholders

Everything below is a placeholder or an undecided business choice in the prototype. Each one must be confirmed before launch (target 30 Dec 2026).

## Brand

| Item | Current value in the demo | Where to change | Decision needed |
|---|---|---|---|
| Product name | **BrightSteps by Raising Successful Children** (confirmed by Shola). Project name: Raising Successful Children Online Academy | `src/config/site.ts` | Resolved |
| Logo, mascot (Fenn the fox), avatars | Original SVGs made for the prototype | `src/components/brand/`, `public/brand/` | Approve or replace with a brand agency's artwork |
| Founder story and photo | Placeholders on About | About page | Real story and approved wording from Shola |

## Prices (all shown with a "Demo price" tag)

| Product | Demo price |
|---|---|
| Single Workbook | £6.99 one-off |
| 11+ Mock Test Pack (3 timed mocks) | £14.99 one-off |
| Single Course ("11+ Maths Made Easy") | £39.00 one-off |
| Monthly Plan | £19.99 / month for 1 child; extra child £9.99 / month (MOST POPULAR) |
| Annual Plan | £179.00 / year for 1 child; extra child £89.00 / year |
| Bundle (Course + 3 mocks + workbook) | £49.00 |

- [ ] Confirm all prices and whether they include VAT (demo shows "incl. VAT", VAT rate 20% in Admin → Settings).
- [ ] Confirm `Product`/`Offer` JSON-LD prices before launch (only add once prices are real).

## Commercial decisions

- [ ] **Per-child vs per-family pricing.** Demo default: base plan covers 1 child, discounted add-on per extra child (recommended in the MVP document).
- [ ] **Single-item access length.** Demo default: lifetime. The product form also supports "fixed duration (days)".
- [ ] **Mock rules.** Demo: 45-minute mock (2 attempts, answers revealed after the final attempt), 20-minute mock (2 attempts, answers after submit), 3-minute demo mock. Confirm real time limits, attempt limits and reveal rules.
- [ ] **Revision threshold.** Demo: topic score under 60% assigns revision. Confirm.
- [ ] **Grace period.** Demo: 7 days after a failed payment, then access is paused. Confirm.
- [ ] **PIN lockout.** Demo: 5 wrong attempts lock the child profile until a parent resets it. Confirm.
- [ ] **Refund policy wording** and who can approve refunds.
- [ ] Coupons (P1, shown as "After pilot" preview only).

## Contacts and domain

| Item | Placeholder |
|---|---|
| Support email | `support@example.com` |
| Safeguarding contact | `safeguarding@example.com` |
| Production domain | `NEXT_PUBLIC_SITE_URL` (default `http://localhost:3000`) |
| Social links | None (do not invent) |

## Legal

- [ ] Terms of Service: structured draft, **pending legal review**.
- [ ] Privacy Policy: drafted around UK GDPR, DPA 2018 and the ICO Children's Code, **pending legal review**. Policy version `2026-11-draft` is recorded at sign-up.
- [ ] Data retention periods, DPIA, processor list (Stripe, video host, storage, email provider).

## Content

- [ ] Real lessons, videos, workbooks and questions from Shola. The prototype ships 87 original demo questions, short placeholder lessons, 4 generated sample PDFs and one placeholder video with captions.
- [ ] Teacher and approver staff list.
- [ ] Year 6 / SATs content (a draft "Year 6 SATs Pack" product exists, not live).

## Integrations (all "Demo mode" in Admin → Settings)

- [ ] **Stripe**: account, products and prices, Stripe Tax for VAT, Customer Portal configuration, webhook endpoint.
- [ ] **Video host**: Bunny Stream or Vimeo, private videos with signed playback.
- [ ] **File storage**: S3-compatible private bucket with pre-signed download links.
- [ ] **Email**: Resend or SendGrid, verified sending domain, template sign-off.
- [ ] **Bulk import**: the demo parses CSV in the browser and accepts the downloadable template. Confirm whether real XLSX upload is required (SheetJS) and the final column list.
- [ ] Backups: daily backups and tested restore (demo shows status only).

## After pilot (P1, previews only in the demo)

Free sample lesson (built as a "Preview"), magic link / QR child login, coupons, admin-editable email templates, private 1:1 session booking, English and other subjects.
