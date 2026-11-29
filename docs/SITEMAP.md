# Sitemap and page plans: public site

All public pages share the marketing layout (`src/app/(marketing)/layout.tsx`): sticky header (logo; How it works, Courses, Pricing, About, FAQ; Kids login, Log in, Get started; accessible slide-in drawer on mobile) and footer (link columns, child-safety summary, support email). Portal, auth, checkout and demo routes are `noindex` and disallowed in `robots.ts`.

Rule: **no two adjacent sections share a layout concept.** Each section below names its concept.

## `/` Home
Title: "BrightSteps by Raising Successful Children | Online Learning for Primary-Age Children". Primary CTA: See plans. Secondary: How it works.

| # | Section | Layout concept |
|---|---|---|
| 1 | Hero | Editorial mixed-size headline with hand-underlined "clicks"; layered tilted tablet (Learner Portal) + phone (topic chart), handwritten "marked in seconds" note, coral and sun blobs bleeding off the edge, "no ads · no chat" sticker |
| 2 | Problem → fix | Full-width split before/after: muted paper-grain left, indigo right, drawn arrow between; text only |
| 3 | Buy only what you need | Horizontal shelf line with illustrated objects and rotated price tags; scrolls sideways on mobile |
| 4 | How it works | Dotted curving SVG path with staggered giant numerals 1–4 |
| 5 | For children | Full-bleed sky colour field between wave dividers, Lexend type, mascot, looping quiz-tap → star demo, rotated avatars |
| 6 | For parents | One large dashboard composition on cream with three handwritten annotations (stacked notes on mobile) |
| 7 | 11+ mocks | Dark ink band, huge live countdown numeral, three roman-numbered lines, "Saved"/offline indicators |
| 8 | Safety promises | Typographic manifesto: sticky heading left, large statements with drawn ticks separated by thin rules |
| 9 | Pricing teaser | Table-like typography with rules; Monthly circled by hand, "most popular" note |
| 10 | FAQ teaser | Two-column editorial: heading left, large-question accordion right |
| 11 | Final CTA | Coral field, huge statement line, single dark button, mascot peeking from the bottom edge |

## `/how-it-works`
| # | Section | Concept |
|---|---|---|
| 1 | Intro | Centred oversized headline with blob |
| 2 | Step 1: Parent buys | Giant numeral left, long text right (white) |
| 3 | Step 2: Child learns | Sky colour field with waves, tilted tablet + annotation |
| 4 | Step 3: Auto-marked | Narrow centred text, band legend set as coloured type |
| 5 | Step 4: Parent sees | Split with phone on a coral blob |
| 6 | Inside a mock | Dark band, 4-column ruled timeline |
| 7 | CTA | Mascot left, one line + buttons right |

## `/courses` Catalogue
| 1 | Header | Left-aligned headline with hand underline, sun blob |
| 2 | Catalogue | Filter pills (type), year select, search (state kept in the URL query); editorial ruled list with illustrated objects on organic tints, price + Demo price tag. Only `live` products. |

## `/courses/[slug]` Product detail (statically generated per live product)
| 1 | Head | Text + price + Buy (→ `/checkout/[productId]`) left; product object on blobs right |
| 2 | What's included | Heading left, ruled icon list right (white) |
| 3 | Curriculum outline | Two-column numbered strands with expandable lesson **titles only** |
| 4 | Who it's for / access terms | Indigo band (or white if no curriculum), two text columns |
| 5 | Related | One sentence with inline links |
JSON-LD: BreadcrumbList, Course (per included course), Product/Offer (demo prices; confirm before launch).

## `/pricing`
| 1 | Header | Oversized statement with underline, Demo price tag |
| 2 | Plans | Typographic comparison table, Monthly circled |
| 3 | Per child | Indigo band with oversized arithmetic (£19.99 + £9.99 = £29.98) |
| 4 | Single items | Ruled list with small objects and prices |
| 5 | Small print | Three text columns topped by coral rules |
| 6 | Pricing FAQ | Narrow accordion |

## `/about`
| 1 | Opening | Statement headline, coral field bleeding off the right edge, mascot |
| 2 | Founder story | Narrow long-form column with drop cap and placeholder note for Shola's words |
| 3 | Mission | Indigo band, one large three-part sentence |
| 4 | How we work | Heading left, ruled two-column definition list with ticks |
| 5 | What's coming | Centred text with a rotated sticker (P1 items mentioned only as "planned") |
| 6 | CTA | Single line + button, split |

## `/faq`
Header with mascot → in-page anchor nav (rules) → three groups, each with an oversized faded numeral + heading left and accordion right. FAQPage JSON-LD.

## `/contact`
Split: headline + contact details list (rules) left; validated form right (zod + react-hook-form) → creates a demo support ticket → confirmation with reference number.

## `/terms`, `/privacy`
"Draft, pending legal review" badge, sticky in-page contents, long-form prose. Privacy covers UK GDPR, DPA 2018, ICO Children's Code, data minimisation, no tracking on learner pages.

## `/sample-lesson` (P1 Preview)
Header with "Preview" badge → split: simulated captioned video + transcript left; 3-question taster (single, number, multiple) with instant marking via `markQuestion`, stars + %, explanations, CTAs right.

## Utility
- `/design-system` (noindex): tokens, type, components, human touches.
- `not-found.tsx`, `error.tsx`: branded, with mascot.
- `sitemap.ts`, `robots.ts`, `manifest.ts`, `opengraph-image.tsx`, `icon.svg`, `apple-icon.png`, `favicon.ico`.
