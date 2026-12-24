# Vibrant Vows

A standalone, Tailwind CSS v4 + 3D-animated wedding invitation draft for a fictional spring celebration in Jaipur (**Ananya & Kabir · 20 March 2027**). For local review only — stays out of the main studio website, catalogue, and offline package until explicitly authorized.

## Run locally

- **Dedicated draft server (default port 4335):**
  `node PRODUCT-DRAFTS/vibrant-vows/serve.mjs`
  (Pass an optional port number, e.g. `node PRODUCT-DRAFTS/vibrant-vows/serve.mjs 4340`.)
- **Shared draft preview runner:**
  `node PRODUCT-DRAFTS/preview.mjs vibrant-vows`
- **Offline:** open `public/index.html` directly (keep `public/` together).

## Rebuild Tailwind CSS

Generated locally from `src/input.css` into `public/styles.css` using the repository's installed `tailwindcss` v4 + `@tailwindcss/postcss` + `postcss` packages (zero CDN, zero runtime compilation):

```bash
node PRODUCT-DRAFTS/vibrant-vows/build-css.mjs
```

## Features

- **3D Courtyard Cover**: Sunlit marigold & bougainvillea archway backdrop with smooth pointer parallax, bold gradient names, floating 3D rani-magenta embossed wax-seal envelope with mouse tilt and gold foil sweep, and a seal-break burst opening transition.
- **3D Dual-Layer Petals & Gold Ribbons**: Marigold, rani pink, coral petals, emerald leaves, and rotating metallic gold foil confetti ribbons tumbling in true 3D Euler perspective across both the cover and opened card, with bursts on open, card flip, timeline tap, and palette swatch tap.
- **Whole-Card 3D View**: Stacked cotton-paper edge bevels, ambient gentle float, restrained desktop pointer tilt, gliding diagonal gold sheen, and scroll-velocity micro-tilt.
- **Interactive 3D Festivities Flip Cards**: Three event cards (**Haldi & Marigolds**, **Mehendi & Sangeet**, **Vows & Starlight**) with hover tilt and 180° 3D click/tap flip for dress & vibe details.
- **3D Evening Flow Timeline**: Gradient-to-gold vertical spine with gliding orb, staggered 3D unfolding rows, hover tilt, spinning faceted jewel diamonds, and tap petal bursts.
- **3D Countdown Plaques & Dress Palette**: Color-accented countdown tiles with flip-tick seconds, plus interactive swatch jewels (**Marigold**, **Rani Pink**, **Coral**, **Peacock Teal**) that shower matching 3D petals.
- **Opt-in Local Music**: Synthesized pentatonic melody using Web Audio API (no external audio files).
- **Reduced Motion**: `prefers-reduced-motion: reduce` disables all 3D tilts, flips, floats, sheen, and canvas particles while displaying flip-card backs cleanly beneath their fronts.
