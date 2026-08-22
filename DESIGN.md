---
name: Velor Noir
description: A luxury fragrance landing page built as a magazine spread printed with one spot colour.
colors:
  ink: "#0a0a0a"
  paper: "#fafafa"
  paper-bright: "#ffffff"
  molten-vermilion: "#ff3d00"
  graphite: "#71717a"
  rule-dark: "rgba(0, 0, 0, 0.08)"
  rule-light: "rgba(255, 255, 255, 0.1)"
typography:
  display:
    fontFamily: "Bebas Neue, Impact, sans-serif"
    fontSize: "clamp(3.5rem, 10vw, 8rem)"
    fontWeight: 400
    lineHeight: 0.85
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Bebas Neue, Impact, sans-serif"
    fontSize: "clamp(3rem, 6vw, 5rem)"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "0.02em"
  title:
    fontFamily: "Bebas Neue, Impact, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.02em"
  body:
    fontFamily: "Space Grotesk, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.8
    letterSpacing: "normal"
  label:
    fontFamily: "Space Grotesk, system-ui, sans-serif"
    fontSize: "0.65rem"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.3em"
rounded:
  none: "0"
  pill: "50%"
spacing:
  hairline: "1px"
  xs: "0.5rem"
  sm: "1rem"
  md: "1.5rem"
  lg: "2rem"
  xl: "3rem"
  '2xl': "4rem"
  '3xl': "8rem"
  section: "10rem"
  section-loud: "12rem"
components:
  button-primary:
    backgroundColor: "{colors.paper-bright}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "1.25rem 3rem"
  button-primary-hover:
    backgroundColor: "{colors.molten-vermilion}"
    textColor: "{colors.paper-bright}"
  button-nav:
    backgroundColor: "{colors.paper-bright}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.625rem 1.5rem"
  button-nav-hover:
    backgroundColor: "{colors.molten-vermilion}"
  tag-accent:
    backgroundColor: "{colors.molten-vermilion}"
    textColor: "{colors.paper-bright}"
    rounded: "{rounded.none}"
    padding: "0.5rem 1rem"
  card-note:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper-bright}"
    rounded: "{rounded.none}"
    padding: "4rem 3rem"
  card-product:
    backgroundColor: "{colors.paper-bright}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "3rem 2rem"
---

# Design System: Velor Noir

## Overview

**Creative North Star: "The Editorial Blackout"**

This is a fashion magazine that could only afford one spot colour, and spent it well. The page moves in spreads rather than sections: a near-black hero, a white heritage spread, a blackout notes spread, a paper-white product spread, a final black closing statement. Each turn of the page is a full inversion of ground and figure, and the navigation restyles itself to whichever spread it is currently lying on top of. Nothing is soft, nothing is rounded, and nothing is decorated. The only ink that costs extra is Molten Vermilion, and it is rationed.

The register is cinematic, kinetic, and deliberate. The hero is not a static image but eighty frames pulled through the viewport by the scroll wheel across five screen-heights, with the headline, subhead, and call to action staged in at fixed points along that travel. Motion here is not garnish applied to a finished layout; it is the layout's spine. Everything that moves does so on one easing curve and in one direction — up from below, into place — so the whole page reads as a single continuous take rather than a set of independently animated parts.

Density is generous to the point of austerity. Sections breathe at 10rem of vertical padding, headings sit at a 0.85–0.9 line-height so display type locks into solid blocks, and body copy is held to narrow measures (400–500px) that keep it magazine-column-shaped no matter how wide the viewport gets. Hierarchy is carried almost entirely by scale and case: a 0.65rem label tracked out to 0.3em against a 5rem Bebas headline is the system's fundamental interval, repeated in every spread.

**Key Characteristics:**
- Full-page ground inversions between spreads, with chrome that adapts to each
- One accent colour, used as spot ink and never as decoration
- Zero corner radius on every surface, button, and card
- Display type set tight (0.85–0.9 line-height) and body type set loose (1.7–1.8)
- Wide letter-tracking (0.15em–0.3em) as the signature of all uppercase text
- Scroll position as the primary animation clock

## Colors

A three-value system — near-black, paper white, and one accent — with a single grey for secondary text. There is no colour scale, no tinting, and no secondary or tertiary accent; the palette's whole argument is that one colour used sparingly reads louder than three used evenly.

### Primary
- **Molten Vermilion** (`#ff3d00`): The spot ink. It appears on section labels, the logo's full stop, the underline that grows beneath a nav link on hover, the story title's second line, the frame's inner border, the product bottle's cap, the intensity label, and the reveal-on-hover Add to Cart. On dark grounds it also appears at very low opacity as atmosphere: 20% for the oversized `1987`, 5% as a wash behind a hovered note card. It is never a background for a large area and never a body-text colour.

### Neutral
- **Ink** (`#0a0a0a`): The dominant dark ground — hero, notes spread, CTA, footer — and simultaneously the body text colour on light spreads. The same value doing both jobs is what makes the inversions feel like one publication rather than two themes.
- **Paper** (`#fafafa`): The light page ground, used for the products spread. Very slightly warm of pure white so that cards sitting on it can be pure white and still separate.
- **Paper Bright** (`#ffffff`): Card and panel fill on light spreads, and the story spread's ground. Also the text colour on every dark spread.
- **Graphite** (`#71717a`): Secondary body copy and stat labels on light grounds only. On dark grounds, secondary text is white at 30–60% opacity rather than a grey token.
- **Rule Dark** (`rgba(0,0,0,0.08)`) / **Rule Light** (`rgba(255,255,255,0.1)`): Hairline dividers and card borders, one per ground. Borders in this system are always exactly 1px and always at low opacity; there is no heavy border anywhere.

### Imagery

The palette above governs everything the system draws. It does not govern the hero footage, which is a saturated blue-teal underwater scene and is, by area, the most colourful surface on the page. That is not a violation — photography is treated as content the frame holds, not as a palette member, and the scrim plus the Ink ground around it are what re-seat it inside the system. The consequence to respect: **do not sample the footage for UI colour.** No blue enters the interface because the hero happens to be blue, and a replacement sequence in a different hue changes nothing above.

### Named Rules

**The Spot Ink Rule.** Molten Vermilion covers well under 5% of any spread. It marks, it underlines, it fills a progress bar — it does not fill a hero, a card, or a section. If a new surface wants a second accent colour, the answer is a new grey or a new opacity of white, not a new hue.

**The Two Grounds Rule.** Every section commits fully to Ink or to Paper. There is no mid-tone section ground, no gradient between spreads, and no card that sits at a value between the two. Depth comes from which page you are on, not from how far a surface is lifted.

**The Opacity-Not-Palette Rule.** On dark grounds, secondary and tertiary text are white at 60%, 50%, and 30%. Do not introduce grey tokens for dark-ground text; the opacity ladder is the system.

## Typography

**Display Font:** Bebas Neue (fallback Impact, sans-serif)
**Body Font:** Space Grotesk (fallback system-ui, sans-serif) — *provisional; see Do's and Don'ts*

**Character:** A condensed, all-caps poster face against a geometric grotesque with unusually open apertures. Bebas Neue has no lowercase, which forces every heading into the same rectangular silhouette and gives the page its poster-like stacking. Space Grotesk supplies the technical, slightly quirky counter-voice — its 300 weight carries the hero subhead, its 700 the tracked-out micro-labels.

### Hierarchy
- **Display** (400, `clamp(3.5rem, 10vw, 8rem)`, 0.85 line-height, −0.02em tracking): The closing CTA headline only. The one place in the system where tracking goes negative and the type is allowed to fill the viewport. Reserved for a single moment per page.
- **Headline** (400, `clamp(3rem, 6vw, 5rem)`, 0.9 line-height, 0.02em): Section titles — HERITAGE, NOTES, DISCOVER. Two lines maximum, set tight enough to read as a block.
- **Hero Outline** (400, `clamp(2rem, 6vw, 4rem)`, 1.1 line-height, 0.08em, transparent fill with a 2px white stroke): The hero headline's own treatment. Wider tracking and looser leading than every other display setting, because the letterforms are hollow and need the air to stay legible over moving footage.
- **Title** (400, 1.75–2.5rem, 0.02–0.1em): Note names and product names. Tracking widens as size drops — 0.02em at 2.5rem, 0.1em at 1.75rem — so small display type keeps the same optical colour as large.
- **Stat** (400, 4rem, 1 line-height): Bebas numerals, counting up from zero on entry. The only place a number is set in the display face.
- **Body** (400, 0.95–1.125rem, 1.7–1.8 line-height): Paragraph copy, held to a 400–500px measure. Line-height stays loose to counterweight the tight display setting.
- **Label** (600–700, 0.65–0.75rem, 0.15em–0.3em, uppercase): Section kickers, nav links, button text, and stat labels. The system's connective tissue, and the most frequently repeated setting on the page.

### Named Rules

**The Tracking Ladder Rule.** Uppercase tracking scales inversely with size: 0.3em for 0.65rem kickers, 0.2em for button text, 0.15em for nav links, 0.02em for 5rem headlines. Never set uppercase text at default tracking.

**The One Display Moment Rule.** Only one element per page may use the Display size (`clamp(3.5rem, 10vw, 8rem)`). It is currently the closing CTA. A second one halves the effect of both.

**The Case Rule.** Bebas Neue has no lowercase, so every heading is uppercase by construction. Do not compensate by setting body copy in caps — the contrast between all-caps display and sentence-case body is the hierarchy.

## Layout

A centred 1400px container governs the nav, hero content, story, notes, and footer. Narrower containers signal narrower intent: products cap at 1200px, the CTA at 800px, and the products header at 600px. Horizontal padding is a constant 3rem on desktop, dropping to 1.5rem below 768px.

Vertical rhythm is set by section padding: 10rem for standard spreads, 12rem for the closing CTA, and 5rem across the board below 768px. Within a section, the interval ladder runs 0.5rem, 1rem, 1.5rem, 2rem, 3rem, 4rem, 8rem — with 8rem reserved for the story spread's two-column gap and 3rem for the divider above the stat row.

The hero is a 500vh scroll container with a 100vh sticky child. That 5:1 ratio is what gives the frame sequence room to play at a readable speed; changing the height changes the animation's pace, not just the page's length.

Two grid behaviours recur. The story spread is a symmetric `1fr 1fr` with an 8rem gap. The notes and products spreads are three-column, but they differ in kind: products uses a 2rem gap between bordered cards, while notes uses a **1px** gap over a light background so the gap itself renders as a hairline rule between flush-fitting panels.

Responsive collapse happens in two steps. At 1024px the nav links disappear entirely, the story goes single-column, and both three-column grids collapse to one. At 768px the padding halves and the footer stacks to centred column.

### Named Rules

**The Gap-As-Rule Rule.** Where panels should read as a continuous table rather than separate cards, set the grid gap to 1px and let the container's background show through as the divider. Do not add borders to the children.

**The Measure Rule.** No body paragraph exceeds 500px of measure regardless of container width. Wide containers hold wide layouts, not wide sentences.

## Elevation & Depth

The system is effectively flat. In 811 lines of component CSS there is exactly one `box-shadow` — `0 1px 3px rgba(0,0,0,0.05)` under the navigation when it sits over a light spread — and it exists to separate two near-identical whites rather than to lift anything.

Depth is carried by three other devices instead: **ground inversion** between spreads, **1px hairlines** at 8–10% opacity, and **transform** on interaction (a product card rises 8px on hover without gaining a shadow). The hero adds a fourth, specific to it: a top-and-bottom gradient scrim over the footage, transparent through the middle 40% and reaching `rgba(10,10,10,0.95)` at the bottom edge, which both anchors the text and hides the seam into the next spread.

Whether flatness is doctrine or a stage the design is passing through is **not yet decided**. This section records what the implementation does; it does not forbid a shadow vocabulary from being introduced later. If one is added, it should be defined as a named ladder here rather than accumulating one-off values in components.

## Shapes

Zero radius, universally. Buttons, cards, panels, the frame, the product bottle, the nav — every rectangle in the system is a true rectangle. The one exception is functional rather than stylistic: the 6px dot inside the hero tag (`border-radius: 50%`).

Borders are always 1px and always low-opacity — `rgba(0,0,0,0.08)` on light, `rgba(255,255,255,0.1)` on dark — with one deliberate exception: the story frame's inner border is a full-strength Molten Vermilion hairline inset 2rem from a dark panel, creating a frame-within-a-frame. That inset-border figure is the system's one recurring ornamental geometry.

The recurring silhouette is the tall portrait rectangle: the story visual at 4:5, the product image at 180×240, the product bottle at 60×140. Where the system needs to depict an object, it does so as a stacked set of hard-edged portrait rectangles rather than as a photograph.

### Named Rules

**The True Rectangle Rule.** `border-radius: 0` is not a default to be overridden — it is the form language. A rounded corner anywhere in this system is a bug.

## Components

### Buttons

Confident and tactile: weighty padding, decisive colour flips, and motion that rewards the cursor.

- **Shape:** True rectangle (`0` radius), no border.
- **Primary** (closing CTA): White fill, Ink text, `1.25rem 3rem` padding, 0.75rem/600 label type tracked to 0.2em, uppercase.
- **Primary hover:** Fill flips to Molten Vermilion, text to white, over `0.3s var(--ease)`. A hard, full-surface colour change — not a tint or a fade.
- **Hero CTA:** Same treatment at `1rem 2rem`, with an arrow glyph. On hover the gap between label and arrow expands from 1rem to 1.5rem *and* the arrow translates 4px further right — two properties animating in the same direction so the button appears to stretch toward its destination.
- **Nav button:** `0.625rem 1.5rem`, fill inverted per spread (white on dark grounds, Ink on light), hovering to Molten Vermilion in both cases.
- **Ghost / reveal** (Add to Cart): No fill or border. Molten Vermilion label, `opacity: 0` at rest, absolutely positioned at the card's bottom edge, fading to `1` only when its parent card is hovered.

### Cards / Containers

- **Corner style:** True rectangle (`0`).
- **Note card:** Ink fill, `4rem 3rem` padding, no border of its own — separation comes entirely from the parent grid's 1px gap. Hover washes the fill with `rgba(255,61,0,0.05)` over 0.4s.
- **Product card:** Paper Bright fill, 1px Rule Dark border, `3rem 2rem` padding, centred content. Hover swaps the border to Molten Vermilion and lifts the card `translateY(-8px)` — the lift and the reveal of the hidden Add to Cart happen together.
- **Shadow strategy:** None. See Elevation & Depth.

### Navigation

Fixed, full-width, `1.25rem 3rem`, transitioning background and border over 0.3s. Its defining behaviour is that it has no fixed appearance: a scroll listener resolves which section sits under the navbar and applies a matching variant.

- **Over the hero:** Translucent Ink at 50% with a 16px backdrop blur and a white 10% bottom hairline. White logo and links, white button with Ink text.
- **Over dark spreads** (notes, CTA, footer): Solid Ink, white 8% hairline, same white-on-dark contents. No blur.
- **Over light spreads** (story, products): Solid white, black 6% hairline, plus the system's only box-shadow. Contents invert to Ink text and an Ink-filled button.
- **Links:** 0.75rem/500 uppercase, 0.15em tracking, with a 2px Molten Vermilion underline that grows from `width: 0` to `100%` on hover.
- **Mobile:** The link list is removed entirely below 1024px, leaving logo and button. There is currently no drawer or replacement affordance.

### Frame Sequence Hero (signature)

The system's defining component. A 500vh section with a 100vh sticky child renders one of 80 preloaded JPEGs as a full-bleed `object-fit: cover` image, indexed by the viewport's progress through the container. Over it sit the scrim, the outlined headline, and four copy elements staged against scroll progress rather than time: the tag enters at 5%, the first headline line at 15%, the second at 30%, the subhead at 50%, and the CTA at 70%. Each enters with the same 20–30px rise and opacity fade. The scroll wheel is the timeline.

## Do's and Don'ts

### Do:
- **Do** commit each new section fully to Ink (`#0a0a0a`) or Paper (`#fafafa`), and add a matching `.nav--<section>` variant so the navigation adapts. A section without a nav variant falls back to the hero's translucent treatment over a ground it was not designed for.
- **Do** set every corner to `0`. See The True Rectangle Rule.
- **Do** track uppercase text according to The Tracking Ladder Rule — 0.3em at 0.65rem down to 0.02em at 5rem.
- **Do** route every transition through `var(--ease)` (`cubic-bezier(0.25, 0.46, 0.45, 0.94)`) at 0.3s for state changes and 0.4s for surface changes. The single curve is what makes independent animations read as one system.
- **Do** stage entrance animations as opacity plus a 20–30px upward translate. Every reveal in the system moves in the same direction.
- **Do** keep body measures at or below 500px.
- **Do** use the 1px-gap grid when panels should read as a continuous table (see The Gap-As-Rule Rule).

### Don't:
- **Don't** introduce a second accent hue. The palette is Ink, Paper, and Molten Vermilion; secondary emphasis comes from white opacity steps (60/50/30%) on dark and Graphite (`#71717a`) on light.
- **Don't** use Molten Vermilion as a large-area fill. See The Spot Ink Rule.
- **Don't** add a second element at Display scale (`clamp(3.5rem, 10vw, 8rem)`). One per page.
- **Don't** add `box-shadow` to a component ad hoc. Flatness is the current state and elevation is an open question — if depth is genuinely needed, define a named ladder in Elevation & Depth first.
- **Don't** treat `--accent-hover` (`#ff6122`), `--accent-light` (`rgba(255,61,0,0.08)`), or `--text-alt` (`#ffffff`) as live tokens. All three are declared in `src/index.css` and referenced nowhere. Either wire them up or delete them; do not build on them assuming they are load-bearing. Note that `.note-card:hover` hardcodes `rgba(255,61,0,0.05)` where `--accent-light` would have been the intended token, at a different value.
- **Don't** ship a new `.animate-on-scroll` element expecting it to animate. The IntersectionObserver at `src/App.jsx:85` adds a `.visible` class that has **no CSS rule anywhere in the project**, so the notes and products cards currently do not fade in at all. Write the hidden and visible states before relying on the class.
- **Don't** hide navigation below 1024px without a replacement. The current breakpoint deletes the link list outright, leaving mobile users no way to reach Heritage, Notes, Products, or Discover.
- **Don't** treat Space Grotesk as settled. It is the implemented body face and is documented as such, but the project's own `CLAUDE.md` names it an over-converged choice to avoid. The pairing is provisional and a replacement grotesque or a text serif against Bebas Neue is a live option; Bebas Neue itself is not in question.
