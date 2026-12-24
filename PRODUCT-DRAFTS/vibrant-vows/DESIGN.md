# Design System: Vibrant Vows

**Creative North Star:** *"Sunlit marigolds, jewel-toned vows"*

A joyful, bold, festive 3D wedding invitation set in a sunlit Jaipur courtyard (**Ananya & Kabir · 20 March 2027**). Built as a standalone Tailwind CSS v4 draft with local compiled utility styles and original 3D animations.

## Palette

| Role | Name | Hex |
| --- | --- | --- |
| Primary accent | Rani Magenta | `#c81e5c` (deep `#8f1142`) |
| Festive highlight | Marigold Gold | `#f59e0b` (light `#fcd34d`) |
| Warm accent | Sunset Coral | `#f05a36` |
| Jewel contrast | Peacock Teal | `#0f766e` |
| Surface | Jasmine Cream / Ivory | `#fffaf0` / `#fff5e1` |
| Ink | Deep Plum | `#2d142c` |
| Borders & foil | Gold Rule / Brass | `#d4a24c` / `#b47b1e` |

## Typography

- **Display:** `"Palatino Linotype", "Book Antiqua", Georgia, serif` (zero external font downloads)
- **Body:** `"Segoe UI", "Trebuchet MS", system-ui, sans-serif`

## 3D Depth & Motion

- **Cover stage (`1600px` perspective):** Floating rani-magenta embossed envelope with mouse-tracked 3D rotation, ambient bob, dynamic contact shadow, and gliding foil sheen over a parallax marigold archway.
- **Ambient 3D floral field:** True 3D projected marigold, rani pink, and coral petals, veined emerald leaves, and rotating metallic gold confetti ribbons on dual `<canvas>` layers, continuing seamlessly from cover into the opened card with a gentler veil behind the reading column.
- **Whole-card 3D stationery:** Stacked paper thickness shadows, ambient float, subtle desktop pointer tilt, diagonal gold sheen, and scroll-velocity micro-tilt.
- **Interactive 3D modules:** 180° flipping festivity cards (`rotateY`), tilting timeline rows along a drawing gradient spine with a gliding light orb, jewel-topped countdown plaques with 3D digit flip-ticks, and color-swatch burst chips.
- **Accessibility:** Complete `prefers-reduced-motion: reduce` fallback reveals all content flat and immediately, including flip-card backs beneath their fronts.
