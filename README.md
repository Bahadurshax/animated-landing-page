# Velor Noir - Animated Landing Page

A luxury fragrance brand landing page featuring a scroll-driven frame animation hero section, built with React 19 and Vite 8.

![Demo](./demo.gif)

## Features

- **Scroll-Driven Hero Animation** - 80-frame image sequence that animates based on scroll position
- **Animated Statistics Counter** - Numbers count up when scrolled into view
- **Intersection Observer Animations** - Elements fade in as they enter the viewport
- **Responsive Navigation** - Dynamic navbar styling based on current section
- **Modern Design** - Dark luxury aesthetic with smooth micro-interactions

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
├── public/
│   ├── favicon.svg
│   ├── icons.svg          # SVG sprite for icons
│   └── hero_animation_images/  # 80 frame images (JPG)
├── src/
│   ├── App.jsx            # Main component with all sections
│   ├── App.css            # Component styles
│   ├── index.css          # Global styles
│   └── main.jsx           # Entry point
├── CLAUDE.md              # Development guidelines
└── package.json
```

## Sections

1. **Hero** - Scroll-animated image sequence with brand messaging
2. **Story** - Brand heritage with animated statistics
3. **Notes** - Fragrance notes (top, heart, base)
4. **Products** - Product grid with three offerings
5. **CTA** - Call-to-action section
6. **Footer** - Navigation links and copyright

## Technical Details

- **Frame Animation**: Preloads all 80 frames, then swaps images based on scroll progress through the hero section
- **Stats Animation**: Uses `requestAnimationFrame` with easing for smooth counting
- **Section Tracking**: Scroll listener determines active section for navbar styling
- **Lazy Animations**: Intersection Observer triggers animations only when elements enter viewport

## Requirements

- Node.js 18+
- Modern browser with ES module support
- `public/hero_animation_images/` directory must contain 80 JPG frames named:
  - `Transition_smoothly_start_202603241802_000.jpg` through `_079.jpg`

## License

Private project. All rights reserved.