# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: marketing and brand leads at fragrance and beauty houses, viewing this page as a work sample while deciding whether this team can build their next campaign site. They arrive skeptical, scan on a laptop, and are judging whether the craft on screen is real or a template. They are not shopping for perfume.

Secondary: the developer maintaining the page, who reuses it as a demonstration artifact across pitches.

## Product Purpose

A spec-work landing page for the fictional luxury fragrance brand "Velor Noir." Its job is to prove production-grade front-end capability — specifically cinematic, scroll-driven storytelling — to a prospective client. Success is a client meeting or brief, not a purchase.

The fragrance brand is the vehicle; the demonstration is the product.

## Positioning

The differentiator is the scroll-driven 80-frame image sequence hero: a technique most agency portfolio sites either don't attempt or implement badly (janky, unpreloaded, broken on mobile). Executing it smoothly — with preloading, staged copy reveals tied to scroll progress, and a visible progress indicator — is the claim a neighboring portfolio page could not truthfully copy.

## Operating Context

Viewed as a live URL, typically in a pitch deck link or an email, on a desktop browser first. The evaluator scrolls the whole page in under a minute and forms a judgment in the first viewport. Frame-sequence assets (80 JPGs, `public/hero_animation_images/`) are the largest payload and gate perceived quality: a stalled or stuttering hero reads as incompetence, not as a loading state.

## Capabilities and Constraints

**Built:** scroll-driven 80-frame hero sequence with full preload; scroll-progress-gated copy reveals; IntersectionObserver fade-ins; animated stat counters with easing; navbar that restyles per active section; six sections (Hero, Story, Notes, Products, CTA, Footer).

**Stack:** React 19 + Vite 8, `@vitejs/plugin-react`. Single component `src/App.jsx`; styles in `src/App.css` and `src/index.css`. SVG sprite at `public/icons.svg`.

**Hard constraint:** `public/hero_animation_images/` must contain exactly 80 JPGs named `Transition_smoothly_start_202603241802_000.jpg` through `_079.jpg`. The frame count is hardcoded as `TOTAL_FRAMES`.

**Open decision — commerce:** the "Shop", "Add to Cart", and "Order Now" controls are currently inert. Whether they become a real cart, an external storefront deep-link, or stay decorative is undecided. Do not invent a checkout flow, cart state, or pricing logic on the assumption it was chosen.

**Known inconsistency:** `index.html` titles the page "NOIR ESSENCE | Premium Men's Perfume" while the page itself reads "VELOR.NOIR". Unreconciled.

## Brand Commitments

None binding. "Velor Noir" is invented for the pitch and may be renamed. No real logo, no legal copy, no approved voice guide.

The one durable commitment is category: luxury fragrance. The pitch targets fragrance and beauty brands, so the demo must stay on-category and read as a plausible perfume house rather than a generic dark landing page.

## Evidence on Hand

**Real assets:** 80-frame hero image sequence (`public/hero_animation_images/`), `src/assets/hero.png`, `public/icons.svg`, `public/favicon.svg`, `demo.gif`.

**Invented placeholder — freely rewritable, and must never be presented as fact:** the brand name "Velor Noir"; the 1987 founding year; "47 countries", "120+ ingredients", "12h longevity"; prices $165 / $225 / $295; product tiers ORIGINAL / INTENSE / ABSOLU; all fragrance notes and body copy.

**Absent — do not fabricate:** customers, testimonials, press, awards, real sales figures, shipping or returns terms, ingredient sourcing claims, real company history.

## Product Principles

1. **The first viewport is the pitch.** An evaluator decides in seconds. Whatever proves capability must be visible and moving before they scroll deliberately.
2. **Technical smoothness is the argument.** A stutter, a flash of unloaded frame, or a layout shift disproves the claim the page is making. Performance is not an optimization pass here; it is the message.
3. **Stay a plausible perfume house.** The demo persuades by being indistinguishable from real brand work in its category — not by looking like a developer showcase.
4. **Placeholder content serves the design, but never poses as fact.** Copy and numbers can be rewritten at will; they must not accumulate specificity that reads as a verifiable claim.
5. **Don't build commerce that wasn't decided.** Inert buttons are the current honest state. Cart, checkout, and pricing logic wait on a product decision.
