# Private design record · 23 December 2026

Yogesh requested a separate garden wedding website prototype. Codex created this design in the studio checkout. The owner's reference was [The Sacred Garden](https://webgencyinvitations.com/thesacredgarden). The general botanical setting, sealed invitation and guest tasks informed this work. No reference screenshot, site code, copy, names, recordings or media are bundled. The source directions were text only, followed by two variations of the new lake illustration.

## Source and creator

| Files | Creation and inputs |
| --- | --- |
| `public/art/lake.png` | Codex directed OpenAI image generation from a new text brief for a rose-framed lakeside garden in Udaipur. |
| `public/art/lake-portrait.png` | OpenAI image generation directed by Codex. Portrait reinterpretation using the new lake artwork as its sole image input. |
| `public/art/envelope.png` | OpenAI image generation directed by Codex from a separate text brief for a horizontal embossed lotus seal envelope. |
| `public/art/terrace.png` | OpenAI image generation directed by Codex using the new lake artwork as its sole image input. Fictional couple, no customer uploads. |
| `public/art/names.svg`, `public/index.html` | Codex drew the name paths, lotus, stars, music, map and calendar icons in SVG and wrote the wedding copy and layout for this session. |
| `public/invitation.css`, `public/invitation.js` | Codex wrote the paper motion, styling, interactions and original note sequence. Web Audio generates the notes locally without imported samples. Device font fallbacks only. No font files distributed. |
| `public/wedding.ics`, `serve.mjs` | Codex created the fictional calendar event and standalone local server. The only outbound link in the page is a user-initiated map search. No map tiles, embed, provider logos or third-party runtimes are distributed. |

Each PNG carries its generation prompt as metadata. `SHA256SUMS` covers the final files including metadata. The following SHA-256 digests identify the initial generation outputs before prompt metadata was added.

| Illustration | Original SHA-256 |
| --- | --- |
| Garden | `20EB710EE2FAC4459AD3A03656486B07FF239FAA55F849AA0F937BF63C02E024` |
| Portrait garden | `6E8D8D12E0317969A3EEEB89DA501DE18CCC2122B108CE823413080F12360453` |
| Envelope | `A3A57F8963463985E17E58BC807F2DDB6FD063EBB9EA7686C6899FAEB19A79AB` |
| Terrace | `D5DE8372358FFB43D14E51C0B07855AF8584BDBC11007FE6B3AF179EA2D3B73E` |

## 24 December 3D floral animation update

Removed the inline SVG snowflake control, canvas snowfall, and the RSVP form section from `public/index.html`, `public/invitation.css`, and `public/invitation.js`. Added original procedural 3D red rose petals, five-petal crimson blossoms, botanical green rose leaves (with lateral veins), and warm gold motes drifting continuously across both the starting cover and the opened letter, plus pointer-driven 3D envelope tilt, terrace depth, lake parallax, whole-card 3D floating paper stack with directional shadows, golden sheen, and scroll-velocity micro-tilt, 3D seal-opening and letter-opening bursts, staggered inner header reveals, countdown 3D plaques with tick-flips, a 3D vertical gold schedule timeline with gliding glint, interactive 3D-tilting schedule rows with faceted spinning diamond jewels and tap petal bursts, FAQ accordion transitions, footer reveal, and lotus divider breathing animations. No new external assets, images, fonts, or third-party packages were added. The same private review limits apply to the updated code and reused artwork. Final file hashes include these changes.

## Usage boundary

All entries are unverified and limited to local review. The session record and hashes establish provenance only. No ownership or commercial sign-off is claimed. Before publishing or customer delivery, the founders need to verify applicable generation terms, authorship and contributor permissions, originality and similarity, name and venue usage, typography, map linking conditions, commercial adaptation, embedding, and repeated distribution across paid sites. Record any attribution or notice obligations. Replace anything without sufficient rights evidence. No third-party asset licence was approved in this session.

Keep private evidence outside Git. Follow the [studio rights process](../../rights/README.md). The [standalone register](asset-register.json) records the five artwork files for local development. It grants no commercial permission and includes no files in the studio build. Open Design review remains pending.
