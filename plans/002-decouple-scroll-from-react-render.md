# 002 — Decouple hero scroll from React rendering

- **Status**: DONE
- **Commit**: 45f57f4
- **Severity**: MEDIUM
- **Category**: Performance (AUDIT §5)
- **Estimated scope**: 1 file (`src/App.jsx`), ~40 lines changed
- **Depends on**: 001 (canvas rendering must land first)

## Problem

`handleScroll` is registered twice — once on the native scroll event and once on
Lenis's own emitter:

```jsx
/* src/App.jsx:107-108 — current */
window.addEventListener('scroll', handleScroll, { passive: true })
const unsubscribe = lenisRef.current?.on('scroll', handleScroll)
```

Both fire while scrolling, and each call writes two pieces of React state:

```jsx
/* src/App.jsx:88-97 — current */
if (scrolledPastTop >= 0 && scrolledPastTop <= totalScrollableDistance) {
  const progress = scrolledPastTop / totalScrollableDistance
  setScrollProgress(progress)
  ...
  setCurrentFrame(frameIndex)
}
```

`scrollProgress` is a continuous float, so it changes on essentially every
animation frame, and every change re-renders the entire `App` component tree —
nav, hero, story, notes, products, CTA and footer — for the whole length of a
500vh scroll. React reconciles all of it and throws almost all of it away.

The float is only ever consumed as five boolean thresholds plus one width:

```jsx
/* src/App.jsx:326, 330, 333, 337, 342 — current */
<span className={`hero-tag ${scrollProgress > 0.05 ? 'visible' : ''}`}>
<span className={`hero-title-text ${scrollProgress > 0.15 ? 'visible' : ''}`}>
<span className={`hero-title-text ${scrollProgress > 0.30 ? 'visible' : ''}`}>
<p className={`hero-subtitle ${scrollProgress > 0.50 ? 'visible' : ''}`}>
<a className={`hero-cta ${scrollProgress > 0.70 ? 'visible' : ''}`}>
```

So a value that changes ~60 times a second is driving something with six
distinct states.

## Target

- The canvas is painted from a ref inside the scroll handler (plan 001 already
  does this) — no React state in the per-frame path.
- The staged text reveals are driven by a **stage index**, `0..5`, which changes
  five times across the whole hero instead of every frame.
- The progress bar reads a ref-driven DOM write, not React state.
- `handleScroll` is bound to Lenis only, with the native listener kept solely as
  the fallback when Lenis is unavailable.

```js
/* target — module scope, beside STATS */
// Scroll-progress thresholds at which each hero element enters.
const REVEAL_STEPS = [0.05, 0.15, 0.3, 0.5, 0.7]

const stageFor = (progress) => {
  let stage = 0
  for (const step of REVEAL_STEPS) {
    if (progress > step) stage += 1
  }
  return stage
}
```

```jsx
/* target — reveals become stage comparisons */
<span className={`hero-tag ${heroStage >= 1 ? 'visible' : ''}`}>
<span className={`hero-title-text ${heroStage >= 2 ? 'visible' : ''}`}>
<span className={`hero-title-text ${heroStage >= 3 ? 'visible' : ''}`}>
<p className={`hero-subtitle ${heroStage >= 4 ? 'visible' : ''}`}>
<a className={`hero-cta ${heroStage >= 5 ? 'visible' : ''}`}>
```

## Repo conventions to follow

- Module-level constants sit above the component with a `//` comment, like
  `TOTAL_FRAMES` (`src/App.jsx:5-8`) and `NAV_LINKS` (`src/App.jsx:10-16`).
- Refs are grouped after state, before effects (`src/App.jsx:33-35`).
- `setX(prev => ...)` updater form is already used in the codebase
  (`src/App.jsx:62` before plan 001 removes it, and `setMenuOpen((open) => !open)`).

## Steps

1. **`src/App.jsx`** — add `REVEAL_STEPS` and `stageFor` at module scope, below
   the `STATS` array, exactly as written in the Target section.

2. **`src/App.jsx`** — replace the `scrollProgress` state declaration with:
   ```js
   const [heroStage, setHeroStage] = useState(0)
   ```
   and add a ref for the progress bar element beside the other refs:
   ```js
   const progressFillRef = useRef(null)
   ```

3. **`src/App.jsx`** — in the frame scroll effect, replace each
   `setScrollProgress(...)` call with a stage update plus a direct DOM write:
   ```js
   const applyProgress = (progress) => {
     setHeroStage((prev) => {
       const next = stageFor(progress)
       return next === prev ? prev : next
     })
     const fill = progressFillRef.current
     if (fill) fill.style.transform = `scaleX(${progress})`
   }
   ```
   Define `applyProgress` inside the effect, above `handleScroll`. Call it with
   `progress`, `0`, and `1` at the three sites that currently call
   `setScrollProgress`.

   `setHeroStage` with an updater that returns `prev` unchanged is a no-op in
   React — it will not re-render. That is the point: the tree renders five times
   across the hero instead of several hundred.

4. **`src/App.jsx`** — bind the handler to Lenis first and fall back to the
   native event only when Lenis is absent:
   ```js
   const lenis = lenisRef.current
   const unsubscribe = lenis?.on('scroll', handleScroll)
   if (!lenis) window.addEventListener('scroll', handleScroll, { passive: true })
   handleScroll()
   return () => {
     unsubscribe?.()
     if (!lenis) window.removeEventListener('scroll', handleScroll)
   }
   ```

5. **`src/App.jsx`** — update the five reveal class names to the `heroStage >= n`
   comparisons from the Target section.

6. **`src/App.jsx`** — attach the ref to the progress fill and drop its inline
   width style:
   ```jsx
   <div className="scroll-progress-fill" ref={progressFillRef} />
   ```
   (Plan 004 owns the matching CSS change from `width` to `transform`. If 004 has
   not landed yet, the bar will not move until it does — that is expected, and
   the two plans must ship together.)

## Boundaries

- Do NOT change the reveal thresholds themselves (0.05 / 0.15 / 0.30 / 0.50 /
  0.70). This plan changes how they are evaluated, not when things appear.
- Do NOT touch the section-tracking scroll effect (`activeSection`) — it sets
  state only when the section actually changes and is already cheap.
- Do NOT touch the stats counting effect.
- Do NOT remove the `handleScroll()` initial call.
- Do NOT add dependencies.
- If the code at a cited line does not match, STOP and report drift.

## Verification

- **Mechanical**:
  - `npx eslint src/` → zero errors.
  - `npm run build` → succeeds.
- **Feel check**: run `npm run dev` with React DevTools installed:
  - Enable Profiler → "Highlight updates when components render". Scroll the
    hero. `App` must flash five times across the whole 500vh, not continuously.
    Before this change it flashes on every frame.
  - The five hero elements still enter at the same points in the scroll as before
    — tag first, then each headline line, then subhead, then CTA.
  - The scroll-progress bar still tracks scroll smoothly (requires plan 004).
  - Scroll to the very bottom of the hero and back to the top; the reveals must
    not flicker at the threshold boundaries.
- **Done when**: a full hero scroll produces five `App` renders instead of one
  per frame, and every reveal fires at its original position.
