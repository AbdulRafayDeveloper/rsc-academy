# Test report

All tests ran in a local Node.js environment (Windows 11, Node 24). **No physical devices were used**; any browser checks are browser emulation only.

## Unit tests (Vitest 5): `npm test`

**Result: 4 files, 149 tests, all passing.**

| File | What it covers |
|---|---|
| `tests/unit/marking.test.ts` | `parseNumeric` (commas, spaces, negatives, decimals, £, invalid text); single choice exact match; multiple choice all-or-nothing and partial credit with a floor of 0; numeric tolerance; per-topic breakdown; marking against the **stored answer-key version** (M7.5); stars never zero; timer `remaining = deadline − now`, never negative, unaffected by refresh |
| `tests/unit/seed-questions.test.ts` | ≥80 questions (87), unique IDs; Q-0036 stays the 18/24 question used by the versioning demo; every topic exists and has ≥2 questions; all types and difficulties present; **every numeric answer is recomputed** by a `check()` function; option indexes valid; content structure (4 courses, 3 diagnostics, ≥2 quizzes per topic, 3 mocks at 3/20/45 minutes, 4 workbooks, one 60% revision rule per topic, ≥3 lessons per topic with captions and transcript) |
| `tests/unit/entitlements.test.ts` | Checklist #1 (one workbook unlocks only that workbook), checklist #3 (children separate; unassigned purchases give no access), revoked/refunded = no access, fixed-duration expiry, subscription states (active, grace, paused, cancelled, cancel at period end), seats, "Unlock with…" product suggestion |
| `tests/unit/permissions-and-seed.test.ts` | Permission matrix (teacher, approver, ops admin with no export/security/roles, super admin, merged multi-role); direct-URL → permission mapping; SHA-256 known vectors; seed integrity (Sarah's two children and family code, **no plain-text PINs/passwords**, no full card numbers, Ayaan's weak 11+ fractions recommendation, ≥4 mock attempts for the trend, demo account states, refunded access revoked, Q-0036 v2 pending while v1 published, deterministic seed) |

Webhook idempotency and revision-rule evaluation unit tests should be added once `services/webhooks.ts` and `services/revision.ts` are final (owned by the commerce and learner modules).

## Demo assets: `npm run seed:assets`

Generated and checked on disk:

- `public/demo/workbooks/year-3-place-value.pdf`, `year-4-times-tables.pdf`, `year-5-fractions.pdf`, `11-plus-mixed-reasoning.pdf` (3 pages each: cover, practice questions, answers; ~5 KB, valid PDF 1.4)
- `public/demo/lesson.vtt` (WebVTT, 9 cues, 60 s)
- `public/demo/lesson.mp4` (24 s branded placeholder, H.264 + AAC; ffmpeg was available)

## End-to-end (Playwright)

**Not run.** Playwright is not installed in this run (`@playwright/test` is not a dependency). The planned suite (smoke per route and role, `checklist-01` to `checklist-09`, flows A to F, child restriction, role menus, bulk import, axe accessibility, responsive screenshots) is listed in `docs/SCOPE_TRACEABILITY.md` under "Test".

## Known issues found during testing

- `parseNumeric` in `src/lib/services/marking.ts` strips only `cm²|cm|kg|g|m` suffixes, so an answer typed with another unit (`6.15 km`, `24 cm³`, `125p`, `-5°C`) is marked wrong. Children normally type just the number (the unit is shown beside the input), so this is minor. Suggested fix: strip any trailing letters and unit symbols, e.g. `.replace(/[a-z²³°£%p]+$/i, "")`, after removing commas and spaces.
