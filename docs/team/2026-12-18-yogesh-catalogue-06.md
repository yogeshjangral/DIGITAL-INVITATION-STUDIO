# Yogesh - December 18, 2026 - Catalogue check 06

## Sync and scope

Yogesh asked to sync and continue manual testing one step at a time. Started on a clean `yogesh` at 3e5f17b. Fetched origin and ran the team report. Both origin/main and origin/yogesh pointed to 3e5f17b. Raghav's dc188f4 was already merged and had the same tree. Neither founder branch had outstanding commits. Raghav reported manual checks 01 through 05 complete.

## Partner walkthrough

- 06a passed. Yogesh searched for Marigold Veranda and confirmed one matching design.
- 06b is open. After replacing the search with xyz123, expect zero designs and the message "No matching designs". Yogesh reported a different outcome. Exact symptom, browser, device and severity are pending. No cause or fix established.
- Yogesh owns the next manual retest. Confirm the count and message with Favorites off, then continue with [occasion and package filters](../MILESTONE-20.md#partner-walkthrough-still-to-run). Comparison and the two-buyer walkthrough remain open. Raghav owns any development follow-up.

## Local checks and preview

Windows, Node 22.14.0. Restored missing locked packages without changing the manifests. Enabled `--experimental-strip-types` for the beta process. The review build, distribution checks and all four tests in `src/app/market.spec.ts` passed. Use `npm.cmd run beta:local` and open `/templates` on the printed loopback address. Use disposable fictional data only.

Separate Chrome 159 checks found one match then zero with a fictional account at 1366 x 850. Signed-out Chrome also showed the empty message at 1366 x 768 and 390 x 844. Show all designs restored 23 in both views. The reported issue did not reproduce. These were browser viewports on Windows. Partner acceptance remains open.

Signed-in Chrome showed 7 Wedding, 3 Birthday and 23 All designs. Websites showed 6 Standard, 5 Premium and 11 Any. Choosing Any collapsed Filters, so the first automated attempt timed out on the hidden control. Reopening Filters on retest confirmed Standard plus Wedding returned only Marigold Veranda. Clearing all filters restored 23.

## Changes and limits

Updated this note, docs/team/README.md, docs/MILESTONE-20.md and docs/DEVELOPMENT-PROGRESS.md only. No application, asset or product decision changes. Local testing only. No branch switch, merge, push, deployment, contact or real transaction. Hosting, design review and commercial rights remain open.
