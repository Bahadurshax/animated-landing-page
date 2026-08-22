# 001 — Rewrite hero frame rendering to canvas

- **Status**: DONE
- **Commit**: 45f57f4
- **Severity**: HIGH
- **Category**: Performance (AUDIT §5)
- **Estimated scope**: 2 files (`src/App.jsx`, `src/App.css`), ~90 lines changed

## Problem

The hero scrubs an 80-frame JPEG sequence against scroll position and visibly
flashes black between frames.

The root cause is `key={currentFrame}` on the `<img>`:

```jsx
/* src/App.jsx:312-319 — current */
<div className="hero-image-container">
  <img
    key={currentFrame}
    src={currentFramePath}
    alt=""
    className="hero-image"
  />
  <div className="hero-gradient"></div>
</div>
```

`key` is React's identity signal. Changing it on every frame unmounts the
existing `<img>` and mounts a brand-new element. A newly mounted `<img>` paints
as empty until its bitmap is decoded and presented, and the only thing behind it
is the hero's own ground:

```css
/* src/App.css:317-321 — current */
.hero {
  position: relative;
  height: 500vh;
  background: var(--bg-dark);   /* #0a0a0a — this is what shows through */
}
```

Two further defects make it worse:

```jsx
/* src/App.jsx:56-72 — current */
useEffect(() => {
  const loadFrames = async () => {
    const promises = Array.from({ length: TOTAL_FRAMES }, (_, i) => {
      return new Promise((resolve) => {
        const img = new Image()
        img.onload = () => {
          setLoadedFrames((prev) => new Set([...prev, i]))
          resolve()
        }
        img.onerror = resolve
        img.src = getFramePath(i)
      })
    })
    await Promise.all(promises)
  }
  loadFrames()
}, [])
```

1. Every `img` is created inside the promise scope and never retained. Once
   `loadFrames` resolves they are garbage. The browser keeps the encoded bytes in
   the HTTP cache but is free to discard the decoded bitmaps, so each swap pays a
   fresh decode.
2. `setLoadedFrames((prev) => new Set([...prev, i]))` runs 80 times, each
   allocating a new Set from the previous one (O(n²)) and triggering an App
   re-render. `loadedFrames` is never read anywhere — it is the standing lint
   error at `src/App.jsx:28`.
3. There is no gate. Scrubbing before the preload completes shows frames that
   have not been fetched, so a cold visit blanks regardless of the `key` bug.

`<img src>` swapping is the wrong primitive for frame-accurate scrubbing: the
browser presents a new source asynchronously. `canvas.drawImage()` from an
already-decoded `HTMLImageElement` is synchronous and cannot flash.

## Target

A `<canvas>` that draws retained, decoded `HTMLImageElement`s. No React state in
the per-frame path.

```jsx
/* target — element */
<div className="hero-image-container">
  <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
  <div className="hero-gradient"></div>
</div>
```

```css
/* target — src/App.css, replacing the .hero-image rule */
.hero-canvas {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
```

Frames are held in a ref:

```js
const framesRef = useRef([])          // HTMLImageElement[], retained for the page's life
const drawnFrameRef = useRef(-1)      // last index actually painted
```

Canvas backing store is sized to the frame's intrinsic dimensions (1280×720) and
`object-fit: cover` handles the letterboxing in CSS, so no manual cover math is
needed.

## Repo conventions to follow

- Frame paths come from the existing helper — do not inline the template string:
  ```js
  /* src/App.jsx:6-8 — reuse verbatim */
  const TOTAL_FRAMES = 80
  const getFramePath = (index) =>
    `/hero_animation_images/Transition_smoothly_start_202603241802_${String(index).padStart(3, '0')}.jpg`
  ```
- Refs are declared together near the top of the component alongside
  `heroRef`, `statsRef`, `lenisRef` (`src/App.jsx:33-35`).
- Effects carry a one-line `//` comment saying what they do — match that voice
  (see `src/App.jsx:37-38`, `:55`, `:74`).
- CSS class names are flat and kebab-case, no BEM, no CSS modules.

## Steps

1. **`src/App.jsx`** — delete the `loadedFrames` state declaration
   (`const [loadedFrames, setLoadedFrames] = useState(new Set())`, line 28) and
   add in its place:
   ```js
   const [framesReady, setFramesReady] = useState(false)
   ```

2. **`src/App.jsx`** — add two refs beside the existing ones (after `lenisRef`):
   ```js
   const canvasRef = useRef(null)
   const framesRef = useRef([])
   const drawnFrameRef = useRef(-1)
   ```

3. **`src/App.jsx`** — replace the whole preload effect (lines 55-72) with a
   version that retains the elements, decodes them, and flips one flag:
   ```js
   // Preload every frame and keep the decoded elements alive for the page's
   // lifetime. Dropping the references lets the browser evict decoded bitmaps,
   // which is what makes a scrubbed sequence flash.
   useEffect(() => {
     let cancelled = false

     const load = (index) =>
       new Promise((resolve) => {
         const img = new Image()
         img.decoding = 'async'
         const done = () => resolve(img)
         img.onload = () => (img.decode ? img.decode().then(done, done) : done())
         img.onerror = done
         img.src = getFramePath(index)
       })

     Promise.all(Array.from({ length: TOTAL_FRAMES }, (_, i) => load(i))).then(
       (images) => {
         if (cancelled) return
         framesRef.current = images
         setFramesReady(true)
       }
     )

     return () => {
       cancelled = true
     }
   }, [])
   ```

4. **`src/App.jsx`** — add a draw helper and a paint effect after the preload
   effect. `drawFrame` is what the scroll path calls; it early-returns when the
   index has not changed, so scrolling within one frame costs nothing:
   ```js
   // Paint one frame. Synchronous — a decoded image drawn to canvas cannot flash.
   const drawFrame = (index) => {
     const canvas = canvasRef.current
     const image = framesRef.current[index]
     if (!canvas || !image || drawnFrameRef.current === index) return

     const context = canvas.getContext('2d')
     if (!context) return

     if (canvas.width !== image.naturalWidth) {
       canvas.width = image.naturalWidth
       canvas.height = image.naturalHeight
     }
     context.drawImage(image, 0, 0)
     drawnFrameRef.current = index
   }

   // Paint the poster frame as soon as the sequence is available.
   useEffect(() => {
     if (framesReady) drawFrame(currentFrame)
   }, [framesReady, currentFrame])
   ```

5. **`src/App.jsx`** — in the scroll effect (lines 74-115), call `drawFrame`
   directly wherever `setCurrentFrame` is called, keeping `setCurrentFrame` so
   the poster effect stays correct:
   - after `setCurrentFrame(frameIndex)` → `drawFrame(frameIndex)`
   - after `setCurrentFrame(0)` → `drawFrame(0)`
   - after `setCurrentFrame(TOTAL_FRAMES - 1)` → `drawFrame(TOTAL_FRAMES - 1)`

6. **`src/App.jsx`** — replace the `<img>` (lines 313-318) with the canvas from
   the Target section. Delete the now-unused `currentFramePath` memo at
   `src/App.jsx:263` and drop `useMemo` from the React import on line 1 if
   nothing else uses it (check first — `grep -n "useMemo" src/App.jsx`).

7. **`src/App.css`** — rename the `.hero-image` rule (lines 340-345) to
   `.hero-canvas`, keeping every declaration identical.

8. **`src/App.jsx`** — gate the scrub on `framesReady` so a cold visit holds the
   poster instead of blanking. At the top of `handleScroll` in the frame effect,
   after the `heroRef` guard, add:
   ```js
   if (!framesReady) return
   ```
   and add `framesReady` to that effect's dependency array (currently `[]`).

## Boundaries

- Do NOT touch the staged text reveals (`hero-tag`, `hero-title-text`,
  `hero-subtitle`, `hero-cta`) or their `scrollProgress` thresholds. Plan 002
  owns those.
- Do NOT change the Lenis configuration in `src/App.jsx:39-53`.
- Do NOT change `.hero { height: 500vh }` — the 5:1 ratio sets the scrub speed.
- Do NOT add dependencies. Canvas 2D is built in.
- Do NOT change the frame file names or count.
- If the code at a cited line does not match this plan, STOP and report drift.

## Verification

- **Mechanical**:
  - `npx eslint src/` → zero errors. The pre-existing `loadedFrames` unused-var
    error must be gone, since step 1 deletes that state.
  - `npm run build` → succeeds.
- **Feel check**: run `npm run dev`, open the hero, and scroll slowly through the
  full 500vh:
  - No black flash at any point, at any scroll speed. Scroll fast, then flick,
    then drag the scrollbar — all three must stay continuous.
  - Reload with an empty cache (DevTools → Network → Disable cache) and scroll
    immediately. The hero holds frame 0 until the sequence is ready, then picks
    up. It must never show bare `#0a0a0a`.
  - In DevTools → Performance, record a scroll pass. There must be no
    `Image Decode` entries during the scrub — decoding happens once, up front.
- **Done when**: a full slow scroll from top of hero to bottom shows 80 distinct
  frames with zero frames of black ground between them, and the Performance
  recording shows no decode work during the scrub.

---

## Deviation from plan (recorded at execution)

**Added: early poster paint.** As written, step 8 gated `handleScroll` on
`framesReady`, which waits for all 80 frames. That is stricter than the old
`<img>`, which showed frame 0 the moment it arrived — so the plan as specified
would have left the hero on bare `#0a0a0a` for the whole preload, trading a short
flash for a long one. The preload effect now paints frame 0 as soon as it decodes,
before the full set resolves:

```js
load(0).then((first) => {
  if (cancelled) return
  framesRef.current[0] = first
  drawFrame(0)
})
```

**Moved: `drawFrame` declaration.** The plan placed it after the preload effect,
which the `react-hooks/immutability` lint rule rejects (accessed before declared).
It now sits immediately above the preload effect. It closes over refs only, so the
position is free.
