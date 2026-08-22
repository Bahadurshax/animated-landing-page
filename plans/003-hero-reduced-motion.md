# 003 — Reduced-motion branch for the hero sequence

- **Status**: DONE
- **Commit**: 45f57f4
- **Severity**: MEDIUM
- **Category**: Accessibility (AUDIT §6)
- **Estimated scope**: 2 files (`src/App.jsx`, `src/App.css`), ~35 lines
- **Depends on**: 001

## Problem

The hero is a 500vh scroll-jacked frame sequence. It is the largest piece of
motion on the site and it has no reduced-motion branch. The only
`prefers-reduced-motion` block in the project covers reveals and the mobile menu:

```css
/* src/App.css:1008-1022 — current, complete */
/* Reduced motion: reveals resolve instantly, nothing travels */
@media (prefers-reduced-motion: reduce) {
  .animate-on-scroll,
  .mobile-menu-links li,
  .mobile-menu-btn {
    opacity: 1;
    transform: none;
    transition: none;
  }

  .nav-toggle-bar,
  .mobile-menu {
    transition: none;
  }
}
```

Lenis's `respectReducedMotion` (default `true`, `src/App.jsx:39-53`) disables
*scroll smoothing* but does nothing about the sequence itself: a user with
vestibular sensitivity still gets 80 frames of full-viewport motion and still has
to scroll five screen-heights to get past the hero.

AUDIT §6 is explicit that reduced motion means fewer and gentler animations, not
zero. The hero's job — establish the product — survives perfectly well as a
single still frame.

## Target

Under `prefers-reduced-motion: reduce`:

- The hero collapses from `500vh` to `100vh`, so it is one screen and the page
  below is reachable normally.
- The canvas holds one representative frame and never scrubs.
- The staged text reveals are all visible immediately (no scroll-gating).
- The scroll-progress indicator is hidden — it reports a scrub that no longer
  happens.

```css
/* target — appended to the existing reduced-motion block in src/App.css */
@media (prefers-reduced-motion: reduce) {
  .hero {
    height: 100vh;
  }

  .scroll-progress {
    display: none;
  }
}
```

The representative frame is the last one, which is the composed end state of the
sequence:

```js
/* target — module scope, beside TOTAL_FRAMES */
// The frame shown when motion is reduced: the sequence's composed end state.
const STILL_FRAME = TOTAL_FRAMES - 1
```

## Repo conventions to follow

- There is exactly one `prefers-reduced-motion` block, at the very end of
  `src/App.css` (line 1008). Extend it; do not open a second one.
- Module constants live above the component with a `//` comment
  (`src/App.jsx:5-8`).
- Media queries in this file are plain `@media (max-width: …)` with no nesting.

## Steps

1. **`src/App.jsx`** — add the `STILL_FRAME` constant at module scope, directly
   under `getFramePath`.

2. **`src/App.jsx`** — add a reduced-motion hook near the other state:
   ```js
   const [reducedMotion, setReducedMotion] = useState(
     () =>
       typeof window !== 'undefined' &&
       window.matchMedia('(prefers-reduced-motion: reduce)').matches
   )

   // Track the reduced-motion preference; users can flip it while the page is open.
   useEffect(() => {
     const query = window.matchMedia('(prefers-reduced-motion: reduce)')
     const onChange = (event) => setReducedMotion(event.matches)
     query.addEventListener('change', onChange)
     return () => query.removeEventListener('change', onChange)
   }, [])
   ```
   Place this effect immediately after the Lenis effect so later effects can read
   `reducedMotion`.

3. **`src/App.jsx`** — in the poster-paint effect added by plan 001, branch on the
   preference:
   ```js
   useEffect(() => {
     if (!framesReady) return
     drawFrame(reducedMotion ? STILL_FRAME : currentFrame)
   }, [framesReady, currentFrame, reducedMotion])
   ```

4. **`src/App.jsx`** — bail out of the frame scroll handler entirely when motion
   is reduced. At the top of `handleScroll`, after the `framesReady` guard added
   by plan 001:
   ```js
   if (reducedMotion) return
   ```
   Add `reducedMotion` to that effect's dependency array.

5. **`src/App.jsx`** — force every hero reveal visible when motion is reduced.
   With plan 002 landed, this is one line at the point `heroStage` is read:
   ```js
   const stage = reducedMotion ? REVEAL_STEPS.length : heroStage
   ```
   and use `stage` in the five class names instead of `heroStage`. If plan 002 has
   NOT landed, apply the same idea to `scrollProgress` by computing
   `const progress = reducedMotion ? 1 : scrollProgress` and using `progress` in
   the five threshold comparisons.

6. **`src/App.css`** — append the two rules from the Target section inside the
   existing `@media (prefers-reduced-motion: reduce)` block at line 1009. Do not
   create a second block.

## Boundaries

- Do NOT disable Lenis. Its own `respectReducedMotion` already handles smoothing,
  and removing it would break anchor navigation.
- Do NOT hide the hero copy or the CTA — reduced motion removes movement, not
  content.
- Do NOT change the reveal thresholds.
- Do NOT change the frame assets.
- Do NOT add dependencies.
- If the code at a cited line does not match, STOP and report drift.

## Verification

- **Mechanical**:
  - `npx eslint src/` → zero errors.
  - `npm run build` → succeeds.
- **Feel check**: run `npm run dev`, then DevTools → Rendering → "Emulate CSS
  media feature prefers-reduced-motion: reduce":
  - The hero is one viewport tall; one scroll gesture reaches the Heritage
    section.
  - The hero shows a single still frame and never changes it while scrolling.
  - All hero copy — tag, both headline lines, subhead, CTA — is visible
    immediately on load, not gated behind scroll.
  - The "Scroll" progress indicator is gone.
  - Toggle the emulation back off without reloading: the hero returns to 500vh
    and scrubbing resumes. (This is what the `change` listener in step 2 buys.)
- **Done when**: with reduced motion on, the hero presents as a static poster with
  all copy legible, and no frame changes occur during a full-page scroll.

---

## Deviation from plan (recorded at execution)

**Added: a directional scrim.** Verification caught a contrast regression this
plan itself introduced. Pinning `STILL_FRAME` (the bright composed end frame) and
revealing all copy at once puts the subtitle — `rgba(255,255,255,0.6)` — over
near-white water. The stock `.hero-gradient` is a vertical scrim that is
deliberately transparent through its middle 40%, exactly where the copy sits, so
nothing protected it. Under reduced motion only, `.hero-gradient` is now a
left-to-right scrim:

```css
.hero-gradient {
  background: linear-gradient(
    to right,
    rgba(10, 10, 10, 0.92) 0%,
    rgba(10, 10, 10, 0.75) 30%,
    rgba(10, 10, 10, 0.25) 62%,
    rgba(10, 10, 10, 0.45) 100%
  );
}
```

This is scoped to the reduced-motion block; the scrolling hero is untouched.
