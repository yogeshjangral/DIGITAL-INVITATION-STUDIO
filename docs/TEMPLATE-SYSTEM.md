# Marketplace and template system

## Current local formats

| Editor format | Designs | Local output |
| --- | ---: | --- |
| Standard website | 6 | Hosted guest page |
| Premium website | 5 | Hosted guest page and six-second silent teaser |
| Film | 5 | 18-second sample, personalized film and PNG |
| Card | 7 | PNG and optional invitation film |

All 23 designs have a guest view. The With Love greeting omits RSVP by default. With reduced motion enabled, opening the editor or changing the design or scene keeps details visible. Use Preview video for the film controls. The [December 19 audit](team/2026-12-19-Raghav-21-template-audit.md) records the local tests and limitations.

## Private editor

Save once and reopen from the dashboard. Valid edits save privately after 900 ms of inactivity. Wait for the saved time before leaving. Incomplete fields and failed requests leave the edits in this tab. Correct the field or retry. Closing the tab can lose unsaved edits. When another tab saves, reload after confirmation or keep a separate private copy for the same celebration. The original stays unchanged by that copy. Only an explicit publication with fresh consent replaces the guest view.

Select media inside the invitation. Confirm permission, choose a photo or eligible MP3, and wait for preparation and saving. Undo restores the last explicit removal during this edit, even after autosave. Changing permission, replacing media, removing another item or leaving the editor can clear undo. Check [retention limits](SECURITY-AND-PRIVACY.md).

## Milestone 18 collection

These proposed v1 websites extend Marigold Veranda (Standard wedding) and Moonlit Regatta (Premium birthday). Open the local server for the links below. Every design has its own fictional sample, occasion, cover and opening line. Standard uses a seal. The new Premium designs add a rotating ornament and a matching silent teaser. Reduced motion opens directly to the details. Original designs retain their renderers.

| Demo | Occasion | Package | Private editor |
| --- | --- | --- | --- |
| [Amber Stepwell](http://localhost:4200/preview/amber-stepwell) | Wedding | Premium | [Edit](http://localhost:4200/editor/amber-stepwell) |
| [Kite Picnic](http://localhost:4200/preview/kite-picnic) | Birthday | Standard | [Edit](http://localhost:4200/editor/kite-picnic) |
| [Citrus Arcade](http://localhost:4200/preview/citrus-arcade) | Engagement | Standard | [Edit](http://localhost:4200/editor/citrus-arcade) |
| [Jazz Atrium](http://localhost:4200/preview/jazz-atrium) | Reception | Premium | [Edit](http://localhost:4200/editor/jazz-atrium) |
| [Orbit of Roses](http://localhost:4200/preview/orbit-of-roses) | Anniversary | Premium | [Edit](http://localhost:4200/editor/orbit-of-roses) |
| [Cloud Cradle](http://localhost:4200/preview/cloud-cradle) | Baby Shower | Standard | [Edit](http://localhost:4200/editor/cloud-cradle) |
| [Evening Lamps](http://localhost:4200/preview/evening-lamps) | Religious | Standard | [Edit](http://localhost:4200/editor/evening-lamps) |
| [Summit Lines](http://localhost:4200/preview/summit-lines) | Corporate | Premium | [Edit](http://localhost:4200/editor/summit-lines) |
| [Harvest Table](http://localhost:4200/preview/harvest-table) | Other Celebrations | Standard | [Edit](http://localhost:4200/editor/harvest-table) |

The catalogue, comparison, checkout, dashboard, preview and guest page resolve the same illustration by design ID. The server validates the pinned occasion independently of package. Website designs remain separate from card and film downloads. See [rights and checks](team/2026-12-18-Raghav-18.md).

## Hosted website previews (milestone 07)

Milestone 07 adds two v1 designs to the original twelve. The registry assigns the package by template ID. The catalogue, editor and guest view share the venue drawing. Only Moonlit Regatta offers a six-second silent teaser from its editor. Both designs are website-only. The original twelve keep their existing formats. See [package limits](PACKAGES-AND-ADDONS.md#local-milestone-07-review).

## Local marketplace

Search all 23 entries by name, occasion, illustration description or selected attributes. Try “regtata” or “nikah”. The search accepts one edit in words of four or more characters. Combine format and occasion links with package, style, color and website feature filters. Filter choices appear in the URL. Search text stays in memory.

Quick view opens one design. Choose Compare on two or three designs to see details together. Follow Live demo for simulated interactions or Try your details for the editor. The twelve older samples have no package assignment. The dashboard and occasion menu link to Favorites. The six most recently opened designs, comparison and search reset on reload. See [favorites storage](SECURITY-AND-PRIVACY.md#marketplace-preferences).

Price and broader cultural filters need approved catalogue data. The dashboard suggests designs by occasion. Verified buyer reviews and seasonal controls remain planned.

## Discovery

Offer unified occasion browsing, search, visual filters, quick view, product pages, genuine verified reviews, recommendations, favorites, recently viewed and comparison of up to three designs. No family voting, shared voting links, shopping cart or initial limited editions. Allow seasonal visibility and retirement.

Show the actual included experience and clearly label optional features. Demos support navigation controls and simulated interactions. Limit pre-purchase customization. Keep simulated RSVP and example data isolated from real orders. Use only cleared samples or explicitly authorized customer examples.

## Template contract

Each independently versioned master defines compatible packages, sections, fields, validation, supported languages, motion, media limits, editable controls, add-ons, guest behavior and ending states. Maintain a shared technical renderer. Check that demo, editor preview and published guest page agree for identical settings. Test lower-performance and reduced-motion paths. Protect private and Exclusive assets.

A purchase binds the chosen version, offer and personalized information to one invitation. Share cleared assets, never mutable customer state. Publishing replaces that invitation's live snapshot only.

## Local version-one renderer

The [shared registry](../src/app/core/template-engine.ts) defines version one for 23 designs, their default scenes and paper settings, accepted fields and media limits. Each demo gets an independent copy of fictional data. Saved cards without a version resolve to v1. Existing alias conversions remain in effect. Unknown versions fail closed. The [version-one demo](http://localhost:4200/preview/royal-wedding?version=1) and editor simulate RSVP. Only the guest route supplies a live event ID.

Reduced motion starts on the details. The PNG and film renderers also check version and style. Website tiers are local simulations. Only v1 exists. Before the first visual revision, preserve its renderer and all referenced assets and provide separately versioned replacements. Do not overwrite v1 samples.

## Changes and retirement

| Action | Effect |
| --- | --- |
| Security, compatibility, bug or performance fix | Apply verified technical fixes with regression checks and rollback |
| New appearance, animation or major release | Offer an eligible preview, require customer acceptance and show any cost |
| New sale | Use latest approved version by default |
| Expired or renewed invitation | Preserve purchased appearance and last published content |
| Retirement | Hide from sale immediately or on schedule, retain existing rights, drafts, editing terms and renewals |
| Emergency suspension | Restrict affected content for rights, security or legal reasons, document impact and notify where needed |

Block deletion of dependencies in use. Support reinstatement and optional migration. Exclusive changes follow individual agreements. See [rights review](COPYRIGHT-AND-RIGHTS.md).
