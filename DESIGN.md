# DESIGN.md — US Paycheck Studio (Warp Precision Blueprint)

> Source of truth for UI implementation tokens, layout geometry, typography, motion, and accessibility constraints. Derived directly from `src/index.css`, `src/components/Layout.tsx`, and workbench components.

## 1. Visual Direction
- **Aesthetic**: Warp Precision Blueprint — tactile Swiss-ledger precision engineered for financial accuracy without dark-neon SaaS gimmicks or stock imagery.
- **Core Palette**:
  - Canvas background: `#FCFCFA` (Warm Paper Blueprint) with subtle hairline column guides (`bg-warp-columns`)
  - Primary Ink / Structural Chrome: `#0B0D0E` (Obsidian)
  - Accent / Verified Active Signal: `#C4F82A` (Kinetic Lime, used sparingly for high-contrast highlights on `#0B0D0E` backgrounds and thin 2px scroll/underline indicators)
  - Text hierarchy: `#0B0D0E` (primary), `#2B3033` (body), `#4D5154` / `#54585A` (secondary & captions, WCAG AA >= 4.5:1 on `#FCFCFA` / `#FFFFFF`), `#6B7073` (muted mono labels)
  - Borders & Surfaces: `#FFFFFF` (cards), `#F7F7F3` (tinted header strips), `#E5E5DF` / `#D4D4CC` (hairline borders)
  - Safe Positive Text on Light: `#3F5900` (accessible olive-green on `#FFFFFF`/`#F7F7F3`)
- **Rule**: Never put light `#C4F82A` text on `#FFFFFF` / `#FCFCFA` light backgrounds; always pair `#C4F82A` text with `#0B0D0E` dark surfaces.

## 2. Typography
- **Display & Headings**: `Bricolage Grotesque` (`font-blueprint`), tight tracking (`-0.02em` to `-0.03em`)
- **Body & Controls**: `Plus Jakarta Sans`, 14–15px body, relaxed leading (`1.6`)
- **Numbers, Specs & Badges**: `IBM Plex Mono` (`font-mono`), ALWAYS with `tabular-nums` for currency, percentages, and ledger columns

## 3. Layout & Spacing
- **Max Container Width**: `1260px` (`max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8`)
- **Header**: 3-zone sticky header (`h-16`) — wordmark left, single-line nav center (with 50+DC dropdown), quick search (`⌘K` / `/`) + `Verify Stub` CTA right, 2px GPU `scaleX` scroll progress indicator along bottom edge
- **Responsive Breakpoints**: verified design targets at `390px` (mobile), `768px` (tablet), `1280px` / `1440px` (desktop); tables wrapped in `overflow-x-auto`
- **Corner Radii**: crisp blueprint geometry — `2px` (`rounded-[2px]`) for tags/buttons inside ledgers, `3px` for controls, `4px` for structural cards

## 4. Interaction, Motion & Print
- **GPU-Composited Micro-Motion**: `warp-page-enter`, `warp-dropdown-enter`, `warp-panel-enter`, `warp-btn-press`, gliding `SlidingSwitch` active pill (`transform`/`opacity` only)
- **Reduced Motion**: honor `prefers-reduced-motion: reduce`
- **Ad Slot Discipline (`src/components/AdSlot.tsx`)**: optional CLS=0 reserved containers (`min-h-[90px] sm:min-h-[100px]`), strictly below primary above-the-fold calculator results; disabled by default until `VITE_ADSENSE_CLIENT` and `slotId` are configured
- **Print Styles**: Pay Stub Preview supports crisp browser Print / Save-as-PDF without clipped ledger columns

## 5. Accessibility
- Skip-to-main-content link targeting `#main-content`
- High-contrast visible `:focus-visible` outlines (`ring-2 ring-[#0B0D0E]`)
- Semantic `<header>`, `<nav aria-label>`, `<main>`, `<section>`, `<article>`, `<table>` with `<th>`
- Explicit `role="alert"` on rule-verification hold banners (`RuleManifestBanner` / `RuleUnavailablePanel`)
- Keyboard-navigable `⌘K` Quick Search modal (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`)
