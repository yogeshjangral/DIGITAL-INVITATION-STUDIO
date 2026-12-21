# Acceptance and testing strategy

December 22 checks cover the Sending wishes search alias, conditional catalogue reset, early personal fields and paper and scene samples. The two-buyer journey scopes actions to an expanded guest, clears unmatched filters, restores a pending personal invitation and restores an existing shared RSVP. A guest unit test changes the directory revision and checks that refreshing drops undo.

The mobile discovery journey opens Preview while editing the venue and uses Enter to return. It checks the field value, focus and position. The two-buyer journey dismisses Unpublish via Escape and Cancel and verifies continued guest access. Dashboard unit tests cover ordinary and scheduled confirmation requests with mocked data.

Checkout tests simulate repeated rate failures followed by recovery with three extra months. Operations tests verify that opening Finance and choosing Settlements does not load transaction records. The two-buyer journey activates Finance from the keyboard and checks that a private save leaves the published guest view unchanged.

The mobile discovery test in tools/browser-journey.test.mjs measures the first website and Customize placement at 390px, selects an occasion, toggles the card preview and checks the account handoff. The two-buyer test checks the dashboard date color and opens the simulation amount disclosure.

The pricing journey runs at 320 and 1280 CSS pixels. It checks that additional hosting updates both the displayed estimate and the resulting checkout selection. It checks comparison, changing designs, returning through preview, a fixed editing period and an unchanged Exclusive quote range. Angular tests check separate simulation totals and catalogue links.

The Chrome journey now checks desktop reflow at 640 and 320 CSS pixels. It follows the catalogue skip link, checks keyboard focus in main, sets focus on the comparison trigger and uses Enter, Tab and Escape to check modal entry and focus return. A signed-out guest also uses the skip link and opens the seal by keyboard. Repeat with actual browser zoom at 200% and 400% on a 1280 CSS pixel viewport, checking focus visibility, reading order and relevant announcements with assistive technology. Narrow widths alone cannot verify those behaviors.

## Combined local checks

The integrated API exercises Standard and Premium purchases against owned hosted invitations. Check that stale policy and terms versions fail, a pending reservation grants no publication, delayed capture preserves the full preparation period and editing ends on the original calendar anniversary. Test both early extensions and late renewal around month end. The local simulator supports a pair of base month counts with included editing. See [hosting](PUBLISHING-AND-RENEWALS.md).

The [private fulfillment tests](PRODUCTION-PREPARATION.md#offline-fulfillment-and-reconciliation) run against SQLite and PostgreSQL. They reject conflicting reservations, altered amounts, premature authorizations and out-of-window captures. Concurrent retries create one receipt and one hosting change. Removing the invitation before processing rolls back the receipt. Reconciliation identifies duplicate, unmatched and missing movements. Only the worker role reads the private purchase records in the integrated PostgreSQL rehearsal. Chrome checks that integrated checkout and staff simulation controls stay unavailable. Angular covers inactive order links and checkout previews. The duration-only policy template should fail npm.cmd run check:policy until values are supplied in a separate file.

The integrated API tests use server/postgres/hosting-orders.sql in both disposable engines. Test unpaid and forged publication, wrong owner and design, delayed scheduling, preparation extension, duplicate renewal, expiry and editing dates, explicit revocation, owner history, staff lookup and denied guest replies. The site role must have no ledger writes or simulator checkout reads. Recovery compares the archived order and revocation across a fresh restore. The browser journey uses an empty hosting ledger. The simulated payment journey is separate.

The account Chrome test registers a customer, reloads the dashboard and verifies access to the invitation list. A second browser profile resets the password. The first must then receive no current user and HTTP 401 on the invitation list. The second signs in with the new password and logs out. A third profile signs in as a fictional administrator, reads the operations queue, checks that pricing is unavailable and signs out. All three profiles use the same disposable SQLite database. The integrated API tests also exercise concurrent authenticator submissions, session separation, lost application database access and recovery of the readiness probe. The API suite separately verifies restricted guest access across unpublishing and restoring the previous release on SQLite and PostgreSQL.

The offline environment test includes mixed-case Windows names for studio data, authentication and database settings. The runner compares recognized keys without regard to case and preserves the evidence directory. Do not rely on this filter to disable network access.

The recovered owner test uses two fictional guests. A second account cannot manage the list, and recovery invalidates the previous owner session while guest links continue to work. Rotation keeps the existing reply and rejects a duplicate. Removal deletes that guest's reply. Check both page reads and RSVP submissions against revoked URLs, including after public access resumes. The other guest's link and the original public reply must survive.

The isolated listener test in `server/api.test.mjs` publishes a fictional invitation and saves a private venue change. A stale draft save must return 409. A second registered customer must see an empty collection and receive 404 when saving or publishing the first customer's draft. After recovery, the owner must see the private venue and the guest reply. Guests must still see the published venue.

Run `npm.cmd run test:local` from the project root with the installed dependencies, local PostgreSQL command-line tools and Chrome available. Set `STUDIO_CHROME` to the browser executable if it is outside the default Windows location. Allow the disposable database clusters and Chrome to start locally. The command needs no payment provider or customer records.

The batch checks the recovery journal and batch control flow, SQLite API and rights tests, PostgreSQL recovery and API tests, Angular, fictional gateway and settlement, the review build, beta restore and terminal, and the separate Chrome journey build. The readiness report runs the runtime and verification tests, checks commercial prerequisites and counts outstanding permissions. The runner strips local database and simulation settings plus account, mail, payment, cloud and backup configuration from child environments. npm runs offline and Angular analytics are disabled. This does not provide OS network isolation. The local evidence path remains available. Readiness lists recognized local setting names only.

The runtime suite imports the site server in production mode with fake stores. It verifies separate pools, origin and adapter checks, concurrent request isolation and refusal to use an unbound store. The disposable PostgreSQL rehearsal runs two integrated listeners with separate account and site roles. It checks that the site role cannot read password hashes, sessions, verification state or private change history, promote users, delete audit events or delete payment fixtures.

The API suite alternates between two account listeners. It checks shared quotas, competing code submissions, failed resend, cancellation during delivery, and a local invitation and RSVP flow with a secure account session. The SQLite fixture attaches an in-memory schema. PostgreSQL uses the restricted account role and rejects access to verification data by the studio application role.

Independent stages continue after a failure. A failed review build skips both dependent beta checks to avoid stale output. Read the final table for failed or skipped work. A nonzero exit indicates a local failure. A zero exit means the local checks ran successfully. Always read the separate release blockers. The existing `npm.cmd run check:readiness` and `npm.cmd run check:commercial` gates still block release when prerequisites are missing.

## Focused checks

The account HTTP test exercises the same-origin check, host cookie, registration, recovery, login, logout, IP quota and readiness using fictional delivery. PostgreSQL repeats it with an account-only role and checks that invitation reads and administrator assignment fail. The application role cannot delete change history. The migration test checks transaction rollback and event, release and queue tracking after reconnect.

The recovery rehearsal encrypts the fictional dump, rejects an incorrect key and a modified archive, then uses the recovered dump for both restores. The extra hosting test covers a changed schedule at the editing cutoff, cross-owner preview rejection, a reminder, a renewal estimate, lifetime upgrade and restoring the unchanged release. The Angular test checks that review alone cannot submit an extension.

Run `npm.cmd run test:postgres` for the [restore conflict checks](MILESTONE-03.md#recovery-conflicts). All seven divergent states must block replay without leaving partial writes. A partially applied batch must skip the completed change. Repeating a completed batch must apply zero changes. After scheduler restart the cancelled invitation must stay private with one cancellation notice and no release or publication acceptance.

The [PostgreSQL outage rehearsal](MILESTONE-03.md#temporary-postgresql-outage) in `npm.cmd run test:postgres` requires real refused connections during startup and later queue processing. It also closes a transaction socket before the driver receives commit confirmation. A second connection checks that publication succeeded. The runtime suite uses a simulated pool query to check five total startup attempts for repeated refusals and one attempt for invalid credentials or an unsupported schema.

Run `node --test server/api.test.mjs` and `npm.cmd run test:postgres` for scheduled hosting and private renewal. The tests move a local clock across the first activation and expiry. They compare a timely worker with one delayed until after renewal, verify an early extension, and check personal links, saved replies and unpublished invitations. Guest requests trigger the worker in these tests. The PostgreSQL [recovery check](MILESTONE-03.md#december-19-recovery-check) separately interrupts a worker before commit, forces two workers to compete for the restored job and simulates lost confirmation after a second invitation commits. It checks both releases after restart without guest traffic.

Both `test:runtime` and `check:readiness` include the verification delivery tests. The simulated mailbox covers registration, login, recovery, one-time use, expiry, entry and delivery limits, failed resends and cancellation during delivery. The API tests check that successful code requests return just a challenge ID. Real email delivery remains untested.

The Chrome journey enables mobile viewport and touch emulation for the guest and second buyer. It taps the checkout acknowledgements and submit button, changes the RSVP viewport from 320 × 640 to 640 × 320 and back, checks that the entered name persists, taps Send RSVP and verifies focus on the confirmation. It uses scripted text entry. Physical keyboards, virtual keyboards, screen-reader speech and real device behavior still need separate checks.

For checkout recovery, run `npm.cmd test` and `npm.cmd run test:journey`. The first buyer loses a successful response and refreshes. Both acknowledgements must be unchecked. Retrying must return the original order with one private invitation. Unit checks cover account, design and version mismatches, invalid hosting options and browser history failures.

For private draft retries, run `npm.cmd test` and `npm.cmd run test:journey`. The editor tests cover a write that never arrived, a committed write followed by more typing, another tab changing the content and a publication change. Chrome drops successful responses on an unpublished invitation and a live invitation. Check that an unchanged retry keeps the same revision and private content stays hidden from guests.

The [rights audit](../rights/2026-12-19-asset-audit.md) adds tests for staged creative source coverage, registered inline SVGs, the font owner approval requirement and AAC packet identity. Keep commercial approval separate from these integrity tests. Recheck the review form when assets, templates or distribution inputs change.

Use the [authenticated local browser test](MILESTONE-20.md#authenticated-chrome-walkthrough) after changes to login, checkout, publication, guests, admin refunds or financial reports. It drives DOM controls in headless Chrome and reads the local API for isolation checks. Chrome exercises Escape on comparison and arrow keys and Enter on admin tabs. Full keyboard navigation, touch, screen readers and physical devices need separate evaluation. See the [coverage report](team/2026-12-19-Raghav-21-regression.md).

For each design, compare demo, private editor and guest names. Check reduced motion on direct load and after switching designs and scenes. Verify RSVP availability against the sample, then open the generated PNG or film where offered. For each film, seek in both the intro and full sample. Check playback, audible timing and visual quality on target devices before signoff. See the [local audit](team/2026-12-19-Raghav-21-template-audit.md).

## Keyboard checks

1. On /templates use Tab then Enter to skip to the main content. Compare three designs. Open the dialog, use Escape and check that Compare designs regains focus. Remove the middle item, then the last two. Check the adjacent Remove controls and the original Compare button. Repeat with a filtered-out design and expect focus on search.
2. Open a fictional guest invitation with Enter. Tab to View seal, replay, reopen and submit an RSVP. Check that focus reaches the confirmation. Try the same in a private preview and verify no reply is sent. If focus moves to another control while waiting, the response should leave it there.
3. In Studio operations, move between tabs using Left, Right, Home and End. Check wraparound, focus visibility and that the open form stays intact until activation. Use Enter or Space then Tab to enter the panel. Repeat at 200% browser zoom and with a screen reader before accessibility signoff.

During catalogue check 06, switch from Premium websites to Videos. With no other filters, expect five videos and no package or website feature controls. Open /templates?format=card&package=Premium to verify that outdated links still show cards. See the [browser audit](team/2026-12-19-Raghav-21-website-audit.md).

The admin route test in src/app/operations.spec.ts checks the settlement day switch, filter reset, breakdown, overdue amounts and absence of network calls while using the controls. Follow the [manual exercise](MILESTONE-21.md#fictional-settlements) with keyboard navigation and a phone before signoff.

[Fictional settlement tests](MILESTONE-21.md#fictional-settlements) cover rounding, duplicate IDs, missing and late credits, refunds and offsetting discrepancies. The beta replays fixed credit data against the same movement IDs after restoring the studio database.

[Payment gateway rehearsal](MILESTONE-21.md#payment-gateway-rehearsal) covers malformed signatures, account and amount mismatches, conflicting IDs, delayed authorization, repeated capture, terminal cancellation and decline, response loss, delayed and repeated full refunds, independent admin review, credit note recovery and reconciliation after restore. Actual provider sandbox and settlement tests remain pending.

[Statement checks](MILESTONE-21.md#local-reconciliation) exercise repeated IDs, multiple movements, missing and unexpected lines, unpriced records, offsetting differences, malformed values and browser-only comparison. Verify the file picker and small screens manually.

The [document checks](MILESTONE-21.md#simulated-invoices-and-credit-notes) cover private access, original prices, pending and completed credits, stable output after recovery, search and dashboard eligibility. Verify end-to-end file saving and mobile print layout manually.

[Financials checks](MILESTONE-21.md#financials-and-csv) cover UTC months, hosting options, zero cost, precision, missing history, refunds, administrator access and CSV content. Browser download and narrow-screen review remain manual.

[C2 catalogue checks](MILESTONE-21.md#catalogue-refund-simulation) cover issue selection, ownership, independent confirmation, stale revisions, rejection, resubmission, notifications and filtered net totals. Repeat with three browser profiles before partner acceptance.

[Transaction checks](MILESTONE-21.md#transactions-and-simulated-receipts) cover access restrictions, attempt deduplication, filtered totals, Exclusive percentages and original receipt content. Verify browser file saving and mobile usability manually.

For C3, repeat the [two-admin walkthrough](MILESTONE-21.md#admin-pricing-and-direct-costs). Automated checks cover decimal entry, loss and profit estimates, admin access, self-review rejection, stale submissions, reset and order preservation. Partner browser acceptance remains pending.

[Milestone 21](MILESTONE-21.md) adds checks for optional prices, changed rates, repeat confirmation, arithmetic overflow and restoring orders under different rates. Provider testing remains pending.

[Milestone 20](MILESTONE-20.md) exercises the built app and a temporary API with two fictional buyers. Repeat with `npm.cmd run test:beta`. The manual checklist remains open for full browser and partner acceptance.

The [milestone 19 report](MILESTONE-19.md) records completed local checks. The broader scenarios below still require end-to-end signoff. Record environment, version, expected and actual results, evidence, failures and retest outcome in [progress](DEVELOPMENT-PROGRESS.md). Use fictional customers and owned or cleared media.

## Essential end-to-end scenarios

- [ ] Two customers choose the same template. URLs, permissions, drafts, published pages, uploads, responses and billing remain independent.
- [ ] Standard and Premium demo → direct simulated purchase → verified account → private preview → instant publication. No admin delay. Duplicate confirmation cannot create a second order.
- [ ] Exclusive deposit → private consultation → revisions → acceptance → balance → assisted publication. Also test full pre-live dissatisfaction refund and independent approval.
- [ ] Editing leaves the live site intact. Reject incomplete publication. Compare, discard, schedule, recover and roll back. Sensitive edits require review. Repeat purchase cannot copy responses.
- [ ] A scheduled release survives preparation cleanup. Test changed time zones, cancellation, retries, failed publishing, teaser access and accidental publication recovery.
- [ ] Early extensions accumulate. Expired renewals start on reactivation. Lifetime hosting and renewal preserve the original edit cutoff. Retired designs restore correctly.
- [ ] Verify postponement, countdown, optional guest reconfirmation, RSVP deadlines, imports, moderation, post-event modes and private links.
- [ ] Standard originals disappear only after successful publication. Premium originals expire at edit cutoff. Published media survives renewal. Deletion hides public access, cancels jobs and supports the 30-day recovery policy.
- [ ] Verify account isolation, mandatory admin TOTP, approval separation, access revocation, logs, backup restoration, redirects, cache privacy and independent service maintenance.
- [ ] Cover mobile, tablet, desktop, major browsers, slow connections, interrupted saves, low-performance devices, keyboard access, reduced motion and multiple languages.
- [ ] Check demo, preview and rendered guests against entitlements and rights evidence, including legacy exports while present.

## Launch sequence

Automate repeatable checks and conduct manual partner reviews. Run internal testing, then an invited private beta with simulated purchases. Resolve blocking findings. Before real orders review costs, rights, policies, provider behavior, security and operational readiness. Obtain owner approval for a limited soft launch. Monitor and review before public launch. Track incidents, performance, renewals and restoration after launch.
