# Design review brief

The owner approved the [Royal Indian brand proof](review/royal-system.html) on December 18, 2026. Use this as the storefront reference for milestone 04. Individual invitation artwork and commercial clearance still require review.

Review the [milestone 02 brand system](MILESTONE-02.md) and its [interactive sample](review/royal-system.html) alongside the original Option A below.

**Current storefront choice is Option A, Royal Indian illustration.** On 2026-12-17 the saved Design-review.md in Digital Invitation Studio - Design Review was read locally. The direct local connector reached that project and offered Local Codex. The proposed first brief uses a service storefront, a rich single page and a warm tone. The owner confirmed the comparison. The first generation stopped at a usage limit. The owner selected A on December 18 and may revise it later. Rights clearance remains open. See [progress](DEVELOPMENT-PROGRESS.md) for the latest attempt.

## First comparison from the saved brief

Compare royal Indian illustration, modern editorial minimalism, cinematic 3D and interactive storytelling. Use identical invitation details and copy across the four variants for each of two occasions, one wedding and one non-wedding event. Compare on mobile and desktop. Keep the storefront separate from each guest website's identity.

| Check | What the reviewer should be able to do |
| --- | --- |
| Discovery | Find the right occasion, favorite a design, compare up to three options and open the live demo without voting |
| Purchase | Distinguish included features from extras, try limited personalization, see the total and proceed directly to checkout |
| Readability | Read long names, bilingual text, INR prices, navigation and form labels at phone widths |
| Interaction | Complete the same steps by keyboard and with reduced motion, including on a slower device |
| Eligibility | Recognize what requires Premium or Exclusive without implying that upgrades are included in Standard |

The saved brief proposes ivory and burgundy, ivory and emerald, midnight and gold, champagne and rose, and a mixed palette. Treat all font candidates as unapproved pending rights review. Keep actual prices and durations open.

Apply the later [workflow decisions](DECISION-LOG.md) during review. Show the difference between hosting and editing eligibility at renewal, distinguish a saved draft from the live version, and show what happens when an invitation is postponed or a customer requests account deletion. Record the reviewed version, findings, owner decision and unresolved issues in [progress](DEVELOPMENT-PROGRESS.md).

## First review session — storefront

Use the same two fictional examples for each direction. Keep content, tier and available actions constant so the owner can compare the designs fairly. These are internal test details only.

| Occasion | Example details | Shopper task |
| --- | --- | --- |
| Wedding | Asha and Dev, 12 December, Garden Hall | Open a demo, try the names and identify what Standard includes |
| Birthday | Mira's birthday, 8 June, Lake Pavilion | Find a birthday invitation, favorite it and compare it with another option |

Review the storefront first. For each example, compare mobile and desktop, then check the demo and return path. Record how easily a shopper can find the right occasion and distinguish an included feature from an extra. A storefront motion effect must not suggest that Standard includes Premium 3D.

| Direction from saved brief | Preview | Owner decision | Notes |
| --- | --- | --- | --- |
| Royal Indian illustration | [A](review/storefront-review.html#a) | Keep for now | Selected December 18, 2026 |
| Modern editorial minimalism | [B](review/storefront-review.html#b) | Open | |
| Cinematic 3D | [C](review/storefront-review.html#c) | Open | |
| Interactive storytelling | [D](review/storefront-review.html#d) | Open | |

Record keep, revise or defer for each reviewed screen. Link the reviewed version and record the owner's reasoning before advancing. Leave typography, pricing and individual product artwork open until separately reviewed.

## Private comparison

Open [storefront-review.html](review/storefront-review.html) locally. Switch A–D in the header or open the file with #a, #b, #c or #d. Use the two shopper tasks above. Checkout and guest responses are simulations. This is a concept review with shared shopping controls. Final catalog, bilingual QA, pricing, full lifecycle screens and production readiness remain open.

December 18, 2026 · Local Codex created the standalone HTML, text, inline SVG, styling and interactions from the studio brief in Digital Invitation Studio - Design Review. The source SHA-256 is `A459D2C5DDC8DF3F25E20641379B4C4CF8163F0A2407499BA9A544844F266BFF`. Codex corrected the reduced-motion rule in the private copy to retain SVG positioning. Before Git normalized mixed line endings, the review copy SHA-256 was `2DDF944468356240F7CBDBD47D89D1D4B12A08583238DF4FC64ED0EC4426CB0E`.

The verified LF checkout SHA-256 is `E2BE41C0AFF4291DE6DEFACF6E1874D7ABA351F157C8D5BF0AA6A445AD642111`. Only line endings changed.

Checked all four opening screens in headless Chrome at 1366 and 375 CSS pixels with reduced motion. Verified birthday selection, guest preview with a long name, comparison and entry to simulated checkout. No external resources loaded in the layout check. Real devices and full keyboard testing remain pending.

Private evaluation only. The HTML bundles its artwork and uses local fonts. The repository rights scan covers the existing register and does not clear this prototype. Verify authorship, names, similarity, typography, commercial adaptation, embedding and redistribution before reuse. No customer materials or production samples were added.

## Previously discussed direction

Royal Indian influences, modern minimalism and cinematic storytelling with a provisional ivory, burgundy and gold palette. Typography, branding, layouts and individual designs are open. Each event product determines its own style and features. Avoid forcing one wedding aesthetic across every occasion.

## Scope for review

- Storefront navigation with mega menu and dynamic footer, planned 15-section homepage, search, discovery, recently viewed, offers, authentic examples, verified reviews, statistics and support. Review the [15 provisional sections and five additions](PLANNING-INVENTORIES.md#storefront) before implementation.
- Product demo, feature comparison, personalization limits, direct checkout and states for unavailable options.
- Customer workspace, admin tools and mobile guest experience. Include empty, loading, validation, failure, expired and private states.
- Review motion controls, keyboard interaction, reduced motion, text readability, touch targets, small phones, lower-performance devices and English/Hindi content.

Consult Open Design through Local Codex for every design question, concept, prototype and review. If unavailable, flag the review as pending. Obtain owner approval for major visuals before implementation. Record decisions, provenance and outstanding permissions under [rights requirements](COPYRIGHT-AND-RIGHTS.md).
