# December 24, 2026 - Move Lotus at Dusk into PRODUCT-DRAFTS

Yogesh on `yogesh`, starting at `56d1075`. The owner requested moving the whole existing invitation to the standalone draft area. The [draft](../../PRODUCT-DRAFTS/lotus-at-dusk/README.md) now lives at `PRODUCT-DRAFTS/lotus-at-dusk/`. Its original location was `INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/`.

All nine public files, including the snow animation and five illustrations, retain their original bytes. The rights record, design documents, server and checksums stay outside `public/`. Updated paths, the draft preview’s iCalendar response type and its test, byte preservation rules, guide links and project notes. Codebase Memory was unavailable, so references were checked directly.

Verified ten hashes and the draft preview test. Both preview servers returned matching bytes for all nine guest files, served the calendar with the correct type and rejected six private paths. The fixed [local preview](http://127.0.0.1:4327/) runs from the new folder. For an isolated port, run `node PRODUCT-DRAFTS/preview.mjs lotus-at-dusk` and follow the printed address.

Yogesh owns local review. The existing artwork and Open Design review remain pending. No integration, studio build, publishing or push. Raghav’s explicit permission is required for any later integration.
