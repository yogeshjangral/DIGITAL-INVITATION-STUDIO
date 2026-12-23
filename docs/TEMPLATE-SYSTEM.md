# Marketplace and template system

## Current local formats

| Editor format | Designs | Local output |
| --- | ---: | --- |
| Standard website | 6 | Hosted guest page |
| Premium website | 5 | Hosted guest page and six-second silent teaser |

Custom Exclusive is a private enquiry. The public collection is built from `websites` in `src/app/core/invitations.ts`.

The twelve older formats are unavailable for new storefront previews and editing. Their saved guest links retain compatibility.

## Offline product library

DIGITAL-INVITATION-STUDIO is the Git root for both the website and INVITATION-WEBSITE-PRODUCTS. Open the library index.html to browse or products/<id>/index.html inside the library to demonstrate one invitation. Copy the complete individual folder for offline use. Replies are simulated and maps can require internet.

### Independent design preview

The [Lotus at Dusk prototype](../INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/README.md) sits beside `products/`. This recovered preview is outside the shared inclusion list. Start new designs in [PRODUCT-DRAFTS](../PRODUCT-DRAFTS/README.md). To run the separate preview, use `node INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/serve.mjs` from the studio root and open [port 4327](http://127.0.0.1:4327/).

### One checkout for both founders

Once the changes are committed and shared, a normal clone or pull of the branch includes the editable product folders. If you previously kept a separate checkout at this path, back it up outside the project before pulling and reconcile any local work. Never initialize Git inside the product folder.

Run these commands from the studio root after installing dependencies.

    npm.cmd run products:check
    npm.cmd start

The importer reads the bundled library directly. After editing, run npm.cmd run products:sync and include the original files and generated src/app/core/product-release.mjs in the same commit. Review product code and artwork before sharing. Everyone with repository access can read the editable files, including unlisted designs.

### Maintain products

1. Start in [PRODUCT-DRAFTS](../PRODUCT-DRAFTS/README.md). Only after Raghav explicitly authorizes that version, adapt it to the correct tier and rendering family under INVITATION-WEBSITE-PRODUCTS/products/<id>. Match draft.template in product.js to the folder name and keep templateVersion 1. Use fictional information and cleared artwork. Match collection.alt to storefront.json when applicable.
2. Set up artwork.js and storefront.json, then add the authorized ID to included.json in the library. Both catalogues use this list. Setting listed to false hides an integrated product from sale while retaining it in the generated release and offline menu. Never put customer or Exclusive work in this library.
3. Run node catalogue.mjs in the library to refresh the offline menu. Run npm.cmd run products:sync in the studio and restart the frontend and API. npm.cmd start and the npm build, build:review and build:journey scripts refresh a configured library automatically. Direct ng serve uses the last import.
4. Test preview, editor, checkout, publication, RSVP and the separate demo. Run npm.cmd run test:products and npm.cmd run products:check. Local import does not deploy or approve assets.

Keep imported folders. Hide a product with listed false. The server can replay a prior checkout and resolve old guest links. For changes to a pinned illustration, collection, theme, scene, occasion or tier, keep the old folder and use a new ID such as marigold-veranda-v2. The version field stays 1 for that new ID. Names and fictional sample text can change in place. Existing customer details stay in the studio database.

The importer reads product.js, artwork.js and storefront.json. Shared layout, motion, editing, checkout and RSVP logic are studio code. Offline renderer changes require a separate rebuild and do not update the shared studio renderer. The product package includes STUDIO-CONNECTION.md and the initial TypeScript drawing sources in origin-v1.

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

The registry assigns each website its package by ID. The catalogue, editor and guest view share the venue drawing.

## Local marketplace

Search the 11 websites by name, occasion, illustration or attributes. Try regtata. Combine occasion links with package, style, color and feature filters. Filter choices appear in the URL. Search text stays in memory.

Quick view opens one design. Compare up to three. Live demo simulates interactions. Customize opens the editor. Favorites, recent designs and comparison only show websites.

Price and broader cultural filters need approved catalogue data. The dashboard suggests designs by occasion. Verified buyer reviews and seasonal controls remain planned.

## Discovery

Offer unified occasion browsing, search, visual filters, quick view, product pages, genuine verified reviews, recommendations, favorites, recently viewed and comparison of up to three designs. No family voting, shared voting links, shopping cart or initial limited editions. Allow seasonal visibility and retirement.

Show the actual included experience and clearly label optional features. Demos support navigation controls and simulated interactions. Limit pre-purchase customization. Keep simulated RSVP and example data isolated from real orders. Use only cleared samples or explicitly authorized customer examples.

## Template contract

Each independently versioned master defines compatible packages, sections, fields, validation, supported languages, motion, media limits, editable controls, add-ons, guest behavior and ending states. Maintain a shared technical renderer. Check that demo, editor preview and published guest page agree for identical settings. Test lower-performance and reduced-motion paths. Protect private and Exclusive assets.

A purchase binds the chosen version, offer and personalized information to one invitation. Share cleared assets, never mutable customer state. Publishing replaces that invitation's live snapshot only.

## Local version-one renderer

The [shared registry](../src/app/core/template-engine.ts) retains all 23 definitions for guest compatibility. Saved invitations without a version resolve to v1. Unknown versions fail closed. The [website demo](http://localhost:4200/preview/marigold-veranda?version=1) and editor simulate RSVP. Only the guest route supplies a live event ID.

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
