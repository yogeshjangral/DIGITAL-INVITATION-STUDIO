---
name: Lotus at Dusk
description: A private garden wedding invitation set on a lake at sunset.
colors:
  wine: "#69192b"
  gold: "#986322"
  rule: "#ca9e5e"
  paper: "#fff6e3"
  ink: "#452821"
  peach: "#ffdcbc"
  focus: "#07554e"
typography:
  body:
    fontFamily: '"Palatino Linotype", "Book Antiqua", Georgia, serif'
    fontSize: "clamp(1.05rem, 2.2vw, 1.22rem)"
    fontWeight: 400
    lineHeight: 1.5
  date:
    fontFamily: "Georgia, serif"
    fontSize: "clamp(.88rem, 2.2svh, 1.42rem)"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: ".22em"
  count:
    fontFamily: "Georgia, serif"
    fontSize: "clamp(1.65rem, 6.5vw, 2.65rem)"
    lineHeight: 1.25
    fontWeight: 400
  action:
    fontFamily: '"Palatino Linotype", "Book Antiqua", Georgia, serif'
    fontSize: "clamp(1.02rem, 2.18svh, 1.32rem)"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: ".035em"
rounded:
  seal: "50px"
  music: "50%"
  field: "4px"
components:
  seal-action:
    backgroundColor: "{colors.wine}"
    textColor: "#ffefcc"
    rounded: "{rounded.seal}"
    typography: "{typography.action}"
    padding: ".78em 1.55em"
  seal-action-hover:
    backgroundColor: "#851f32"
  music:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.wine}"
    rounded: "{rounded.music}"
    size: "46px"
  music-pressed:
    backgroundColor: "{colors.wine}"
    textColor: "{colors.paper}"
  letter:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    width: "min(calc(100% - 2rem), 42rem)"
    padding: "clamp(2rem, 5vw, 4rem) clamp(1.8rem, 6vw, 4.6rem)"
    typography: "{typography.body}"
  divider:
    textColor: "{colors.gold}"
  link:
    textColor: "{colors.wine}"
  link-hover:
    textColor: "#993314"
  question:
    textColor: "{colors.wine}"
    padding: ".72em .15em"
  field:
    backgroundColor: "#fffdf7"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: ".6em .75em"
---

# Design System: Lotus at Dusk

## Overview

**Creative North Star: "A letter on the lake"**

Roses, palace walls and lotus leaves frame the open sky. The couple’s names and date sit in the clearing above the sealed envelope.

The lake stays in place as the letter opens. A softly edged terrace illustration brings the same sunset onto the paper. Gold lotus ornaments separate the sections of one continuous letter.

**Key Characteristics:**

- Calligraphic names on both the cover and the letter
- A garnet seal and fine gold lines
- A fixed garden behind a single sheet of ivory paper

## Colors

Garnet and brown carry the words against warm, pale surfaces.

### Primary

- **Garnet wine** (#69192b) links the date, headings, actions and selected controls.

### Secondary

- **Antique gold** (#986322) marks the lotus and schedule diamonds. **Light gold** (#ca9e5e) traces borders and underlines.
- **Jade** (#07554e) outlines keyboard focus on paper.

### Neutral

- **Ivory** (#fff6e3) holds the letter, **brown ink** (#452821) carries its text and **peach** (#ffdcbc) sits behind the scene.

## Typography

The couple’s names are SVG lettering with a text alternative. The letter uses the local Palatino Linotype, Book Antiqua, Georgia and serif fallback stack. Georgia leads the date and tabular countdown. Each role scales independently.

### Hierarchy

- **Date** uses spaced capitals. Tracking tightens to .16em in portrait and .12em in short landscape windows.
- **Body** keeps paragraphs within 25em. Italics distinguish the welcome and sign-off.
- **Actions** use the letter’s serif stack. Underlined links sit at .96em.

## Layout

Centre the cover in at least 100svh. The envelope spans min(36vw, 51svh, 33rem). At a 1:1 aspect ratio or narrower, switch to the portrait painting and min(76vw, 49svh, 29rem). At 5:8 or narrower, use 77vw.

The letter leaves 1rem on either side until it reaches 42rem. At 52rem and below, leave 4.9rem above the letter for the music button. At 23rem and below, halve the side margins and use 1.3rem horizontal padding. Left-align the schedule, questions and reply form inside the centred sheet.

## Elevation & Depth

The entire letter floats as layered ivory cotton stationery with stacked paper edges and a dynamic directional shadow. Two dynamic drop shadows follow the tilted envelope edges. Deep red rose petals, five-petal crimson blossoms, and botanical green rose leaves tumble continuously in 3D across both the cover and the opened letter, bursting outward when the wax seal opens, when the letter reveals, and when a schedule row is tapped. The opened card responds gently to pointer tilt, golden surface sheen, subtle floating breath, and scroll-velocity micro-tilt. Inside the letter, the terrace painting settles in 3D, header copy staggers in, countdown plaques lift with flipping digits on each tick, the schedule displays a vertical gold timeline with a gliding glint and 3D-tilting ivory rows whose faceted diamond jewels spin on hover, FAQ answers glide open, lotus dividers breathe gently, and the closing signature reveals on scroll. The RSVP form section has been removed. Reduced motion removes 3D tilt, floating, sheen, flipping, timeline glint, and falling petals and reveals the letter immediately.

## Shapes

Square paper corners meet a double inset border. Each section opens with a 3rem lotus between two 1px rules. Schedule times occupy a 4em column beside small gold diamonds.

## Components

- **Seal action** pairs the envelope and its label in one button. Opening and confirming share a gold inset line, brighter hover and .97 pressed scale.
- **3D red flower petals & leaves** replace snowfall with no top-left toggle icon. Velvet scarlet, garnet, and ruby rose petals, five-petal red blossoms, botanical rose leaves with veins, and subtle gold dusk motes drift continuously in 3D perspective on both the cover and the opened letter, softly easing opacity over the inner reading column so text stays crisp.
- **Music** stays fixed at the top right on wide screens. At 52rem and below, it scrolls with the page to keep the text and form clear. Playing reverses the colours and removes the mute stroke. An unavailable control dims to .7 opacity.
- **Links** retain a gold underline and a 44px minimum target height. Hover turns the text russet.
- **FAQ icons** use two 1.5px CSS strokes to form a plus sign. Opening a question hides the vertical stroke.
- **Reply fields** use a fine brown border and native validation. Show the guest count only for attendance. The preview replaces the form with an editable local confirmation.

## Do's and Don'ts

### Do

- Keep the sky clear behind the names and date.
- Use a 3px white focus outline over the scene and a 3px jade outline on paper.

### Avoid

- Adding a separate shadow under each section.
- Making guests wait through the opening sequence when they prefer reduced motion.
