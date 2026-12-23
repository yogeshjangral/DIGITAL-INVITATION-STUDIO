# December 24, 2026 - Lotus at Dusk

Yogesh on `yogesh`, starting at `ce6c53a`. The December 23–24 session requested an original garden wedding invitation informed by a supplied example. The new design must run independently and remain off the main site.

## Decisions and scope

- Keep [Lotus at Dusk](../../INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/README.md) beside `products/`, outside both discovery paths. The studio, offline index, 11 connected products, shared renderers, media samples and exports are unchanged.
- Use a fictional Udaipur wedding, illustrated lake, custom lettering and sealed envelope. The letter includes a schedule, countdown, calendar file, guest notes, map link, optional synthesised music and an in-memory RSVP demonstration. No listing or package decision. B4, B8, B9, C1, C6 and D1 are historical feature references only.
- Only the standalone folder, template handbook, progress, decision log and this note are in scope. No customer files, API integration, external sharing, branch switch or deployment.

## Checks

Headless Chrome exercised 390×844 and 1440×900 with motion, 320×568, 844×390 and 768×1024 with reduced motion, and 375×667 directly from disk. Verified keyboard activation, sound controls, navigation, disclosure, validation, long names, attendance edits, reopening and horizontal fit. No external requests or page errors in these flows. The map destination and real devices were not tested. Fixed a duplicate seal during opening and kept the music control clear of mobile questions. The Impeccable review accepted the two final control fixes.

The loopback server returned the expected guest files byte for byte and rejected unrelated paths and POST. All ten hashes matched. The product release check verified `b0e3ff0aa780`. Three importer tests passed with Node 22 type stripping. The rights monitor still flags 41 of 41 registered assets. The separate prototype needs its own review, as detailed in [ORIGINS.md](../../INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/ORIGINS.md).

## Local commit blocked

The staged rights check blocked the four PNGs and `art/names.svg` because the hook requires main-site media registration under `src/assets`. Keep the files here for private evaluation. The founders need to decide how to register standalone media without exposing it through the production build. No hook or commercial gate changes. The files remain local and uncommitted. Calendar lines use CRLF as required by iCalendar.

## Preview and next owner

Run `node INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/serve.mjs` at the studio root, then open [the local invitation](http://127.0.0.1:4327/). Yogesh owns private review. Open Design was unavailable and its review remains pending. Codebase Memory was unavailable, so importer and catalogue checks used source inspection. No commercial approval, push or publication.
