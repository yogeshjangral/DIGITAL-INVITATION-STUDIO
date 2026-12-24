# Crimson Heirloom

A standalone, Tailwind CSS v4 + 3D-animated ruby-and-gold editorial wedding invitation draft (**Kavya & Aarav · 26 November 2027 · Jaipur**), created as an original design inspired by the general color palette, multilingual switcher (`EN | हिं | HG`), scalloped ivory bands, scroll-driven envelope, and hanging calendar structure of `https://incredible-sfogliatella-dcf9c2.netlify.app/`. No code, copy, names, or media were copied.

## Run locally

- **Dedicated draft server (default port 4355):**
  `node PRODUCT-DRAFTS/crimson-heirloom/serve.mjs`
  (Pass an optional port, e.g. `node PRODUCT-DRAFTS/crimson-heirloom/serve.mjs 4360`.)
- **Shared draft preview runner:**
  `node PRODUCT-DRAFTS/preview.mjs crimson-heirloom`
- **Offline:** open `public/index.html` directly (keep `public/` together).

## Rebuild Tailwind CSS

```bash
node PRODUCT-DRAFTS/crimson-heirloom/build-css.mjs
```

## Features

- **Deep Wine / Ruby Velvet / Warm Gold / Ivory Lace Palette**: `#1a0207`, `#4a0915`, `#8f1426`, `#d9b47c`, `#f7eee6`.
- **Floating Top-Right Language Switcher (`EN | हिं | HG`)**: Switches all copy, headings, schedule, calendar labels, venue notes, and closing blessings smoothly between English, Hindi (Devanagari), and Hinglish.
- **3D Velvet Curtain Hero**: Parting pleated ruby-velvet curtains over an aerial-drifting original silk-curtain artwork with shimmering gold typography and small 3D rose petals/gold motes.
- **Scroll-Driven 3D Envelope & Rising Ivory Letter**: Sticky scroll stage unfolding the envelope flap (`rotateX`) and lifting the ivory blessing card smoothly upward in 3D space (with desktop tilt).
- **Hanging 3D Swinging Calendar Sheet**: Brass rod & pendulum-swinging **November 2027** calendar highlighting **Friday, 26 November** with a pulsing ruby-gold seal ring, live 3D countdown flip-tick plaques, and `wedding.ics` download.
- **Ivory Scalloped Lace Bands**: Repeating CSS scalloped lace edges framing the interactive **3D Schedule Timeline** and **Wishes & Family Blessings** band.
- **Deep Wine Arched Venue Card**: Pointed arch frame with double gold hairline border, subtle 3D pointer tilt, **Open in Maps**, and **Copy Address** with confirmation status.
- **Opt-in Local Music & Reduced Motion**: Synthesized Web Audio melody and full `prefers-reduced-motion: reduce` safety.
