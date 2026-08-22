import { useState, useEffect, useRef } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import perfume1 from './assets/perfume_1.jpg'
import perfume2 from './assets/perfume_2.jpg'
import perfume3 from './assets/perfume_3.jpg'
import './App.css'

gsap.registerPlugin(ScrollTrigger)

// Splits an element into per-character spans so each letter can be animated on
// its own. Only text nodes are rewritten, so the <b> and <i> the copy relies on
// survive.
//
// Characters are nested inside a per-word wrapper rather than emitted flat.
// A transform needs a block box, so every letter has to be inline-block — and a
// run of loose inline-blocks is breakable at every letter, so lines would wrap
// mid-word. The wrapper holds each word together and puts the break back where
// it belongs, at the spaces, which stay as bare text nodes.
//
// Returns the characters in document order, which is reading order — the order
// to stagger in.
function splitChars(el) {
  const texts = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) texts.push(walker.currentNode)

  const chars = []
  texts.forEach((node) => {
    const frag = document.createDocumentFragment()
    node.nodeValue.split(/(\s+)/).forEach((part) => {
      if (!part) return
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part))
        return
      }
      const word = document.createElement("span")
      word.className = "dw-w"
      // for..of walks code points, so accented letters and em dashes stay whole
      for (const ch of part) {
        const span = document.createElement("span")
        span.className = "dw-c"
        span.textContent = ch
        word.appendChild(span)
        chars.push(span)
      }
      frag.appendChild(word)
    })
    node.parentNode.replaceChild(frag, node)
  })
  return chars
}

// Hero frame sequence
const TOTAL_FRAMES = 80

// The frame shown when motion is reduced: the sequence's composed end state.
const STILL_FRAME = TOTAL_FRAMES - 1

// Frame sets. Chosen once at preload time; swapping mid-session would throw away
// 80 decoded images and re-download the other set.
const framePath = (index, set) =>
  `/hero_animation_images/${set}/${String(index).padStart(3, '0')}.webp`

const frameSetForViewport = () =>
  typeof window !== 'undefined' && window.innerWidth <= 768 ? 'webp-sm' : 'webp'

// Scroll-progress thresholds at which each hero element enters.
const REVEAL_STEPS = [0.05, 0.15, 0.3, 0.5, 0.7]

const stageFor = (progress) => {
  let stage = 0
  for (const step of REVEAL_STEPS) {
    if (progress > step) stage += 1
  }
  return stage
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Navigation destinations, shared by the desktop bar, the mobile menu, and the footer
const NAV_LINKS = [
  { href: '#story', label: 'Heritage' },
  { href: '#notes', label: 'Notes' },
  { href: '#products', label: 'Products' },
  { href: '#discover', label: 'Discover' },
]

// Stats data
const STATS = [
  { target: 47, suffix: '', label: 'Countries' },
  { target: 120, suffix: '+', label: 'Ingredients' },
  { target: 12, suffix: 'h', label: 'Longevity' },
]

// The collection, as three concentrations of one composition. The products
// spread shows one at a time, so each tier carries everything its panel needs.
// A fragrance house sells one bottle at a time far more often than six, so the
// stepper stays single digit rather than offering a wholesale field.
const MAX_QTY = 9

// Prices are held as numbers so the cart can add them up. Everything the reader
// sees goes through here, so there is one place that decides what money looks like.
const money = (amount) => '$' + amount.toLocaleString('en-US')

const TIERS = [
  {
    name: 'ORIGINAL',
    concentration: 'Eau de Parfum',
    price: 165,
    image: perfume1,
    alt: 'The Original flacon, lit from behind against a deep blue field',
    copy: 'The composition as it was first released. Bergamot and cardamom over oud, worn light enough for the working day.',
  },
  {
    name: 'INTENSE',
    concentration: 'Parfum',
    price: 225,
    image: perfume2,
    alt: 'The Intense flacon, resting in a breaking wave at dusk',
    copy: 'The same materials at full strength. Leather and black pepper hold their place well past the afternoon.',
  },
  {
    name: 'ABSOLU',
    concentration: 'Extrait',
    price: 295,
    image: perfume3,
    alt: 'The Absolu flacon, standing in still water ringed by ripples',
    copy: 'The most concentrated of the three. Amber, musk and vetiver, and very little else in the way.',
  },
]

function App() {
  const [currentFrame, setCurrentFrame] = useState(0)
  const [heroStage, setHeroStage] = useState(0)
  const [framesReady, setFramesReady] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion)
  const [activeSection, setActiveSection] = useState('hero')
  const [menuOpen, setMenuOpen] = useState(false)
  const [statsVisible, setStatsVisible] = useState(false)
  const [statsValues, setStatsValues] = useState(STATS.map(s => ({ value: 0, suffix: s.suffix })))
  const [tier, setTier] = useState(0)
  // Kept as a string, not a number: the field is legitimately empty for as long
  // as someone is mid-edit, and forcing that back to 1 on every keystroke makes
  // it impossible to type over the existing value.
  const [qty, setQty] = useState('1')
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const tierTabsRef = useRef([])
  const cartRef = useRef(null)
  const cartTriggerRef = useRef(null)
  const heroRef = useRef(null)
  const statsRef = useRef(null)
  const lenisRef = useRef(null)
  const canvasRef = useRef(null)
  const framesRef = useRef([])
  const drawnFrameRef = useRef(-1)
  const frameSetRef = useRef(frameSetForViewport())

  // Smooth scrolling. Declared first so the scroll-driven effects below can
  // subscribe to Lenis directly and stay in step with the frame sequence.
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.12,
      autoRaf: true,
      anchors: { duration: 1.4 },
      syncTouch: false,
      stopInertiaOnNavigate: true,
    })
    lenisRef.current = lenis

    return () => {
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  // Track the reduced-motion preference; users can flip it while the page is open.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event) => setReducedMotion(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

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
        img.src = framePath(index, frameSetRef.current)
      })

    // Paint the first frame the moment it decodes, so the hero is never bare
    // ground while the rest of the sequence streams in. index.html preloads it.
    load(0).then((first) => {
      if (cancelled) return
      framesRef.current[0] = first
      drawFrame(0)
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

  // Paint the poster frame as soon as the sequence is available.
  useEffect(() => {
    if (!framesReady) return
    drawFrame(reducedMotion ? STILL_FRAME : currentFrame)
  }, [framesReady, currentFrame, reducedMotion])

  // Handle scroll for frame animation. The canvas is written straight to the
  // DOM; only the reveal stage goes through React, and that changes five times
  // across the whole hero instead of every frame.
  useEffect(() => {
    if (!framesReady || reducedMotion) return

    const applyProgress = (progress) => {
      setHeroStage((prev) => {
        const next = stageFor(progress)
        return next === prev ? prev : next
      })
    }

    const handleScroll = () => {
      if (!heroRef.current) return

      const heroElement = heroRef.current
      const rect = heroElement.getBoundingClientRect()
      const viewportHeight = window.innerHeight
      const totalScrollHeight = heroElement.offsetHeight

      // Calculate scroll progress (0 to 1)
      const scrolledPastTop = -rect.top
      const totalScrollableDistance = totalScrollHeight - viewportHeight

      if (scrolledPastTop >= 0 && scrolledPastTop <= totalScrollableDistance) {
        const progress = scrolledPastTop / totalScrollableDistance
        applyProgress(progress)

        // Map progress to frame index
        const frameIndex = Math.min(
          TOTAL_FRAMES - 1,
          Math.floor(progress * TOTAL_FRAMES)
        )
        setCurrentFrame(frameIndex)
        drawFrame(frameIndex)
      } else if (scrolledPastTop < 0) {
        setCurrentFrame(0)
        drawFrame(0)
        applyProgress(0)
      } else {
        setCurrentFrame(TOTAL_FRAMES - 1)
        drawFrame(TOTAL_FRAMES - 1)
        applyProgress(1)
      }
    }

    const lenis = lenisRef.current
    const unsubscribe = lenis?.on('scroll', handleScroll)
    if (!lenis) window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Initial call
    return () => {
      unsubscribe?.()
      if (!lenis) window.removeEventListener('scroll', handleScroll)
    }
  }, [framesReady, reducedMotion])

  // Intersection Observer for section animations
  useEffect(() => {
    const sections = document.querySelectorAll('.animate-on-scroll')

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible')
          }
        })
      },
      { threshold: 0.1, rootMargin: '-50px' }
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  // Intersection Observer for stats counting animation
  useEffect(() => {
    if (!statsRef.current) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !statsVisible) {
            setStatsVisible(true)
          }
        })
      },
      { threshold: 0.3 }
    )

    observer.observe(statsRef.current)
    return () => observer.disconnect()
  }, [statsVisible])

  // Animate stats counting
  useEffect(() => {
    if (!statsVisible) return

    const duration = 2000 // 2 seconds
    const startTime = performance.now()

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)

      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4)

      setStatsValues(STATS.map(stat => ({
        value: Math.round(stat.target * easeOutQuart),
        suffix: stat.suffix
      })))

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    requestAnimationFrame(animate)
  }, [statsVisible])

  // impeccable-drawer-driver: scroll-links the Heritage drawer (synced captions,
  // plate reveals) with GSAP ScrollTrigger.
  //
  // ScrollTrigger animates three custom properties rather than the geometry
  // itself, so the CSS keeps ownership of what each property means and the
  // preview knobs (reveal shape, lag multiplier) still apply on top:
  //   --r  plate reveal, 0 to 1
  //   --s  drawer lag offset, in px
  //   --x  exit retraction, 0 to 1
  //
  // The column is pinned with position: sticky rather than ScrollTrigger pin.
  // Pinning a grid track injects a pin-spacer that would break the two-column
  // track sizing, and sticky costs no scroll work.
  useEffect(() => {
    const root = document.querySelector(".dw")
    if (!root) return

    // Lenis drives scroll position, so ScrollTrigger must read from Lenis
    // rather than the native scroll event or it lags a frame behind.
    const lenis = lenisRef.current
    const onLenisScroll = () => ScrollTrigger.update()
    lenis?.on("scroll", onLenisScroll)

    const mm = gsap.matchMedia()

    mm.add(
      { isWide: "(min-width: 1025px)", isReduced: "(prefers-reduced-motion: reduce)" },
      (context) => {
        const { isWide, isReduced } = context.conditions
        if (!isWide || isReduced) return

        const capsBox = root.querySelector(".dw-caps")
        capsBox?.classList.add("is-driven")

        const plates = gsap.utils.toArray(".dw-plate", root)
        const caps = gsap.utils.toArray(".dw-cap", root)

        plates.forEach((plate, index) => {
          // Grows to full width on arrival, and does it again every time the
          // plate arrives — scrolling back down past the drawer and returning
          // replays the growth rather than finding the plate already open.
          //
          // Not scrubbed: the growth runs on its own clock so it reads the same
          // whether the reader eases in or flicks the wheel. What the scroll
          // controls is only which direction it is going — `reverse` closes the
          // plate back toward the edge it came from once it drops below the
          // start line, which is what leaves it at 0 to grow from next time.
          // Reversing rather than resetting also means a plate caught halfway
          // out and scrolled back in resumes from where it is instead of
          // snapping shut first.
          gsap.fromTo(
            plate,
            { "--r": 0 },
            {
              "--r": 1,
              duration: 1.1,
              ease: "power3.out",
              scrollTrigger: {
                trigger: plate,
                start: "top 88%",
                toggleActions: "play none none reverse",
              },
            }
          )

          // staggered drawer lag: deeper plates travel further
          const lag = 1 + index * 0.9
          gsap.fromTo(
            plate,
            { "--s": 28 * lag + "px" },
            {
              "--s": -28 * lag + "px",
              ease: "none",
              scrollTrigger: { trigger: plate, start: "top bottom", end: "bottom top", scrub: true },
            }
          )

          // The plate closes back into the drawer on the way out: its bottom
          // edge rises as it leaves through the top, so the picture pulls away
          // under its own power instead of only being carried off by the
          // scroll. The window runs from the plate's top reaching the top of
          // the viewport to its bottom reaching the same line — the whole of
          // it is the stretch where the lower part of the plate, which is what
          // the clip is eating, is still the part on screen.
          //
          // Scrubbed and uneased: the scroll is the clock, so scrolling back
          // down draws the plate open again from exactly where it was left.
          gsap.fromTo(
            plate,
            { "--x": 0 },
            {
              "--x": 1,
              ease: "none",
              scrollTrigger: { trigger: plate, start: "top top", end: "bottom top", scrub: true },
            }
          )
        })

        // Caption handoff.
        //
        // Each plate owns a caption, and the plate's leading edge crossing the
        // viewport centre — the line the pinned column reads on — is what hands
        // the copy over, in both directions. Giving each caption a
        // top-bottom/bottom-top range does not work here: a plate is on screen
        // for a viewport height plus its own height, so neighbouring ranges
        // overlap and two captions end up stacked in the same grid cell.
        //
        // The reveal runs on its own clock rather than scrubbing with scroll.
        // A word-by-word stagger tied to scroll position collapses into a
        // single jump the moment someone flicks the wheel; on its own timing it
        // stays legible at any scroll speed.
        let restoreCaps = null

        if (plates.length > 1 && caps.length === plates.length) {
          // Stash the rendered markup first: React never re-renders these nodes
          // on its own, but the breakpoint cleanup has to hand back the DOM it
          // was given rather than a tree full of injected spans.
          const original = caps.map((cap) => cap.innerHTML)

          // Per-character inline-blocks get read out letter by letter by some
          // screen readers, so the split copy is taken out of the accessibility
          // tree and an unsplit, visually hidden clone stands in for it. The
          // clone sits beside the caption rather than inside it, because a child
          // of an aria-hidden element is hidden too. All three clones stay
          // readable at once, which is what the mobile and reduced-motion
          // layouts show anyway.
          const clones = caps.map((cap) => {
            const clone = document.createElement("div")
            clone.className = "dw-sr"
            clone.innerHTML = cap.innerHTML
            cap.setAttribute("aria-hidden", "true")
            cap.parentNode.appendChild(clone)
            return clone
          })
          // Only the heading is split into letters. The body paragraph is
          // left whole and fades up as one block: at ~135 letters
          // a per-letter cascade either blurs into a sweep or runs long enough
          // that a reader scrolling at any pace never sees it finish, and a
          // paragraph is read as prose rather than watched as an effect.
          //
          // `blocks[cap]` is one array of letters per split block; `letters[cap]`
          // is all of them flattened, for the exit and for parking them offscreen.
          const copies = caps.map((cap) => cap.querySelector(".dw-cap-copy"))
          const blocks = caps.map((cap, i) =>
            Array.from(cap.children)
              .filter((block) => block !== copies[i])
              .map((block) => splitChars(block))
          )
          const letters = blocks.map((sets) => sets.flat())

          // How far a letter travels, as a percentage of its own height. Past
          // 100% it is fully clear of its mask's content box; the extra covers
          // the padding the mask carries so descenders are not clipped.
          const RISE = 125

          // Seconds each split block spends handing its letters in, and where
          // it starts on the caption's timeline. The heading gets the widest
          // window because it is the shortest — spreading ~20 letters over 0.8s
          // puts them 40ms apart, which is where the eye reads them as landing
          // one at a time rather than sweeping past.
          // Still a list: `blocks` is one entry per split block, and the lookup
          // below clamps, so a second split block added to a caption inherits
          // the heading's cadence rather than crashing.
          const CADENCE = [
            { spread: 0.8, at: 0 }, // heading
          ]

          // The paragraph comes in under the tail of the heading, so the
          // caption arrives as one gesture rather than two separate ones.
          const COPY_AT = 0.72

          let active = -1

          // The in-flight reveal, kept so an interrupted caption can be cut
          // off cleanly rather than left finishing under the next one.
          let running = null

          const show = (index, instant) => {
            if (index === active) return
            const previous = active
            // Travel follows the scroll. Going down, the outgoing letters leave
            // through the top of their mask and the next arrive from below;
            // scrolling back up, both reverse. Motion that always ran one way
            // would contradict the direction the reader is actually moving.
            const dir = previous >= 0 && index < previous ? -1 : 1
            active = index

            running?.kill()
            running = null

            if (previous >= 0) {
              // .to() rather than a fresh fromTo, so letters caught mid-slide
              // retarget from where they are instead of snapping back first.
              // The exit is one quick sweep: it is the part the reader has
              // already finished with.
              gsap.to(letters[previous], {
                yPercent: -RISE * dir,
                duration: 0.45,
                ease: "power2.out",
                stagger: { amount: 0.3, from: "start" },
                overwrite: true,
              })
              if (copies[previous]) {
                gsap.to(copies[previous], {
                  autoAlpha: 0,
                  y: -14 * dir,
                  duration: 0.35,
                  ease: "power2.out",
                  overwrite: true,
                })
              }
            }

            if (instant) {
              gsap.set(letters[index], { yPercent: 0 })
              if (copies[index]) gsap.set(copies[index], { autoAlpha: 1, y: 0 })
              return
            }

            // The heading hands its letters in one at a time, on a strong
            // ease-out — power4.out is GSAP's cubic-bezier(0.23, 1, 0.32, 1).
            running = gsap.timeline()
            blocks[index].forEach((block, i) => {
              const { spread, at } = CADENCE[Math.min(i, CADENCE.length - 1)]
              running.fromTo(
                block,
                { yPercent: RISE * dir },
                {
                  yPercent: 0,
                  duration: 0.5,
                  ease: "power4.out",
                  stagger: { amount: spread, from: "start" },
                  overwrite: true,
                },
                at
              )
            })

            // The paragraph is unsplit and unmasked, so unlike the letters it
            // does need opacity to arrive — a plain fade up.
            if (copies[index]) {
              running.fromTo(
                copies[index],
                { autoAlpha: 0, y: 18 * dir },
                { autoAlpha: 1, y: 0, duration: 0.6, ease: "power4.out", overwrite: true },
                COPY_AT
              )
            }
          }

          // Nothing fades: a caption is hidden by having its letters parked
          // outside their masks, not by opacity. The containers stay opaque so
          // there is never a half-faded glyph on screen.
          gsap.set(caps, { autoAlpha: 1, y: 0 })
          letters.forEach((set) => gsap.set(set, { yPercent: RISE }))
          copies.forEach((copy) => copy && gsap.set(copy, { autoAlpha: 0 }))

          plates.forEach((plate, index) => {
            ScrollTrigger.create({
              trigger: plate,
              start: "top center",
              end: "bottom center",
              // No onLeave: in the gap between two plates the outgoing caption
              // stays put rather than leaving the column empty.
              onEnter: () => show(index),
              onEnterBack: () => show(index),
            })
          })

          // Loading part-way down the page lands mid-run, where no trigger will
          // fire by itself — settle straight onto the right caption, unanimated
          // because there was no transition for the reader to have watched.
          const middle = window.innerHeight / 2
          let landed = -1
          plates.forEach((plate, index) => {
            if (plate.getBoundingClientRect().top <= middle) landed = index
          })
          if (landed >= 0) show(landed, true)

          restoreCaps = () => {
            clones.forEach((clone) => clone.remove())
            caps.forEach((cap, i) => {
              cap.removeAttribute("aria-hidden")
              cap.innerHTML = original[i]
            })
          }
        }

        return () => {
          capsBox?.classList.remove("is-driven")
          restoreCaps?.()
        }
      }
    )

    return () => {
      lenis?.off("scroll", onLenisScroll)
      mm.revert()
    }
  }, [])

  // Track which section the navbar is currently over
  useEffect(() => {
    const handleScroll = () => {
      const navbarHeight = 80
      const scrollY = window.scrollY + navbarHeight

      const sections = [
        { name: 'hero', element: document.querySelector('.hero') },
        { name: 'story', element: document.querySelector('.story') },
        { name: 'notes', element: document.querySelector('.notes') },
        { name: 'products', element: document.querySelector('.products') },
        { name: 'cta', element: document.querySelector('.cta') },
        { name: 'footer', element: document.querySelector('.footer') },
      ]

      // Find the current section by checking which one the navbar is over
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i]
        if (section.element) {
          const rect = section.element.getBoundingClientRect()
          const sectionTop = rect.top + window.scrollY
          const sectionBottom = rect.bottom + window.scrollY

          if (scrollY >= sectionTop && scrollY < sectionBottom) {
            setActiveSection(section.name)
            return
          }
        }
      }

      // Default to hero if no section found
      setActiveSection('hero')
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    const unsubscribe = lenisRef.current?.on('scroll', handleScroll)
    handleScroll() // Initial call
    return () => {
      window.removeEventListener('scroll', handleScroll)
      unsubscribe?.()
    }
  }, [])

  // One lock for both overlays. Held together rather than one effect each, so
  // closing the menu while the cart is still open cannot hand scrolling back.
  const overlayOpen = menuOpen || cartOpen
  useEffect(() => {
    if (!overlayOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    lenisRef.current?.stop()

    return () => {
      document.body.style.overflow = previousOverflow
      lenisRef.current?.start()
    }
  }, [overlayOpen])

  // Mobile menu: close on Escape, and close if the viewport grows past the breakpoint
  useEffect(() => {
    if (!menuOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    const handleResize = () => {
      if (window.innerWidth > 1024) setMenuOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
    }
  }, [menuOpen])

  // Cart drawer: it is a modal dialog, so focus goes in on open, stays inside
  // while it is there, and comes back to the button that opened it on close.
  useEffect(() => {
    if (!cartOpen) return

    const drawer = cartRef.current
    const trigger = cartTriggerRef.current
    drawer?.querySelector('.cart-close')?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setCartOpen(false)
        return
      }
      if (event.key !== 'Tab' || !drawer) return

      const stops = drawer.querySelectorAll('button:not([disabled])')
      if (!stops.length) return
      const first = stops[0]
      const last = stops[stops.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      trigger?.focus()
    }
  }, [cartOpen])

  // Menu links can't rely on Lenis's own anchor handling: Lenis is stopped
  // while the menu is open, so restart it before asking it to scroll.
  const handleMenuNavigate = (event, href) => {
    event.preventDefault()
    setMenuOpen(false)
    const lenis = lenisRef.current
    if (!lenis) {
      document.querySelector(href)?.scrollIntoView()
      return
    }
    lenis.start()
    lenis.scrollTo(href, { duration: 1.4 })
  }

  // A different bottle is a different order, so the count starts over with it.
  const selectTier = (index) => {
    setTier(index)
    setQty('1')
  }

  // Arrow keys move between concentrations, which is what a tablist owes a
  // keyboard. Only the selected tab is tabbable, so Tab leaves the group
  // instead of walking through all three.
  const handleTierKey = (event) => {
    const last = TIERS.length - 1
    let next = null
    if (event.key === 'ArrowRight') next = tier === last ? 0 : tier + 1
    else if (event.key === 'ArrowLeft') next = tier === 0 ? last : tier - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    if (next === null) return
    event.preventDefault()
    selectTier(next)
    tierTabsRef.current[next]?.focus()
  }

  // The steppers work off the committed number, so they behave predictably even
  // while the field itself is empty.
  const qtyNumber = Math.min(MAX_QTY, Math.max(1, parseInt(qty, 10) || 1))
  const stepQty = (delta) => setQty(String(Math.min(MAX_QTY, Math.max(1, qtyNumber + delta))))

  // Clamp on blur rather than on change: 12 has to survive being a 1 on its way
  // to being typed, and an empty field has to survive the moment before a digit.
  const commitQty = () => setQty(String(qtyNumber))

  // Cart lines are keyed by tier name. Adding a bottle already in the cart adds
  // to that line rather than opening a second one for the same thing.
  const addToCart = () => {
    const { name } = TIERS[tier]
    setCart((lines) => {
      const held = lines.find((line) => line.name === name)
      if (!held) return [...lines, { name, qty: qtyNumber }]
      return lines.map((line) =>
        line.name === name
          ? { ...line, qty: Math.min(MAX_QTY, line.qty + qtyNumber) }
          : line
      )
    })
    // Opening on add is the receipt: without it nothing on screen confirms the
    // press, and the count in the bar is too small to notice changing.
    setMenuOpen(false)
    setCartOpen(true)
  }

  const stepLine = (name, delta) =>
    setCart((lines) =>
      lines.map((line) =>
        line.name === name
          ? { ...line, qty: Math.min(MAX_QTY, Math.max(1, line.qty + delta)) }
          : line
      )
    )

  const removeLine = (name) =>
    setCart((lines) => lines.filter((line) => line.name !== name))

  const tierFor = (name) => TIERS.find((item) => item.name === name)
  const cartCount = cart.reduce((total, line) => total + line.qty, 0)
  const cartTotal = cart.reduce(
    (total, line) => total + tierFor(line.name).price * line.qty,
    0
  )

  const goToProducts = () => {
    setCartOpen(false)
    const lenis = lenisRef.current
    if (lenis) lenis.scrollTo('#products', { duration: 1.4 })
    else document.querySelector('#products')?.scrollIntoView()
  }

  // Reduced motion shows the hero fully composed instead of gating it on scroll.
  const stage = reducedMotion ? REVEAL_STEPS.length : heroStage

  return (
    <>
      {/* Navigation */}
      <nav className={`nav nav--${activeSection}${menuOpen ? ' nav--menu-open' : ''}`}>
        <div className="logo">
          VELOR<span className="logo-accent">.</span>NOIR
        </div>
        <ul className="nav-links">
          {NAV_LINKS.map((link) => (
            <li key={link.href}><a href={link.href}>{link.label}</a></li>
          ))}
        </ul>
        <button
          type="button"
          className="nav-btn"
          ref={cartTriggerRef}
          onClick={() => { setMenuOpen(false); setCartOpen(true) }}
          aria-haspopup="dialog"
          aria-expanded={cartOpen}
          aria-controls="cart-drawer"
        >
          Cart{cartCount > 0 ? ` (${cartCount})` : ''}
        </button>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="nav-toggle-bar"></span>
          <span className="nav-toggle-bar"></span>
        </button>
      </nav>

      {/* Mobile menu — the replacement for the nav links hidden below 1024px */}
      <div
        id="mobile-menu"
        className={`mobile-menu ${menuOpen ? 'open' : ''}`}
        inert={!menuOpen}
      >
        <ul className="mobile-menu-links">
          {NAV_LINKS.map((link, index) => (
            <li key={link.href} style={{ '--i': index }}>
              <a href={link.href} onClick={(e) => handleMenuNavigate(e, link.href)}>{link.label}</a>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={(e) => handleMenuNavigate(e, '#products')}
        >
          Shop the Collection
        </button>
      </div>

      {/* Cart drawer. Its own blackout ground, so it reads the same over the
          light spreads and the dark ones without needing a variant each. */}
      <div
        className={`cart-scrim ${cartOpen ? 'open' : ''}`}
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside
        id="cart-drawer"
        className={`cart ${cartOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        inert={!cartOpen}
        ref={cartRef}
      >
        <div className="cart-head">
          <h2 className="cart-title" id="cart-title">
            Cart{cartCount > 0 ? ` (${cartCount})` : ''}
          </h2>
          <button
            type="button"
            className="cart-close"
            onClick={() => setCartOpen(false)}
          >
            Close
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="cart-empty">
            <p className="cart-empty-line">Nothing here yet.</p>
            <p className="cart-empty-sub">
              The collection is one composition at three concentrations.
            </p>
            <button type="button" className="cart-empty-btn" onClick={goToProducts}>
              View the Collection
            </button>
          </div>
        ) : (
          <>
            <ul className="cart-list">
              {cart.map((line) => {
                const item = tierFor(line.name)
                return (
                  <li className="cart-line" key={line.name}>
                    <img className="cart-thumb" src={item.image} alt="" />
                    <div className="cart-line-body">
                      <div className="cart-line-top">
                        <h3 className="cart-line-name">{item.name}</h3>
                        <span className="cart-line-price">
                          {money(item.price * line.qty)}
                        </span>
                      </div>
                      <p className="cart-line-conc">{item.concentration}</p>
                      <div className="cart-line-controls">
                        <div className="cart-qty">
                          <button
                            type="button"
                            className="cart-step"
                            onClick={() => stepLine(line.name, -1)}
                            disabled={line.qty <= 1}
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            &#8722;
                          </button>
                          <span className="cart-qty-value">{line.qty}</span>
                          <button
                            type="button"
                            className="cart-step"
                            onClick={() => stepLine(line.name, 1)}
                            disabled={line.qty >= MAX_QTY}
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="cart-remove"
                          onClick={() => removeLine(line.name)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="cart-foot">
              <div className="cart-total-row">
                <span className="cart-total-key">Subtotal</span>
                <span className="cart-total">{money(cartTotal)}</span>
              </div>
              <button type="button" className="cart-checkout">Checkout</button>
            </div>
          </>
        )}
      </aside>

      {/* Hero Section with Scroll Animation */}
      <section className="hero" ref={heroRef}>
        <div className="hero-sticky">
          <div className="hero-image-container">
            <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
            <div className="hero-gradient"></div>
          </div>

          <div className="hero-content">
            <span className={`hero-tag ${stage >= 1 ? 'visible' : ''}`}>New Collection 2026</span>
            <h1 className="hero-title">
              <span className="hero-title-line">
                <span className={`hero-title-text ${stage >= 2 ? 'visible' : ''}`}>VELOCITY</span>
              </span>
              <span className="hero-title-line">
                <span className={`hero-title-text ${stage >= 3 ? 'visible' : ''}`}>IN MOTION</span>
              </span>
            </h1>
            <p className={`hero-subtitle ${stage >= 4 ? 'visible' : ''}`}>
              A bold statement of modern masculinity. Designed for those who move with purpose.
            </p>
            <a
              href="#products"
              className={`hero-cta ${stage >= 5 ? 'visible' : ''}`}
            >
              Explore Collection
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </a>
          </div>

        </div>
      </section>

      {/* Story Section */}
      <section className="story dw" id="story">
        <div className="dw-inner">
          <div className="dw-pin">
            <div className="dw-pin-body">
              <div className="dw-caps">
                <div className="dw-cap dw-cap--1">
                  <h2 className="dw-title">Crafted for <i>the bold</i></h2>
                  <p className="dw-cap-copy">
                    <b>Every bottle represents a decade of relentless pursuit.</b> The
                    house sets a composition aside for as long as it takes, and
                    releases nothing before it has settled.
                  </p>
                </div>
                <div className="dw-cap dw-cap--2">
                  <h2 className="dw-title">Sourced, <i>never substituted</i></h2>
                  <p className="dw-cap-copy">
                    <b>Held to one grade, and one grade only.</b> Our master perfumers
                    draw absolutes from a short list of growers, one harvest at
                    a time, and accept no stand-in for a poor year.
                  </p>
                </div>
                <div className="dw-cap dw-cap--3">
                  <h2 className="dw-title">It moves as <i>the day does</i></h2>
                  <p className="dw-cap-copy">
                    <b>What begins sharp resolves warm.</b> The composition opens bright
                    and citric, settles into resin and skin, and reveals another
                    dimension with every hour it is worn.
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="dw-flow">
            <figure className="dw-plate">
              <div className="dw-plate-img">
                <img src={perfume1} alt="Dark glass flacon lit from behind against a deep blue field" loading="lazy" decoding="async" width="736" height="1308" />
              </div>
            </figure>
            <figure className="dw-plate">
              <div className="dw-plate-img">
                <img src={perfume2} alt="Flacon resting in a breaking wave at dusk" loading="lazy" decoding="async" width="736" height="1104" />
              </div>
            </figure>
            <figure className="dw-plate">
              <div className="dw-plate-img">
                <img src={perfume3} alt="Flacon standing in still water, ringed by ripples and droplets" loading="lazy" decoding="async" width="736" height="1104" />
              </div>
            </figure>
            <div className="dw-figs" ref={statsRef}>
              {statsValues.map((stat, index) => (
                <div className="dw-cell" key={STATS[index].label}>
                  <div className="dw-num">{stat.value}{stat.suffix}</div>
                  <div className="dw-cellkey">{STATS[index].label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>


      {/* Notes Section */}
      <section className="notes" id="notes">
        <div className="notes-header">
          <div>
            <p className="notes-label">The Fragrance</p>
            <h2 className="notes-title">NOTES</h2>
          </div>
          <p className="notes-intro">
            A carefully orchestrated composition that evolves throughout the day,
            revealing new dimensions with every hour.
          </p>
        </div>
        {/* Six cells for six pieces of content. Every photograph is landscape,
            so the spans give the images width rather than height and the rhythm
            comes from which side of each row they sit on. */}
        <div className="notes-bento">
          <article className="nb-cell nb-note animate-on-scroll" style={{ '--i': 0 }}>
            <p className="note-type">Top</p>
            <h3 className="note-name">FIRST IMPRESSION</h3>
            <p className="note-ingredients">Bergamot · Cardamom · Pink Pepper</p>
            <p className="note-desc">
              An explosive opening that captures attention instantly. Fresh bergamot
              meets the warmth of cardamom and the subtle spice of pink pepper.
            </p>
          </article>

          <figure className="nb-cell nb-pic nb-wide animate-on-scroll" style={{ '--i': 1 }}>
            <img
              src="/images/note-top.webp"
              alt="Bergamot cut in half beside split cardamom pods and scattered pink peppercorns on dark slate"
              loading="lazy"
              decoding="async"
            />
          </figure>

          <article className="nb-cell nb-note nb-wide animate-on-scroll" style={{ '--i': 2 }}>
            <p className="note-type">Heart</p>
            <h3 className="note-name">THE CORE</h3>
            <p className="note-ingredients">Oud · Leather · Black Pepper</p>
            <p className="note-desc">
              The mysterious heart that defines your presence. Precious oud wood
              intertwines with rich leather and sharp black pepper.
            </p>
          </article>

          <figure className="nb-cell nb-pic animate-on-scroll" style={{ '--i': 3 }}>
            <img
              src="/images/note-heart.webp"
              alt="A broken block of agarwood resting on folded aged leather with black peppercorns"
              loading="lazy"
              decoding="async"
            />
          </figure>

          <figure className="nb-cell nb-pic animate-on-scroll" style={{ '--i': 4 }}>
            <img
              src="/images/note-base.webp"
              alt="A tangle of dried vetiver roots across dark stone beside a backlit piece of amber"
              loading="lazy"
              decoding="async"
            />
          </figure>

          <article className="nb-cell nb-note nb-wide animate-on-scroll" style={{ '--i': 5 }}>
            <p className="note-type">Base</p>
            <h3 className="note-name">THE TRAIL</h3>
            <p className="note-ingredients">Amber · Musk · Vetiver</p>
            <p className="note-desc">
              The foundation that lingers for hours. Warm amber and sensual musk
              create an unforgettable signature that stays with you.
            </p>
          </article>
        </div>
      </section>

      {/* Products Section */}
      <section className="products" id="products">
        <div className="products-header">
          <p className="products-label">The Collection</p>
          <h2 className="products-title">DISCOVER</h2>
        </div>
        <div className="pc animate-on-scroll">
          <div className="pc-tabs" role="tablist" aria-label="Concentration">
            {TIERS.map((item, index) => (
              <button
                key={item.name}
                type="button"
                role="tab"
                id={`tier-tab-${index}`}
                aria-selected={index === tier}
                aria-controls="tier-panel"
                tabIndex={index === tier ? 0 : -1}
                ref={(node) => { tierTabsRef.current[index] = node }}
                className={`pc-tab ${index === tier ? 'is-on' : ''}`}
                onClick={() => selectTier(index)}
                onKeyDown={handleTierKey}
              >
                {item.name}
              </button>
            ))}
          </div>

          <div
            className="pc-body"
            id="tier-panel"
            role="tabpanel"
            aria-labelledby={`tier-tab-${tier}`}
          >
            {/* All three stay mounted so a switch is a crossfade between two
                decoded images rather than a fresh load. */}
            <div className="pc-plate">
              {TIERS.map((item, index) => (
                <img
                  key={item.name}
                  src={item.image}
                  alt={item.alt}
                  aria-hidden={index !== tier}
                  className={index === tier ? 'is-on' : ''}
                  loading="lazy"
                  decoding="async"
                  width="736"
                  height="1104"
                />
              ))}
            </div>

            {/* Keyed on the tier so React remounts it and the entry animation
                runs again. No timers, so an impatient reader cannot land
                between two states. */}
            <div className="pc-copy" key={tier}>
              <p className="pc-conc">{TIERS[tier].concentration}</p>
              <h3 className="pc-name">{TIERS[tier].name}</h3>
              <p className="pc-txt">{TIERS[tier].copy}</p>
              <div className="pc-foot">
                <div className="pc-field">
                  <span className="pc-legend" id="pc-price-label">Price</span>
                  <span className="pc-price" aria-labelledby="pc-price-label">
                    {money(TIERS[tier].price)}
                  </span>
                </div>

                <div className="pc-field">
                  <label className="pc-legend" htmlFor="pc-qty">Quantity</label>
                  <div className="pc-qty">
                    <button
                      type="button"
                      className="pc-step"
                      onClick={() => stepQty(-1)}
                      disabled={qtyNumber <= 1}
                      aria-label="Decrease quantity"
                    >
                      &#8722;
                    </button>
                    <input
                      id="pc-qty"
                      className="pc-qty-input"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max={MAX_QTY}
                      step="1"
                      value={qty}
                      onChange={(event) => setQty(event.target.value)}
                      onBlur={commitQty}
                    />
                    <button
                      type="button"
                      className="pc-step"
                      onClick={() => stepQty(1)}
                      disabled={qtyNumber >= MAX_QTY}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button type="button" className="pc-btn" onClick={addToCart}>
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta" id="discover">
        <div className="cta-inner">
          <p className="cta-label">Limited Edition</p>
          <h2 className="cta-title">
            DEFINE<br />YOUR LEGACY
          </h2>
          <p className="cta-text">
            Join the exclusive circle of discerning gentlemen who have made
            Velor Noir their signature scent. Free worldwide shipping on all orders.
          </p>
          <button className="cta-btn">
            Order Now
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-logo">VELOR.NOIR</div>
          <div className="footer-links">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>{link.label}</a>
            ))}
          </div>
          <p className="footer-copy">© 2026 Velor Noir. All rights reserved.</p>
        </div>
      </footer>
    </>
  )
}

export default App