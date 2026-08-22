# 005 — WebP frame variants and a mobile set

- **Status**: DONE
- **Commit**: 45f57f4
- **Severity**: LOW
- **Category**: Performance (AUDIT §5)
- **Estimated scope**: 2 files + generated assets
- **Depends on**: 001 (the canvas loader is where the source URL is chosen)

## Problem

The hero sequence is 80 JPEGs at 1280×720, averaging 75KB, totalling **5.9MB**:

```
public/hero_animation_images/Transition_smoothly_start_202603241802_000.jpg … _079.jpg
```

Every visitor downloads all 5.9MB before the sequence is safe to scrub, including
phones rendering the hero at 390px wide — roughly a third of the pixels they are
paying for. There are no WebP variants and no `<link rel="preload">` for the first
frame, so the very first thing a cold visitor can see is the hero's bare `#0a0a0a`
ground while the bundle and frame 0 race each other.

This is not the cause of the black blinking (plan 001 owns that), but it is what
makes the blink last longer on a slow connection: the shorter the preload, the
smaller the window in which a cold scrub can find a missing frame.

`cwebp` is available on this machine.

## Target

- `public/hero_animation_images/webp/NNN.webp` — 1280×720, quality 82
- `public/hero_animation_images/webp-sm/NNN.webp` — 640×360, quality 80
- The loader picks the set from viewport width once, at preload time.
- Frame 0 of the desktop set is preloaded from `index.html`.
- The original JPEGs stay on disk untouched as the source of truth.

```js
/* target — src/App.jsx, replacing getFramePath */
const TOTAL_FRAMES = 80

// Frame sets, smallest first. Chosen once at preload time from viewport width.
const framePath = (index, set) =>
  `/hero_animation_images/${set}/${String(index).padStart(3, '0')}.webp`

const frameSetForViewport = () =>
  typeof window !== 'undefined' && window.innerWidth <= 768 ? 'webp-sm' : 'webp'
```

```html
<!-- target — index.html, inside <head> -->
<link
  rel="preload"
  as="image"
  href="/hero_animation_images/webp/000.webp"
  fetchpriority="high"
/>
```

## Repo conventions to follow

- Static assets live under `public/` and are referenced by absolute path from the
  site root (`/hero_animation_images/…`, `/icons.svg`, `/favicon.svg`).
- `index.html` already carries `<link rel="icon">` and meta tags in `<head>`;
  add the preload alongside them.

## Steps

1. **Generate the desktop set.** From the project root:
   ```bash
   mkdir -p public/hero_animation_images/webp
   for f in public/hero_animation_images/*.jpg; do
     n=$(basename "$f" .jpg | tail -c 4)
     cwebp -q 82 -quiet "$f" -o "public/hero_animation_images/webp/${n}.webp"
   done
   ```

2. **Generate the mobile set:**
   ```bash
   mkdir -p public/hero_animation_images/webp-sm
   for f in public/hero_animation_images/*.jpg; do
     n=$(basename "$f" .jpg | tail -c 4)
     cwebp -q 80 -resize 640 0 -quiet "$f" -o "public/hero_animation_images/webp-sm/${n}.webp"
   done
   ```

3. **Verify both sets have exactly 80 files** before touching any code:
   ```bash
   ls public/hero_animation_images/webp/*.webp | wc -l      # must print 80
   ls public/hero_animation_images/webp-sm/*.webp | wc -l   # must print 80
   du -sh public/hero_animation_images/webp public/hero_animation_images/webp-sm
   ```
   If either count is not 80, STOP — a partial set will reintroduce the exact
   blanking this work is meant to remove.

4. **`src/App.jsx`** — replace `getFramePath` (lines 6-8) with `framePath` and
   `frameSetForViewport` from the Target section.

5. **`src/App.jsx`** — resolve the set once in the preload effect and keep it in a
   ref so every later call agrees:
   ```js
   const frameSetRef = useRef(frameSetForViewport())
   ```
   and inside the loader, call `framePath(index, frameSetRef.current)`.

   The set is deliberately NOT recomputed on resize: swapping sets mid-session
   would discard 80 decoded images and re-download the other set.

6. **`index.html`** — add the preload link from the Target section inside
   `<head>`, after the existing `<link rel="icon">`.

7. **Do not delete the JPEGs.** They are the source the WebP sets are generated
   from. Leave them in place.

## Boundaries

- Do NOT delete or overwrite anything in `public/hero_animation_images/*.jpg`.
- Do NOT change `TOTAL_FRAMES` or the 0-79 index range.
- Do NOT add an image-processing dependency to `package.json` — `cwebp` is a
  local CLI used once, not a build step.
- Do NOT add a `<picture>` element or JPEG fallback. The frames are drawn to
  canvas, and WebP is supported by every browser this project targets.
- Do NOT introduce responsive switching on resize.
- If `cwebp` is not on PATH, STOP and report rather than substituting another
  tool or skipping the resize.

## Verification

- **Mechanical**:
  - Both `ls … | wc -l` checks in step 3 print `80`.
  - `npm run build` → succeeds.
  - `grep -c "hero_animation_images" src/App.jsx` → the only paths referenced go
    through `framePath`.
- **Feel check**: run `npm run dev`:
  - DevTools → Network, filter `webp`, reload: exactly 80 requests, from
    `/webp/`, totalling well under the previous 5.9MB.
  - Toggle device emulation to iPhone 14 (390px) and reload: the 80 requests now
    come from `/webp-sm/`.
  - Scroll the full hero on both: no visible quality drop at desktop width, no
    blanking on either.
  - Network → Disable cache, throttle to "Fast 4G", reload and scroll
    immediately. The hero holds its poster frame; it must never show bare
    `#0a0a0a`.
- **Done when**: total hero transfer is materially below 5.9MB on desktop and
  roughly a quarter of it on mobile, with no visible quality regression and no
  blanking.
