# December 24, 2026 - Standalone artwork registration

Yogesh on `yogesh` at `2453118` reported that the commit hook rejected the five staged images in the [recovered Lotus preview](2026-12-24-yogesh-lotus-recovery.md). The hook examined all staged media against a release inventory that only knew the studio and font files.

Added a [draft-local register](../../INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/asset-register.json) using the recorded origin and verified hashes. Updated the standalone README, ORIGINS, rights guide and development progress. The checks in `tools/check-assets.cjs`, `rights-report.cjs`, `rights-monitor.cjs` and `rights-staged.cjs` report standalone art separately. New designs keep the [draft workflow](../../PRODUCT-DRAFTS/README.md). No files moved into the website or its inclusion list.

The first rights test run identified eleven missing product names in the review worksheet. Updated `tools/check-commercial.cjs` to also read the generated website metadata as JSON. All 24 name checks are covered. The catalogue and renderer did not change. Codebase Memory was unavailable, so source inspection covered the relevant callers and tests.

All 49 rights and API tests passed with Node 22 type stripping. The temporary checkout in `tools/rights.test.cjs` exercised missing and partial records, changed bytes, an out-of-folder source, denied and expired reviews, extra media and release isolation. Both `npm.cmd run rights:staged` and the installed pre-commit hook allowed a development commit with warnings. The full rights status still blocks commercial release. All 41 studio entries and the five separate Lotus files remain unverified.

Yogesh owns the local commit and evidence follow-up. The [standalone preview](http://127.0.0.1:4327/) is unchanged. No commercial approval, integration or publication.
