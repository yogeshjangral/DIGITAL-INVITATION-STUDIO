# Yogesh - December 18, 2026 - Website filters

Yogesh asked to continue the partner walkthrough on a clean `yogesh` branch at ff8c319. Used the same disposable Windows beta and signed-out Chrome 159 test window.

## Manual progress

06c passed. After 7 Wedding designs, the test window showed 3 Birthday designs and 23 after selecting All. The visible card count agreed with the reported count throughout.

06d passed in independent browser tests. The manual package check is still open. Do not infer partner acceptance from the automated results.

## Independent browser checks

At 1366 x 850 and 390 x 844, Chrome matched every listed website against the [package inventory](../TEMPLATE-SYSTEM.md#milestone-18-collection). The expected and observed sets were 6 Standard, 5 Premium and 11 Any. The package control and URL agreed. Selecting Standard and Wedding showed only Marigold Veranda before and after reloading. Clear all filters restored all 23 designs. No uncaught browser errors or new defects observed. These were desktop browser viewports.

## Handoff

Yogesh continues the [partner walkthrough](../MILESTONE-20.md#partner-walkthrough-still-to-run). Resume 06d under Websites by opening Filters and selecting Standard under Package. For a fresh local preview, run `npm.cmd run beta:local` with `NODE_OPTIONS=--experimental-strip-types` on Node 22.14.0. Open `/templates?format=website` at the printed loopback address. Use fictional details only.

Changed this note, docs/team/README.md, docs/MILESTONE-20.md and docs/DEVELOPMENT-PROGRESS.md. No product or design changes. No commercial clearance, deployment, merge or push.
