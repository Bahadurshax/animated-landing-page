import { useState, useEffect, useRef, useMemo } from 'react'
import './App.css'

// Pre-generate frame paths
const TOTAL_FRAMES = 80
const getFramePath = (index) =>
  `/hero_animation_images/Transition_smoothly_start_202603241802_${String(index).padStart(3, '0')}.jpg`

// Stats data
const STATS = [
  { target: 47, suffix: '', label: 'Countries' },
  { target: 120, suffix: '+', label: 'Ingredients' },
  { target: 12, suffix: 'h', label: 'Longevity' },
]

function App() {
  const [currentFrame, setCurrentFrame] = useState(0)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [loadedFrames, setLoadedFrames] = useState(new Set())
  const [activeSection, setActiveSection] = useState('hero')
  const [statsVisible, setStatsVisible] = useState(false)
  const [statsValues, setStatsValues] = useState(STATS.map(s => ({ value: 0, suffix: s.suffix })))
  const heroRef = useRef(null)
  const statsRef = useRef(null)

  // Preload all frames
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

  // Handle scroll for frame animation
  useEffect(() => {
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
        setScrollProgress(progress)

        // Map progress to frame index
        const frameIndex = Math.min(
          TOTAL_FRAMES - 1,
          Math.floor(progress * TOTAL_FRAMES)
        )
        setCurrentFrame(frameIndex)
      } else if (scrolledPastTop < 0) {
        setCurrentFrame(0)
        setScrollProgress(0)
      } else {
        setCurrentFrame(TOTAL_FRAMES - 1)
        setScrollProgress(1)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Initial call
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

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
    handleScroll() // Initial call
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  
  const currentFramePath = useMemo(() => getFramePath(currentFrame), [currentFrame])

  return (
    <>
      {/* Navigation */}
      <nav className={`nav nav--${activeSection}`}>
        <div className="logo">
          VELOR<span className="logo-accent">.</span>NOIR
        </div>
        <ul className="nav-links">
          <li><a href="#story">Heritage</a></li>
          <li><a href="#notes">Notes</a></li>
          <li><a href="#products">Products</a></li>
          <li><a href="#discover">Discover</a></li>
        </ul>
        <button className="nav-btn">Shop</button>
      </nav>

      {/* Hero Section with Scroll Animation */}
      <section className="hero" ref={heroRef}>
        <div className="hero-sticky">
          <div className="hero-image-container">
            <img
              key={currentFrame}
              src={currentFramePath}
              alt=""
              className="hero-image"
            />
            <div className="hero-gradient"></div>
          </div>

          <div className="hero-content">
            <span className={`hero-tag ${scrollProgress > 0.05 ? 'visible' : ''}`}>New Collection 2026</span>
            <h1 className="hero-title">
              <span className="hero-title-line">
                <span className={`hero-title-text ${scrollProgress > 0.15 ? 'visible' : ''}`}>VELOCITY</span>
              </span>
              <span className="hero-title-line">
                <span className={`hero-title-text ${scrollProgress > 0.30 ? 'visible' : ''}`}>IN MOTION</span>
              </span>
            </h1>
            <p className={`hero-subtitle ${scrollProgress > 0.50 ? 'visible' : ''}`}>
              A bold statement of modern masculinity. Designed for those who move with purpose.
            </p>
            <a
              href="#products"
              className={`hero-cta ${scrollProgress > 0.70 ? 'visible' : ''}`}
            >
              Explore Collection
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </a>
          </div>

          <div className="scroll-progress">
            <span className="scroll-label">Scroll</span>
            <div className="scroll-progress-bar">
              <div
                className="scroll-progress-fill"
                style={{ width: `${scrollProgress * 100}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="story" id="story">
        <div className="story-inner">
          <div className="story-content">
            <p className="story-label">Our Heritage</p>
            <h2 className="story-title">
              CRAFTED FOR<br />
              <span className="story-title-accent">THE BOLD</span>
            </h2>
            <p className="story-text">
              Every bottle of Velor Noir represents a decade of relentless pursuit
              of excellence. Our master perfumers blend rare ingredients sourced
              from the world's most exclusive regions.
            </p>
            <p className="story-text">
              The result is a fragrance that evolves with you throughout the day,
              revealing new dimensions with every hour.
            </p>
            <div className="story-stats" ref={statsRef}>
              {statsValues.map((stat, index) => (
                <div className="stat" key={STATS[index].label}>
                  <div className="stat-number">
                    {stat.value}{stat.suffix}
                  </div>
                  <div className="stat-label">{STATS[index].label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="story-visual">
            <div className="story-frame">
              <div className="story-frame-inner">
                <div className="frame-year">1987</div>
                <div className="frame-text">Where Legacy Begins</div>
              </div>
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
        <div className="notes-grid">
          <div className="note-card animate-on-scroll">
            <p className="note-type">Top</p>
            <h3 className="note-name">FIRST IMPRESSION</h3>
            <p className="note-ingredients">Bergamot · Cardamom · Pink Pepper</p>
            <p className="note-desc">
              An explosive opening that captures attention instantly. Fresh bergamot
              meets the warmth of cardamom and the subtle spice of pink pepper.
            </p>
          </div>
          <div className="note-card animate-on-scroll">
            <p className="note-type">Heart</p>
            <h3 className="note-name">THE CORE</h3>
            <p className="note-ingredients">Oud · Leather · Black Pepper</p>
            <p className="note-desc">
              The mysterious heart that defines your presence. Precious oud wood
              intertwines with rich leather and sharp black pepper.
            </p>
          </div>
          <div className="note-card animate-on-scroll">
            <p className="note-type">Base</p>
            <h3 className="note-name">THE TRAIL</h3>
            <p className="note-ingredients">Amber · Musk · Vetiver</p>
            <p className="note-desc">
              The foundation that lingers for hours. Warm amber and sensual musk
              create an unforgettable signature that stays with you.
            </p>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="products" id="products">
        <div className="products-header">
          <p className="products-label">The Collection</p>
          <h2 className="products-title">DISCOVER</h2>
        </div>
        <div className="products-grid">
          <div className="product-card animate-on-scroll">
            <div className="product-image">
              <div className="product-bottle"></div>
            </div>
            <h3 className="product-name">ORIGINAL</h3>
            <p className="product-intensity">Eau de Parfum</p>
            <p className="product-price">$165</p>
            <button className="product-btn">Add to Cart</button>
          </div>
          <div className="product-card animate-on-scroll">
            <div className="product-image">
              <div className="product-bottle"></div>
            </div>
            <h3 className="product-name">INTENSE</h3>
            <p className="product-intensity">Parfum</p>
            <p className="product-price">$225</p>
            <button className="product-btn">Add to Cart</button>
          </div>
          <div className="product-card animate-on-scroll">
            <div className="product-image">
              <div className="product-bottle"></div>
            </div>
            <h3 className="product-name">ABSOLU</h3>
            <p className="product-intensity">Extrait</p>
            <p className="product-price">$295</p>
            <button className="product-btn">Add to Cart</button>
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
            <a href="#story">Heritage</a>
            <a href="#notes">Notes</a>
            <a href="#products">Products</a>
            <a href="#discover">Discover</a>
          </div>
          <p className="footer-copy">© 2026 Velor Noir. All rights reserved.</p>
        </div>
      </footer>
    </>
  )
}

export default App