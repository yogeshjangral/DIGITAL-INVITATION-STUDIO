# Provenance & Design Record · 24 December 2026

Yogesh requested a new standalone **Vibrant Vows** draft inside `PRODUCT-DRAFTS/` using Tailwind CSS, original 3D design/animations, and a separate local preview runner, mentioning `https://webgency.tilda.ws/template5` as a high-level reference only (without copying).

Note: The live reference URL could not be inspected in this session (web search returned no template preview and Chrome remote debugging was unavailable). No reference screenshots, source code, copy, names, layouts, or media were downloaded or copied. **Vibrant Vows** was designed entirely from scratch with original copy, fictional names (**Ananya & Kabir**), a fictional venue (**Surya Bagh Courtyard, Jaipur**), original SVG geometry, original 3D motion code, and newly generated illustrations.

## Source & Creator

| File | Origin |
| --- | --- |
| `public/art/hero-arch.jpg` | Original AI-generated illustration (image-generator subagent / Nano Banana) from a new text brief for a symmetrical sunlit courtyard archway with marigolds, bougainvillea, jasmine, and brass lanterns framing an open warm-cream center. |
| `public/art/envelope-vibrant.jpg` | Original AI-generated studio illustration (image-generator subagent / Nano Banana) from a new text brief for a horizontal rani-magenta handmade cotton-paper envelope with gold lotus foil border and antique-gold mandala wax seal, cropped locally to remove white outer padding (`1344x756` → `912x558`). |
| `public/index.html`, `src/input.css`, `public/styles.css`, `public/app.js` | Written in this session using Tailwind CSS v4 compiled locally via repository `tailwindcss` + `@tailwindcss/postcss` + `postcss`. Inline SVG mandala/spark emblems and 3D canvas/CSS animations are original code. |
| `build-css.mjs`, `serve.mjs`, `public/wedding.ics` | Written in this session. Local Web Audio melody is synthesized at runtime without external audio samples. Device font fallbacks only; zero font files bundled. |

Note on third illustration: Attempted to generate a separate couple terrace illustration (`celebration-terrace.png`), which returned HTTP 503 capacity unavailable on both attempts. The inner card uses a framed vignette of `public/art/hero-arch.jpg` paired with the original inline SVG mandala medallion and monogram instead.

## 24 December Drone Background Transition Update

Added continuous cinematic **drone zoom-through** background camera motion (`.vv-backdrop-cam` with aerial idle drift, smooth forward push-in zoom through the courtyard archway on open via registered `@property --drone-scale`, ongoing aerial drift and scroll-linked depth when open, sheer ivory-and-gold parting courtyard doors `#vv-doors`, fly-past cover exit, deep zoom-forward inner card arrival, and reverse pull-back return-to-cover). No new external assets or packages were added.

## Usage Boundary

All entries are **unverified** and restricted to private standalone development review inside `PRODUCT-DRAFTS/vibrant-vows/`. No commercial approval, publication, or integration into the main studio website/catalogue is granted. Before any integration or paid release, founders must verify AI generation terms, originality/similarity, typography, venue naming, map-link terms, adaptation, embedding, and commercial reuse rights. Open Design review and Codebase Memory MCP were not run in this session.
