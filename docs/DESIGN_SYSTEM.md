# Design system: BrightSteps by Raising Successful Children

Live reference: `/design-system` (noindex). Tokens live in `src/app/globals.css`; primitives in `src/components/ui/index.tsx` (client) and `src/components/ui/variants.ts` (server-safe `buttonVariants`); brand art in `src/components/brand/index.tsx`.

## 1. Principles
1. **No boxes.** Sections are organised by typography, whitespace, thin rules, colour fields, organic shapes and illustration. Containers are only for genuine objects: device mockups, forms, tables, dialogs, toasts, and the answer tiles a child taps.
2. **Every section has its own layout concept.** Adjacent sections never share a structure (see `docs/SITEMAP.md`).
3. **Human touches.** Hand-drawn underline (`Scribble`), drawn circle (`DrawnCircle`), drawn tick (`DrawnTick`), annotation arrows (`DrawnArrow` + `Annotation`), organic blobs (`Blob`), wave dividers (`Wave`), slight rotations on stickers and mockups, oversized numerals, mixed type sizes with one italic word, subtle paper grain (`.grain`).
4. **Calm for parents, joyful for children, dense for staff.** One palette and one type system across all panels.

## 2. Colour tokens

| Token | Hex | Use |
|---|---|---|
| `ink` | #16163F | Main text, dark sections |
| `primary` | #3D3BBE | Primary buttons, links, active nav (white text on it) |
| `primary-soft` | #ECEBFF | Tinted surfaces, selected states |
| `coral` | #FF7A59 | Highlights, illustrations (dark text only on it) |
| `sun` | #FFC83D | Stars, celebration, stickers |
| `mint` / `mint-text` | #22C08A / #0F7F5C | Success, "Secure" topics |
| `amber` / `amber-text` | #F5A524 / #8A5200 | "Needs practice" (never red for scores) |
| `sky` | #4CC3FF | Learner portal, info |
| `cream` | #FFF8EF | Public site background |
| `lavender` | #F6F5FF | Parent and staff backgrounds |
| `slate` | #5B5F7A | Muted text |
| `line` | #E4E3F0 | Rules and input borders |
| `danger` | #D33C3C | Errors and destructive actions only |

### Contrast (WCAG 2.2; computed with the WCAG relative-luminance formula, script output)
| Pair | Ratio | Result |
|---|---|---|
| Ink on white | 17.20 : 1 | AAA |
| Ink on cream | 16.32 : 1 | AAA |
| White on primary | 8.18 : 1 | AAA |
| Primary on cream | 7.76 : 1 | AAA |
| Slate on white / cream | 6.24 / 5.93 : 1 | AA |
| Ink on coral | 6.70 : 1 | AA |
| Ink on sun | 11.13 : 1 | AAA |
| Ink on sky | 8.65 : 1 | AAA |
| Coral-text (#B93D1A) on white / cream | 5.61 / 5.32 : 1 | AA |
| Amber-text on amber-soft | 5.63 : 1 | AA |
| Info text (#0B5F86) on sky-soft | 6.13 : 1 | AA |
| Mint-text on white | 4.99 : 1 | AA |
| White on danger | 4.69 : 1 | AA |
| **Mint-text on mint-soft** | **4.39 : 1** | **Fails AA for small text** (passes 3:1 large/UI). Open fix: darken `--mint-text` to about #0B6E50, or lighten `--mint-soft`. |
| **Coral (#FF7A59) as text on cream** | **2.44 : 1** | **Fails** — coral is for shapes and fills only; use `text-coral-text` for words. |

Rules: never white body text on coral, sun, mint or sky. Topic status always uses icon + text, never colour alone (`TopicStatus`).

## 3. Typography (next/font, `display: swap`)
- **Bricolage Grotesque** (500/700/800): display headings on the public site and page titles (`font-display`).
- **Plus Jakarta Sans** (400–700): UI and body for public, parent and staff (`font-sans`).
- **Lexend** (400/500/700): Learner Portal (`font-kid`), body ≥ 18px, buttons ≥ 20px.
- Tabular numbers (`.tabular`) for prices, scores and timers.
- Scale (public): hero 2.6rem→5.6rem mixed; H2 2.25–3rem; body 17–20px. Portals: H1 ~2.1rem; body 15–16px.

## 4. Shape, shadow, motion
- Radius: public & learner 16–28px (`--radius-soft` 1.25rem, `--radius-blob` 1.75rem); staff 8–12px (`--radius-staff`).
- Shadows: `--shadow-lift` (stickers, hover), `--shadow-float` (devices, dialogs, toolbar).
- Motion (`motion/react`): `Reveal` (fade-up 0.6s, once), `Float` (slow parallax bob), quiz-tap loop and countdown on the homepage. All disabled under `prefers-reduced-motion` (both in components and globally in CSS).

## 5. Components
- Buttons: primary, secondary, outline, ghost, coral, dark, danger, link; sizes sm/md/lg/kid/icon; loading and disabled states; `DisabledReason` explains why something is unavailable.
- Inputs: `Field` wires label, hint and error with `aria-describedby`; `Input`, `Textarea`, `NativeSelect`, `Switch`, `Checkbox`.
- Status: `Badge` tones, `DemoTag` ("Demo price"), `AfterPilotBadge` (P1 previews), `TopicStatus`.
- Data: `Figure`/`FigureRow` (large typographic numbers separated by rules, not KPI boxes), `Progress`, list rows with avatars and dividers.
- States: `Skeleton`/`PageSkeleton`, `EmptyState` (with mascot or illustration), `ErrorState`, `ConfirmDialog`.
- Marketing: `TabletMockup`, `PhoneMockup`, `ProductObject` (workbook, mock pack, course, bundle, plan illustrations), `Annotation`, `Blob`, `Wave`, `FaqList` (rules only, smooth expand).

## 6. Brand assets
- Logo: rising path + sun + baseline (original). Files: `public/brand/logo.svg`, `logo-white.svg`, `logo-icon.svg`; `src/app/icon.svg`, `apple-icon.png`, `favicon.ico`, `public/icon-192.png`, `public/icon-512.png` (generated by `node scripts/brand-icons.mjs` using sharp).
- Mascot: **Fenn the fox** (`Mascot`, moods: happy, wave, think). Use sparingly: learner portal, empty states, 404, final CTA.
- Avatars: 8 original SVG animals (fox, panda, owl, lion, rabbit, turtle, cat, whale). No emoji.
- No stock photos of children; no competitor assets.
