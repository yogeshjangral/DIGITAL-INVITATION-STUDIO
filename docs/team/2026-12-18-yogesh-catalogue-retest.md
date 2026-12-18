# Yogesh - December 18, 2026 - Catalogue retest and local browser checks

Yogesh asked to continue the milestone 20 walkthrough one check at a time. Started on clean `yogesh` at 741cd61. Continued the same local beta on Windows. For a new session use `npm.cmd run beta:local` with Node 22.14.0 and `NODE_OPTIONS=--experimental-strip-types`. Open `/templates` at the printed loopback address.

## Manual progress

- 06b passed on retest. Yogesh initially reported 23 designs for `xyz123`. In an isolated Chrome 159 window he replaced the page search text and confirmed zero designs with "No matching designs". In that window the count was 23 for empty search and zero for `xyz123`. The original cause remains unknown. No application fix or severity assigned. Capture the browser, input and count if this recurs.
- 06c started. Yogesh confirmed 7 Wedding designs including Marigold Veranda. Resume with Birthday and then All. Expect 3 and 23 designs respectively.
- Yogesh owns the remaining [partner walkthrough](../MILESTONE-20.md#partner-walkthrough-still-to-run), including package filters, comparison, checkout and guest checks. Raghav owns development follow-up if a defect is reproduced.

## Separate automated checks

Chrome 159 on Windows used the disposable beta and fictional accounts. These runs do not establish partner acceptance or real phone coverage.

- Catalogue at 1366 x 850 passed with keystrokes. Clearing the input restored 23. The unknown query gave zero. Wedding, Birthday and All showed 7, 3 and 23. Websites showed 6 Standard, 5 Premium and 11 Any. Standard plus Wedding returned only Marigold Veranda. All filters reset.
- Comparison at 1366 x 850 and 390 x 844 matched names, occasion, tier and demo links for Marigold Veranda and Moonlit Regatta. Closing, adding a third, disabling a fourth and removing a selection all passed. An immediate narrow-screen read saw 2 of 3 after the third click. Three retries waiting for the displayed count reached 3 of 3 within 59 ms after the click completed.
- Two isolated browser profiles tried cancellation, decline and success for the same Standard website and then the same Premium website. The first run waited for a heading that can show the next event name. The repeat checked the dashboard counts, order records, edit links and private states instead. Both buyers finished with two distinct orders and two private invitations each. Cancelled and declined attempts added nothing. Neither dashboard exposed the other buyer's records. No duplicate or missing records observed.
- Guest access, publication and RSVP were outside this run. No changes to the app, assets, terms or launch decisions. No real payments, external contact, publication, branch switch, merge or push. Commercial clearance and hosting remain pending.

Changed this note, docs/team/README.md, docs/DEVELOPMENT-PROGRESS.md and docs/MILESTONE-20.md.
