# Raghav - December 19, 2026 - Price rehearsal and keyboard checks

Started on Raghav at dc188f4 with existing local changes. Raghav requested the remaining offline launch work and supplied two base prices and a range for custom Exclusive quotes. Kept actual figures out of shared files. Hosting figures, customer terms and activation remain open.

## Implementation

Added [launch decisions](../LAUNCH-DECISIONS.md) and tools/policy-preview.mjs. The check-policy command now exercises pricePurchase for a private candidate. Only the explicit preview prints totals. Added runtime coverage in server/runtime.test.mjs and keyboard coverage in tools/browser-journey.test.mjs. Updated the developer, production, testing, rights evidence, progress, decision and handoff guides.

## Verification

The comparison test initially reached the trigger and its links before rendering completed. It now waits for the enabled trigger and a real link. Chrome verified keyboard entry, Escape and focus return at desktop widths of 640 and 320 CSS pixels and the guest skip link and seal controls. All three browser journeys and all 12 stages of npm.cmd run test:local passed. The runtime suite passed 17 tests. Blank policy and unknown options failed as intended. A fictional full policy passed with and without explicit preview.

Separately exercised base quotes, receipt totals and worker pricing for six Standard and five Premium designs using the supplied amounts and fictional hosting inputs with zero added months. The Exclusive range was checked separately and never entered direct checkout. No live prices activated. The partial local rehearsal file is ignored and disposable.

Both fresh builds matched all 41 assets and four notices. No file matched the 17 retired hashes. All 27 source hashes matched. A new blank worksheet under out-tsc/rights-packet-1ad0b56037 covers the [updated fingerprint](../../rights/2026-12-19-release-evidence.md). The commercial check remains blocked with no private evidence and 63 outstanding reviews.

## Handoff

No persistent preview. Use npm.cmd run beta:local for the simulator. Founders still need to resolve the [open decisions](../LAUNCH-DECISIONS.md), rights reviewers need actual grants and reviewers need physical phone, browser zoom, screen reader and independent acceptance checks. The production API and provider verification remain incomplete. No design changes, staging, commit, push or external service connection.
