# Commercial asset audit · 19 December 2026

**Release blocked.** All 41 registered file hashes match and all listed source paths exist. The local review process could verify no permissions because the private evidence directory is unconfigured. None of these findings establishes ownership, originality, trademark availability or commercial approval.

The [file schedule](2026-12-19-asset-audit.csv) records paths, actual SHA-256 values, source groups, review references and audio links at the time of this audit. Use the [live register](../asset-register.json) for source descriptions, claimed creators and obligations. The schedule is a snapshot. Review references are starting points and do not replace the full release checklist.

## Replacement and evidence priorities

| Priority | Files | Uses and required follow-up |
| --- | ---: | --- |
| Shared mark and inline art | 1 SVG | studio.svg appears in branding and the favicon. Review the mark, palace illustration, sun gate, controls and petal ornament with their individual contributors. Obtain the operator's rights records, tool terms, similarity review and name clearance. Replace any element whose origin cannot be supported. |
| Fonts | 4 WOFF2 | The four installed Fontsource packages supply OFL 1.1 notices. Obtain explicit owner approval covering all four and document redistribution and exported lettering. Otherwise replace the affected fonts before publication. Review both live CSS and canvas rendering. |
| Drawings | 16 WebPs | The register attributes these to project drawing code in tools/draw-art.cjs. Cover category art, invitation papers, featured designs, hero and guest background. Retain creator, permitted inputs and assignment records. Prior reproduction of bytes does not resolve those questions. |
| Illustrated papers | 3 WebPs | Trace coast, jali and swans to landscapes.ts and render-landscapes.cjs. Review commercial customization, hosted display and distribution with the corresponding sample films. |
| Music | 2 M4As | Obtain evidence for each composition and master, synchronization, public playback, distribution in finished exports and reuse across paid invitations. Replacing a score requires rechecking every film using it. |
| Sample film families | 15 files | Each family has a full MP4, silent intro and WebP poster. Review all three together with their artwork, motion, names, fonts and any music. Nine files use illustrated scenes, three use the dance scene and three use the cake scene. |

## Font and audio findings

The local LICENSE files identify the Great Vibes Pro, Inter, Playfair Display and Cormorant project authors. Preserve the exact notices and review reserved names, including Playfair Display. The review build packaged the notices. The owner has not approved these font licenses in the available evidence.

- Inter, Playfair Display and Cormorant Garamond are referenced in the [style tokens](../src/styles/tokens.css) and [PNG renderer](../src/app/shared/experience/files.ts). [Film rendering](../src/app/shared/experience/film.ts) loads those three and Great Vibes. Removing a stylesheet reference alone leaves canvas references. Check wrapping, Hindi text, missing characters and exports after any replacement.
- The AAC packet test follows [soundtrack.ts](../src/app/shared/experience/soundtrack.ts) and skips the source's negative-time priming packet. All 844 exported packets matched the corresponding source in order for each film. Petals on Pichola, Lemon Tide, Eight Stars at Dusk and Midnight Vows use waltz.m4a. Candlelight uses candlelight.m4a. The five intros have no audio track. These comparisons verify which recordings were included.

## Coverage outside the file count

The 11 hosted designs draw covers in code. Review [venue.ts](../src/app/shared/experience/websites/venue.ts), [collection-art.ts](../src/app/shared/experience/websites/collection-art.ts), the [cover](../src/app/shared/experience/websites/cover.ts), guest layouts and [Premium teaser](../src/app/shared/experience/websites/teaser.ts) together. Retain evidence for each design and related copy. Include all rendered variants in human image and motion review. Private customer uploads and Exclusive work remain invitation-specific. Do not submit them to public search services or add them to the reusable library.

The current local checklist has 63 pending reviews across eight asset groups, 24 brand and title entries, 26 image checks including inline artwork, and five project-wide checks. No external visual searches, trademark determinations or legal reviews were performed in this pass. No media or design was changed.

## Rechecking

Run `npm.cmd run test:rights` for source coverage and packet checks, `npm.cmd run build:review` for distribution integrity and `npm.cmd run rights:status` for the current evidence state. The staged check now includes the registered sources, website renderers, teaser and template engine. At audit time the updated register was unstaged, so `check:commercial` stopped at its index check. The separate status report found all 41 assets and 63 reviews unverified. Nothing was staged.

For a future authorized review, use a fresh blank template and follow the [private review process](README.md). The assets/font permissions include ownerApproval, fontRedistribution and exportedLettering. Record actual supporting documents covering every member before any authorized human marks the group approved. If the owner declines these licenses, replace the fonts and rebuild affected outputs before repeating the checks.
