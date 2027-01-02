# DESIGN-REFERENCE: Funded

Funded is a household bills and goals app, installed on a phone, iPhone first. Design and check at 375px. It must still work on Android.

Follows the shared design rules (`conventions/design.md` in the `core` plugin). Check the shared component library first and use its piece if it has one.

Where this doc and the live app disagree, the live app wins: fix this doc. The exception is a gap already on the fix list.

## Brand and tone
- **Feels:** dark, technical, clean, minimal but bold. Lime only where it matters. Rounded and friendly, never childish. The rounded shapes come from the shared design rules; the dark, lime look is Funded's own.
- **Voice:** plain sentence case. Say "goal", not "fund".
- **Never:** glow, neon haze, see-through glass panels, gradients on lists, dotted or slashed zeros, textures.
- **Allowed:** the dimmed, blurred page behind a pop-up; the lime fade line on section headers and the top edge of pop-ups; the lime-to-green avatar placeholder.

## Colour
Source file: `src/app/globals.css`, mapped to Tailwind through `@theme inline`. Default theme: follows the device, unless the person picks one in Settings (`.dark` or `.light` on `<html>`). Dark is the base look.

<!-- Scripts may read this table. Keep the heading, the column names and their order. One row per token. Token = exact name in the source file. Token and values in backticks, values exactly as in the source file. One theme only: write "none" in the other column. -->
| Role | Token | Light | Dark |
|---|---|---|---|
| Page background | `--color-background` | `#f2f2ee` | `#0a0a0a` |
| Card | `--color-surface` | `#e8e8e4` | `#111111` |
| Raised: ghost buttons, chips, icon circles | `--color-surface-raised` | `#dcdcd8` | `#181818` |
| Elevated: navigation, toasts | `--color-surface-elevated` | `#d0d0cc` | `#202020` |
| Text | `--color-foreground` | `#0f0f0f` | `#f0f0f0` |
| Secondary text | `--color-muted` | `#444444` | `#999999` |
| Hint text | `--color-subtle` | `#595959` | `#878787` |
| Hairline | `--color-border` | `rgba(0, 0, 0, 0.09)` | `rgba(255, 255, 255, 0.07)` |
| Strong hairline | `--color-border-strong` | `rgba(0, 0, 0, 0.15)` | `rgba(255, 255, 255, 0.12)` |
| Lime, the accent | `--color-primary` | `#7aaa00` | `#c8ff00` |
| Text on lime | `--color-primary-fg` | `#000000` | `#000000` |
| Lime text | `--color-primary-ink` | `#436200` | `#c8ff00` |
| Amber, warning | `--color-accent` | `#c07800` | `#ffab00` |
| Text on amber | `--color-accent-fg` | `#000000` | `#000000` |
| Amber text | `--color-accent-ink` | `#804d00` | `#ffab00` |
| Red, error and destructive | `--color-destructive` | `#cc2233` | `#ff3d57` |
| Text on red | `--color-destructive-fg` | `#ffffff` | `#000000` |
| Red text | `--color-destructive-ink` | `#ab1a29` | `#ff3d57` |
| Green, success | `--color-success` | `#00994a` | `#00e676` |
| Green text | `--color-success-ink` | `#006630` | `#00e676` |
| Data: sky | `--color-data-sky` | `#0369a1` | `#38bdf8` |
| Data: pink | `--color-data-pink` | `#a21caf` | `#f472b6` |
| Data: violet | `--color-data-violet` | `#6d28d9` | `#a78bfa` |
| Data: teal | `--color-data-teal` | `#0f766e` | `#2dd4bf` |
| Data: rose | `--color-data-rose` | `#b91c1c` | `#fb7185` |
| Data: slate | `--color-data-slate` | `#475569` | `#94a3b8` |

- **The names can mislead:** the brand accent is `--color-primary` (lime). `--color-accent` is amber, for warnings only. The table leaves out the see-through tints (`-light`, `-mid`).
- **Coloured text uses the ink colours** (`text-primary-ink`, `text-accent-ink`, `text-success-ink`, `text-destructive-ink`), never the fill (`text-primary` and so on). Fills, borders and selection rings use the fill colours.
- **Hint text and the four ink colours pass 4.5:1 on every plain surface; don't put tinted pills on `surface-elevated`.** Never fade them with opacity.
- **Data colours** (`--color-data-*`) are for charts and goal categories, always with a shape or words.
- **Progress bars** use `primary-ink` and `accent-ink`, not the lime or amber fill, so they reach 3:1 in light.
- **Destructive buttons** are a red fill, with black text in dark and white text in light.
- **Lime never fills on hover or focus.** It fills a control only while it is pressed, or when it is the main button, or a switch or tick box that is on.
- **Switch:** black knob on lime when on, grey knob (`muted`) when off.
- **Focus ring:** uses `--color-primary-ink`: lime in dark, a darker green in light that reaches 3:1. The global `:focus-visible` ring is the only ring: add no custom ring classes, and give it 4px of room where a parent clips. It is unlayered in `globals.css`, so it beats Tailwind `outline-*` utilities.

## Type
| Use | Font | Size | Weight |
|---|---|---|---|
| Page-header title | Syne | 20 to 28px, scales with the screen | 800 |
| Welcome, Setup hub and sign-in titles | Syne | 28px | 800 |
| Getting started title | Syne | 24px | 800 |
| Buttons | Instrument Sans | 16px | 600 |
| Pop-up titles | Instrument Sans | 17px | 700 |
| Section headers | Instrument Sans | 15px | 700 |
| Names in money and goal rows | Instrument Sans | 15px | 600 |
| Amounts on money rows | Instrument Sans | 18px | 600 |
| Body and setting labels | Instrument Sans | 15 to 16px | 400 |
| Supporting text | Instrument Sans | 12 to 14px | 400 to 600 |

Both fonts load through `next/font/google` in `src/app/layout.tsx`. Syne is for the titles above and nothing else. Every number is Instrument Sans with a plain zero. Outside Syne, weights stop at 700. No monospace and no third font; the logo wordmark is a drawing.

## Shape, spacing and layout
- **Corner sizes:** pop-ups 28px (`rounded-sheet`), cards 16px (`rounded-card`), inputs 12px (`rounded-input`).
- **Corner shape:** cards and pop-ups use Apple-style corners where the browser supports them, plain corners elsewhere. Inputs, pills and circles stay plain.
- **Small shapes allowed:** tick box 6px, row outlines and divider lines 4px, tab underline (rounded top).
- **Depth:** surface steps and 1px hairlines. Anything that floats (navigation, pop-ups, toasts) gets one soft shadow. No stacked shadows, and none on cards that sit in the page.
- **Page:** side margins on a phone are 16px on Bills, Goals, Payday, Settings and sign-in, 20px on the setup screens, and 24px on Home, Updates and Getting started. Widest content is 896px on Bills, Goals and Payday, 672px on Home (896px from 1024px wide), 672px on Settings, Updates and Getting started, 512px on setup and 448px on sign-in.
- **Breakpoints:** none on a phone. From 640px wide, the 16px page margins become 24px, except on sign-in, and the page-header, Welcome and Setup hub titles grow to 32px.
- **Fixed bars:** the navigation floats, 66px high (`--nav-height`) and up to 480px wide. `--nav-bottom` clears the iPhone safe area. Pages and docked cards must clear `--nav-clearance`. Never hard-code these.

## Brand-only motion
| What moves | Speed and curve | Reason | With reduced motion |
|---|---|---|---|
| Numbers that count up or down (`useCountUp`) | 900ms by default; 700ms on the Home stats and the goal sheet; 550ms in Compare split. Ease-out cubic | It shows what just changed | The final number shows at once |
| Lime highlight on a row just added (`row-highlight`) | 1600ms fade, `ease-in-out` | It shows what just changed | Stays: colour only, nothing moves |
| Loading spinner | Turns once a second | Shows the app is working | Stops turning and fades gently (1200ms, `ease-in-out`) |

## Brand-only components
- **Money rows** (`src/components/BillCard.tsx`, `src/components/ExpenseCard.tsx`): bills and expenses share one row and one set of tags (`RowPill`): lime for Auto-Pay, amber for Expense. Manual bills have no tag.
- **Goal row** (`src/components/GoalRow.tsx`): progress ring, saved of target, and a "+" that goes once the goal is reached. The row and the "+" are separate buttons.
- **Wish row** (`src/components/WishRow.tsx`): a goal that is only tracked. Empty ring, name and cost; no pace and no "+".
- **Member pay card** (`src/components/MemberPayCard.tsx`): one person's pay, in the Payday carousel. An estimated amount is grey.
- **Logo** (`src/components/Logo.tsx`): the "f." mark, or the "funded." wordmark. Always lime ink.
- **Inbox item** (`src/components/NotificationCenter.tsx`): a row with a delete circle. It is a button only when it leads somewhere.

General pieces live in `src/components/ui/`: reuse one before making a new one. Their build rules are in `docs/conventions.md`.

## Overrides
| Shared rule | What we do | Reason | Date agreed |
|---|---|---|---|
| Buttons fit their content | Detail pop-ups: one full-width main button, then the others at equal width in one row. Single-question pop-ups: full-width buttons, stacked. Confirm boxes: two equal buttons side by side, unless the longer label needs more room | Easier to reach with a thumb | 2026-12-24 |
| People can zoom the page | Zoom is switched off | It should behave like a phone app, with no accidental zooming | 2026-12-26 |
| Spacing steps 4, 8, 16, 24, 32, 48px | 12px and 20px are also allowed | About 170 places already use them, and small phone screens need the in-between steps | 2026-12-26 |

## Rejected, don't bring back
- Monospace numbers: replaced by Instrument Sans in the redesign (#388).
- Square 2px corners: replaced by the corner sizes above in the redesign (#388).
- Lime on hover: it sticks after a tap on iPhone.

## Checks and related docs
- **Checks:** run by `npm test`.
  - `src/lib/designTokens.test.mjs`: no monospace, no text under 12px, Syne only on the titles above, coloured text uses ink, no lime on hover or focus, corner and motion tokens exist, text and data colours meet contrast in both themes, the two light blocks match, `color-scheme` is set, no `secondary` or raw palette colours or `dark:` classes, focus rings and progress bars use ink.
  - `src/lib/coreControls.test.mjs`: shared controls keep their shape, size and press effect, no hover styles in `ui/`, the text colour on red, no new square corners.
- **Related:** words in `docs/context/`, build rules in `docs/conventions.md`, decisions in `docs/adr/`, lessons in `docs/lessons.md`, hard limits in `SPEC.md` Part A.
- **Fix list:** none open (#569 closed 2026-12-31)
