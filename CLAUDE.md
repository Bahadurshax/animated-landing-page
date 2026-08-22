# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Vite dev server (http://localhost:5173)
npm run build    # Production build to dist/
npm run preview  # Serve the production build
npm run lint     # ESLint
npx eslint src   # Lint only app code — `npm run lint` also walks
                 # .claude/skills/impeccable/scripts and reports ~80 errors there
```

No test suite.

## What this is

"Velor Noir" — a single-page spec-work landing page for a fictional luxury fragrance house,
built to demonstrate scroll-driven storytelling. React 19 + Vite 8, no router, no state
library, no backend. Everything renders from `src/App.jsx` (~940 lines); styles live in
`src/App.css` with globals and tokens in `src/index.css`.

`PRODUCT.md` records who the page is for and which content is invented placeholder
(brand name, stats, prices, all copy) versus real asset. `DESIGN.md` is the design system
(tokens, named rules, do's and don'ts). Both are maintained by the `impeccable` skill.

## Architecture

**Lenis is the scroll clock.** A single Lenis instance is created in the first effect of
`App` and stored in `lenisRef`. Every scroll-driven system subscribes to `lenis.on('scroll')`
rather than the native scroll event — including `ScrollTrigger.update()`, which lags a frame
behind otherwise. New scroll work must do the same.

**Hero frame sequence.** A 500vh `.hero` with a 100vh sticky child. 80 WebP frames are
preloaded into `framesRef` and painted to a `<canvas>` by `drawFrame(index)`, indexed by
scroll progress through the section. Two rules the current code exists to enforce:
- Decoded images are held for the page's lifetime; dropping them lets the browser evict
  bitmaps, which is what makes a scrubbed sequence flash.
- Per-frame updates bypass React — the canvas is written straight to the DOM via
  `drawFrame`. Only `heroStage` (5 copy-reveal thresholds in `REVEAL_STEPS`) goes
  through state, so the hero re-renders five times across 500vh, not once per frame.

Under `prefers-reduced-motion` the hero paints `STILL_FRAME` (the composed end state) and
the scroll effect never mounts; `stage` is forced to fully-revealed.

**Heritage drawer (`.dw`).** The most intricate piece: a sticky caption column beside a flow
of image plates, wired with GSAP ScrollTrigger inside a `gsap.matchMedia()` block that only
runs at ≥1025px with motion allowed. It splits caption headings into per-character spans at
runtime (`splitChars`), animates them with masked `yPercent` travel, and keeps an
`aria-hidden` split copy alongside a visually hidden unsplit clone for screen readers.
The matchMedia cleanup **must** restore the original caption HTML — React never re-renders
those nodes. ScrollTrigger animates only two custom properties, `--r` (plate reveal) and
`--s` (drawer lag), leaving CSS to decide what they mean.

**Everything else** is IntersectionObserver: `.animate-on-scroll` gets a `.visible` class
(states defined at `src/App.css:294`), and the stat counters run a `requestAnimationFrame`
ease-out once the row enters view.

## Invariants

- `TOTAL_FRAMES = 80` must match the file count in `public/hero_animation_images/webp/`
  (`000.webp`…`079.webp`) and `webp-sm/`. Set chosen once at preload time by viewport width;
  it is never swapped mid-session.
- `index.html` preloads `/hero_animation_images/webp/000.webp` — keep that path in sync with
  `framePath`.
- The original JPEGs in `public/hero_animation_images/` are the source of truth, not what
  renders. WebP variants were produced with `cwebp` (q82 full-size, q80 @640px wide); no
  image-processing dependency belongs in `package.json`. See `plans/005-frame-asset-pipeline.md`.
- `.hero`'s 500vh height sets the sequence's pace, not just the page's length.
- Adding a section means adding a matching `.nav--<section>` variant *and* an entry in the
  section-tracking effect's `sections` array, or the navbar falls back to hero styling.

## CSS conventions

Two token scopes: global `:root` in `src/index.css` (`--accent`, `--bg-dark`, `--font-display`,
`--ease`) and a self-contained set scoped to `.dw` in `App.css:1064` (`--ink`, `--vermilion`,
`--graphite`) with its own serif face. Don't merge them without reading `DESIGN.md` first.

Route transitions through `var(--ease)` — one curve is what makes independent animations read
as one system. Zero border-radius everywhere; one accent colour only.

## Doc drift to be aware of

`README.md` still describes the hero as rendering 80 JPGs via `<img>`; it is canvas + WebP now.
`DESIGN.md`'s "Don't" list still flags a missing `.visible` rule and a missing mobile nav —
both have since been fixed. Verify against the source before treating either doc as current.

## Tooling

`.claude/settings.local.json` runs the impeccable design detector as a PostToolUse hook on
Edit/Write and a deeper pass on Stop; expect "Checking UI changes" / "Design deep pass" after
UI edits. `plans/` holds five completed animation plans from an `improve-animations` audit —
useful history for why the hero is built the way it is.

## Rules

**Invoke the `frontend-design` skill before writing any front-end code.** Every time, every
session.

Front-end output converges on a generic "AI slop" aesthetic unless actively resisted:
- **Typography** — distinctive faces, never Inter/Roboto/Arial/system defaults.
- **Colour** — commit to one cohesive aesthetic through CSS variables. A dominant ground with
  a rationed accent beats an evenly distributed palette. No purple-gradient-on-white.
- **Motion** — one well-orchestrated staggered load beats scattered micro-interactions.
  CSS-only where it suffices.
- **Backgrounds** — build atmosphere and depth rather than defaulting to a flat fill.

Make unexpected, context-specific choices; vary theme, face, and register between generations
rather than reaching for the same safe pairing.
