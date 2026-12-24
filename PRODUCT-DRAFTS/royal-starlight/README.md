# Royal Starlight

A standalone, Tailwind CSS v4 + 3D-animated nocturnal wedding invitation draft (**Meera & Rohan · 18 April 2027 · Jodhpur**). For local review only — stays out of the main studio website, catalogue, and offline package until explicitly authorized.

## Run locally

- **Dedicated draft server (default port 4345):**
  `node PRODUCT-DRAFTS/royal-starlight/serve.mjs`
  (Pass an optional port number, e.g. `node PRODUCT-DRAFTS/royal-starlight/serve.mjs 4350`.)
- **Shared draft preview runner:**
  `node PRODUCT-DRAFTS/preview.mjs royal-starlight`
- **Offline:** open `public/index.html` directly (keep `public/` together).

## Rebuild Tailwind CSS

Compiled locally from `src/input.css` → `public/styles.css` using the repo's installed `tailwindcss` v4 + `@tailwindcss/postcss` + `postcss` (zero external CDN):

```bash
node PRODUCT-DRAFTS/royal-starlight/build-css.mjs
```

## Features

- **3D Starlight Cover & Celestial Astrolabe**: Three counter-rotating tilted champagne-gold 3D rings orbiting behind **Meera & Rohan** over a lantern-lit courtyard backdrop with continuous aerial drone drift, paired with a floating 3D emerald-velvet wax-seal envelope.
- **Drone Zoom-Through & Velvet Doors**: Clicking **Enter the Evening** smoothly zooms the camera forward through the archway, parts deep-emerald velvet & gold doors, flies past the cover in 3D, and glides the dark-velvet & gold invitation card forward out of the starlight (reversing cleanly on **Return to cover**).
- **Small 3D Night-Sky Particles**: Dual-layer canvas with twinkling champagne fireflies, slow-rising lantern bokeh orbs, and delicate **small** 3D jasmine petals, dusty-rose petals, and gold foil flecks.
- **Whole-Card 3D View, Flip Story Deck & 3D Timeline**: Stacked midnight-velvet & gold edge depth, subtle desktop pointer tilt, scroll-linked drone background depth, 3D flipping story chapter cards (**First Coffee**, **Monsoon Drive**, **Under the Stars**), countdown flip-tick plaques, and an interactive glowing gold schedule timeline.
- **Opt-in Local Music & Reduced Motion**: Synthesized local Web Audio nocturnal harp melody, `wedding.ics` calendar download, and full `prefers-reduced-motion: reduce` safety.
