# 004 — Drive the scroll-progress bar with transform

- **Status**: DONE
- **Commit**: 45f57f4
- **Severity**: LOW
- **Category**: Performance (AUDIT §5)
- **Estimated scope**: 2 files, ~6 lines
- **Pairs with**: 002 (which stops writing the inline `width`)

## Problem

The hero's scroll indicator animates `width`, a layout property, roughly sixty
times a second for the entire 500vh scroll:

```css
/* src/App.css:498-502 — current */
.scroll-progress-fill {
  height: 100%;
  background: var(--accent);
  transition: width 0.1s linear;
}
```

```jsx
/* src/App.jsx:349-352 — current */
<div
  className="scroll-progress-fill"
  style={{ width: `${scrollProgress * 100}%` }}
/>
```

AUDIT §5 is unambiguous: animate `transform` and `opacity` only. `width` triggers
layout, then paint, then composite, on every change. The bar is only 60px wide so
the cost is small in absolute terms, but it is layout work on the main thread
during the single most performance-sensitive interaction on the page — the scrub
that plan 001 exists to keep smooth.

## Target

```css
/* target — src/App.css */
.scroll-progress-fill {
  width: 100%;
  height: 100%;
  background: var(--accent);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 0.1s linear;
}
```

The element is now full-width and scaled down; `scaleX(0.38)` reads identically
to the old `width: 38%` but runs on the compositor.

`transform-origin: left center` is required — the default `center` would make the
bar grow outward from its middle.

`linear` is correct here and must stay: AUDIT §2 assigns `linear` to constant
motion and progress indicators. This element reports a value; it does not perform
a motion.

## Repo conventions to follow

- The project's easing token is `--ease: cubic-bezier(0.25, 0.46, 0.45, 0.94)`
  (`src/index.css`), used for state and surface transitions. It deliberately does
  NOT apply here — see the note about `linear` above.
- `transform-origin` is not currently used anywhere in `src/App.css`; adding it
  here is fine, no token needed.

## Steps

1. **`src/App.css`** — replace the `.scroll-progress-fill` rule at lines 498-502
   with the Target version.

2. **`src/App.jsx`** — remove the inline `style={{ width: ... }}` from the
   progress fill at lines 349-352.

   - If plan 002 has landed, the element already carries
     `ref={progressFillRef}` and that plan's `applyProgress` already writes
     `fill.style.transform = \`scaleX(${progress})\``. Nothing further is needed.
   - If plan 002 has NOT landed, swap the inline style to:
     ```jsx
     <div
       className="scroll-progress-fill"
       style={{ transform: `scaleX(${scrollProgress})` }}
     />
     ```

## Boundaries

- Do NOT change `.scroll-progress-bar` (the 60px track) or `.scroll-progress`
  (the fixed positioning and `mix-blend-mode: difference`).
- Do NOT change the transition duration or swap `linear` for an eased curve.
- Do NOT touch any other element's transitions.
- If the code at a cited line does not match, STOP and report drift.

## Verification

- **Mechanical**:
  - `npm run build` → succeeds.
- **Feel check**: run `npm run dev` and scroll the hero:
  - The orange fill grows from the **left edge** of the track, not from its
    centre. A centre-growing bar means `transform-origin` was missed.
  - At the very top of the page the fill is invisible (scale 0); at the bottom of
    the hero it exactly fills the 60px track.
  - In DevTools → Performance, record a scroll pass and confirm the
    `.scroll-progress-fill` changes no longer appear under "Layout".
- **Done when**: the bar behaves identically to before, with zero layout
  recalculations attributable to it in a Performance recording.
