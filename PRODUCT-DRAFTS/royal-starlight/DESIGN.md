# Design System: Royal Starlight

**Creative North Star:** *"Candlelight on midnight velvet"*

An original nocturnal luxury wedding invitation set inside a starlit sandstone courtyard in Jodhpur (**Meera & Rohan · 18 April 2027**). Built as a standalone Tailwind CSS v4 draft with local compiled utility styles and original 3D animations.

## Palette

| Role | Name | Hex |
| --- | --- | --- |
| Primary canvas | Midnight Indigo | `#0b1220` / `#101b30` |
| Velvet surface | Deep Emerald | `#0d2626` / `#133633` |
| Foil highlight | Champagne Gold | `#e8c87d` / `#f6e3b6` / `#b8913b` |
| Text | Warm Pearl | `#faf4e8` |
| Accents | Amber Glow / Dusty Rose | `#f0a94f` / `#c97b84` |

## 3D Motion & Architecture

- **3D Astrolabe Rings:** Three counter-rotating tilted orbital gold rings (`rotateX`/`rotateY`/`rotateZ`) framing the couple's shimmering champagne-gold title.
- **Drone Zoom-Through:** Registered `@property --drone-scale` smoothly zooms the starlit courtyard through the archway as deep-emerald velvet doors part open, followed by ongoing open-view aerial drift and scroll-linked depth.
- **Small 3D Sky & Petals:** Dual-layer `<canvas>` with delicate small jasmine petals, dusty-rose petals, gold flecks, twinkling fireflies, and rising warm lantern bokeh orbs across both cover and opened card.
- **Whole-Card 3D & Interactive Modules:** Stacked dark-velvet & gold edge shadows, pointer tilt, gliding sheen, 180° flipping story cards, jewel countdown plaques with digit flip-ticks, and an interactive vertical champagne-gold timeline.
