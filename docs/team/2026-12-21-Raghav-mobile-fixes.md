# Raghav - December 21, 2026 - Six major usability fixes

Branch Raghav began at 20f9124 with local changes already present. Raghav chose all six P1 findings and a collapsible preview above the form. Local Codex advised keeping account guidance early, test accounting separate and the preview keyboard accessible.

## Implementation

In src/app/features, templates/catalogue uses a compact occasion picker and closed filters. Invitation-preview places Customize by the card title. Editor shows saving requirements and reuses the in-memory account handoff. The mobile toggle mounts the preview independently of the form. Wide screens retain two columns. Checkout hides fictional processing totals behind a disclosure for normal plans. Dashboard overview text inherits ivory. No guest rendering, pricing logic, payment provider or exported assets changed.

Tests changed in src/app/checkout.spec.ts, src/app/template-engine.spec.ts and tools/browser-journey.test.mjs. Updated the developer guide, customer workflow, testing strategy, rights notes, decisions and progress.

## Verification and next owner

The journey build passed, all 134 Angular tests passed and all six disposable browser journeys passed. Registration retained the edited name and saved an unpublished invitation. Impeccable source detection returned no findings for the five affected feature directories. The preview server and temporary screenshots were removed.

Local Chrome review at 390px showed the first website at 542px and Customize around 188px. Inspected the editor open and closed, desktop split view at 1280px and Premium checkout with three extra months. A first test mock incorrectly treated reduced motion as a small screen. The revised mock distinguishes those queries. The account test checks the numeric unpublished state returned by the local API.

Raghav and Yogesh can review the saved work on physical phones. The other 11 critique findings remain outside this pass. No new usability score. The commercial gate still requires evidence for 41 files. No live service connections, publishing or release approval.
