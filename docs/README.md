# Digital Invitation Studio — project handbook

On each computer, use the [shared creation procedure](../PRODUCT-DRAFTS/README.md#original-prompts-and-creative-records) and [rights templates](templates/draft-rights/). Repository instructions travel with the checkout. Personal memory, sign-ins and tool settings stay local. Supply AGENTS.md and PRODUCT-DRAFTS/README.md to assistants that lack repository context.

Start each new invitation in [PRODUCT-DRAFTS](../PRODUCT-DRAFTS/README.md). Only Raghav can authorize integrating a reviewed version into the studio.

See [the private product library](TEMPLATE-SYSTEM.md#offline-product-library) to verify the shared checkout, add or retire a design and refresh the studio release.

For package selection, start with src/app/core/package-guide.ts and the home packages component. Follow the extra query parameter through the catalogue, comparison dialog and invitation preview to checkout. See the [pricing handoff](team/2026-12-21-Raghav-22-pricing.md). Server quotes and saved order records still use the checkout contract.

## Mobile browsing and editor

The approved [storefront update](team/2026-12-24-Raghav-storefront-adoption.md) starts in the home hero component. SampleComponent passes a one-time trial through Angular navigation info to EditorComponent. Keep personal values out of URLs. Additional hosting months use the extra query parameter.

See the [December 22 follow-up](team/2026-12-22-Raghav-remaining-critique.md) for catalogue shortcuts, editor appearance previews, RSVP correction undo and shared guest heading changes.

The [preview and guest access follow-up](team/2026-12-21-Raghav-preview-return.md) covers field focus restoration, the dashboard confirmation and verification.

See the [remaining critique follow-up](team/2026-12-21-Raghav-review-followup.md) for current editor submit behavior, checkout retry, Finance navigation and review results.

For the six major critique findings see the [implementation and test handoff](team/2026-12-21-Raghav-mobile-fixes.md). In the editor, compact mode follows the 48rem media query. The form stays mounted while the preview closes. The account flow saves the in-memory pending invitation privately after verification.

## Shared Codex skills

Open a trusted checkout containing [.agents/skills/impeccable](../.agents/skills/impeccable/SKILL.md) in a fresh Codex session. Try `$impeccable critique the checkout`. If two entries appear, select the repository path. Each machine may download the engine on first use. Windows uses scripts/impeccable.cmd. On Unix, if the launcher lacks execute permission, run `chmod +x .agents/skills/impeccable/scripts/impeccable`.

The development tool comes from [Impeccable at cd6468b](https://github.com/pbakaus/impeccable/tree/cd6468b3fa292d0c1625ebf275e0221d14858b77/.agents/skills/impeccable) with engine version 0.1.51. Keep LICENSE and NOTICE.md alongside the skill when updating. It grants no clearance for customer-facing assets. Share future portable tools through the project and configure account integrations individually.

For the [homepage intro](team/2026-12-21-Raghav-22-home-intro.md), start in src/app/features/home/home.ts. The initial route selects StudioIntroComponent, which owns the keyframes and skip events. Run npm.cmd run test:journey for browser coverage.

For the latest recovery and verification, read the [December 21 handoff](team/2026-12-21-Raghav-22-recovery.md). Trace preparePurchase through reservePurchase and fulfillCapture in server/fulfillment.mjs, then orderWindow in server/hosting.mjs.

For launch decisions, use the [founder worksheet](LAUNCH-DECISIONS.md). Follow tools/check-policy.mjs through tools/policy-preview.mjs to pricePurchase in server/fulfillment.mjs. The preview performs no reservation or database writes. Compare the fictional scenarios in server/runtime.test.mjs with the actual hosting transaction tests in server/api.test.mjs.

For clearance work, follow the [evidence report](../rights/2026-12-19-release-evidence.md) from the 41 packaged files to the source schedule. Compare the current working tree with npm.cmd run rights:status. The separate npm.cmd run check:commercial also checks the Git index. Keep completed forms private. See the [interactive walkthrough](team/2026-12-19-Raghav-22-rights-manual.md) for browser coverage.

For [offline fulfillment](PRODUCTION-PREPARATION.md#offline-fulfillment-and-reconciliation), start at server/fulfillment.mjs. Follow pricePurchase, reservePurchase and fulfillCapture through the transaction helpers in server/hosting-orders.mjs. Compare reconcileCaptures with the failed grant and concurrent retry tests in server/api.test.mjs. The worker uses a third PostgreSQL role, separate from the two HTTP roles. Use the [policy example](hosting-policy.example.json) only as a duration template without active prices.

For [order and hosting checks](PRODUCTION-PREPARATION.md#order-and-hosting-checks), follow recordHostingOrder and recordHostingChange in server/hosting-orders.mjs, then checkPublication and hostingExpired in server/hosting.mjs. Integrated site requests and the publication worker use withSiteStore. Only the local API opts into withSimulatorStore. Run npm.cmd run test:local with fictional records. No checkout credentials are needed.

For the two PostgreSQL roles, start in server/site-server.mjs. The caller supplies both pools, an administrator roster and a mailbox adapter. The factory returns a stopped server. Trace a site request through server/site-routes.mjs and withSiteStore in server/site-store.mjs. The account session lookup uses its own pool. Keep the local simulator in server/api.mjs separate.

For the [integrated site rehearsal](PRODUCTION-PREPARATION.md#integrated-site-rehearsal), start at tools/account-journey.mjs. Follow accountServer in server/account-server.mjs through adminFactors in server/authenticator.mjs and siteRoutes in server/site-routes.mjs. The normal account launcher supplies no administrator roster. A 404 on a simulator route is expected. A 503 from the combined readiness probe can indicate either database role has lost access.

To reproduce [browser account recovery](team/2026-12-19-Raghav-21-browser-recovery.md), run `npm.cmd run test:journey`. Follow `startJourney(t,true)` in tools/browser-journey.test.mjs into tools/beta-server.mjs and tools/account-journey.mjs. The test worker passes fictional codes directly to the test driver. The normal preview continues to use terminal codes.

For [personal link recovery](team/2026-12-19-Raghav-21-guest-revocation.md), trace the recovered owner test in `server/api.test.mjs` through `siteRoutes` to `manageGuests` and `guestAccess` in `server/guests.mjs`. Use the guest ID to match replies across link changes. Keep the token out of logs.

To debug [customer ownership across account recovery](team/2026-12-19-Raghav-21-customer-isolation.md), follow the isolated listener test in `server/api.test.mjs`. Compare the owner's `events` response with the public `guest/<id>` response. They intentionally show different venues while an edit remains private.

For [offline work and launch boundaries](PRODUCTION-PREPARATION.md#launch-boundary), run npm.cmd run test:local. Follow the isolated listener test in server/api.test.mjs through sharedCodes in server/shared-codes.mjs, siteRoutes in server/site-routes.mjs and identify in server/accounts.mjs. If the account readiness probe fails, check for the separate account_private schema and restricted grants. The default local preview requires no account relay or launch secrets.

Use `npm.cmd run test:local` for the [combined local checks](TESTING-STRATEGY.md#combined-local-checks). Follow `localBatch` in tools/test-local.mjs to identify which build a failed test uses. The readiness report runs at the end. Its commercial blockers are independent of the local test results.

For the [account service candidate and protected backups](PRODUCTION-PREPARATION.md), start at server/account-entry.mjs. Compare the injected mail relay in server/account-server.mjs with the local adapter in server/api.mjs. Both use accountService in server/accounts.mjs. The isolated service does not import the local simulator. For a failed permissions test, compare server/postgres/account-grants.sql with the queries in accountService.

To trace an expiry preview, follow review() in src/app/features/dashboard/order-panel.ts through POST /api/orders/preview into updateOrder in server/checkout.mjs. The preview uses the current activity revision to calculate a projected expiry. Only the confirmed request writes a change. checkEditing in server/hosting.mjs enforces the original deadline for draft edits and changed publications.

For [recovery records](MILESTONE-03.md#recovery-journal), trace `captureFixtureChanges` into `recordBatch` in server/postgres/recovery-journal.mjs. The source transaction writes both changes and a checkpoint. A separate process verifies the export against the dump before replay. A missing final change can leave sequence numbers apparently contiguous, so compare the checkpoint count and checksum as well.

For [simulated hosting](PUBLISHING-AND-RENEWALS.md#local-hosting-clock), follow the checkout snapshot in server/checkout.mjs into [hostingWindow](../server/hosting.mjs). Both the guest route and publication checks use the same calculation. For a delayed release, trace `job.due` from `activateDue` through `mayPublish` in server/publishing.mjs. Compare the order activity recorded by that time with the full history in `hostingExpired`. Run `node --test server/api.test.mjs` for SQLite or `npm.cmd run test:postgres` for a disposable PostgreSQL rehearsal. The test changes the clock without updating release records.

Follow `POST /api/code` through `authenticate` in server/accounts.mjs to server/local-auth.mjs. The [verification service](../server/verification-codes.mjs) sends the address, purpose, challenge ID, code and expiry to a server-selected delivery function. The local adapter saves only the code, purpose and expiry under a hashed filename. The browser receives only the challenge ID. Run `npm.cmd run test:runtime` to exercise the service with an in-memory mailbox.

The second restore in `test:postgres` starts another temporary loopback cluster. Follow `seedScheduledCopies` and `restartScheduler` in server/postgres/rehearse.mjs. Only the interrupted [scheduler child](../server/postgres/restored-clock.mjs) should exit with code 73. It exits between the activation callback and the commit in server/postgres/store.mts. The parent checks rollback and holds the invitation lock until two other workers are waiting. Each worker observes its own session cleanup query to detect completion. If the overlap check times out, compare the activity query with the event lock statement in `activateDue`. See [fresh cluster recovery](team/2026-12-19-Raghav-21-fresh-cluster.md) for the deleted draft and retry checks.

Run `npm.cmd run test:postgres` for the [fictional recovery check](MILESTONE-03.md#december-19-recovery-check). Follow `captureFixtureChanges` and `verifyFixtureReplay` in [recovery-conflicts.mjs](../server/postgres/recovery-conflicts.mjs). A conflict on the second invitation rolls back to the savepoint before the first deletion. Check the owner, revision, queue, retry and publication history before drawing conclusions from a missing queue entry. If restricted access fails after restore, compare the grants in `grantApplicationAccess` with the checks in `verifyRestoredAccess` in server/postgres/rehearse.mjs.

In the `lost-ack` child, follow the transaction wrapper in server/postgres/restored-clock.mjs. The scheduler logs a warning after a successful commit because this child deliberately withholds the result. Check the independent `evidence()` query in `restartScheduler` and its comparison after the `after-loss` child. The warning alone cannot establish whether the release committed.

For [database reconnection](MILESTONE-03.md#temporary-postgresql-outage), follow `rehearseOutage` into [the worker](../server/postgres/outage-clock.mjs). The parent starts the temporary database on `startup-refused`, stops it on `ready` and starts it again on `refused`. The worker stays running. If startup fails, inspect the schema query in server/postgres/store.mts. Run `npm.cmd run test:runtime` to check retry limits and immediate rejection of invalid credentials and incompatible schemas.

For a [lost commit response](MILESTONE-03.md#lost-commit-response), follow `checkLostCommit` in the same worker. It deliberately closes the test driver's socket after a second connection sees the guest copy. Expect a scheduler warning. If upgrading pg, check that the test still pauses the intended socket and observes the original driver error.

Follow AccountComponent.submit() in src/app/features/authentication/account.ts for checkout, pending draft and administrator routing. The [regression report](team/2026-12-19-Raghav-21-regression.md) explains how test:journey isolates the browser build from beta:local.

For [interrupted checkout](MILESTONE-21.md#interrupted-checkout), follow restorePending(), remember() and confirm() in src/app/features/checkout/checkout.ts. The server checks the authenticated owner and saved purchase in server/checkout.mjs. See src/app/checkout.spec.ts for account and selection boundaries and buy() in tools/browser-journey.test.mjs for the browser reload.

For interrupted private saves, follow writeDraft() in src/app/features/editor/editor.ts and the [recovery tests](team/2026-12-19-Raghav-21-save-recovery.md). On an uncertain result the next private save checks the account's saved events. A matching draft can supply the current revision. The API still checks the revision of every write. Live publication, deletion and creation of a new invitation use separate paths.

Run `npm.cmd run check:readiness` to see runtime checks and separate rights counts. Follow rightsSummary() in tools/check-readiness.mjs. Run `npm.cmd run rights:template` for the blank worksheet and review form described in the [rights guide](../rights/README.md). Review the current fingerprint after changing source, the register or bundled font licenses.

If login reports “No current local code”, follow the [beta terminal guidance](team/2026-12-19-Raghav-21-login-terminal.md). Run `node --test tools/beta-terminal.test.mjs` with a review build present to reproduce the directory mismatch and verify registration and login.

For the [asset audit](../rights/2026-12-19-asset-audit.md), start with asset-register.json. Follow sourceReviews() in tools/rights-staged.cjs and template() in tools/check-commercial.cjs. Both use brandReviewKey() for the site title in src/index.html. Run `npm.cmd run test:rights` to exercise the staged title check in a temporary repository, compare embedded scores and check inline SVG source coverage. Private permissions stay outside the repository.

Run `npm.cmd run test:journey` for the [authenticated Chrome walkthrough](MILESTONE-20.md#authenticated-chrome-walkthrough). Follow account(), buy(), checkOrders() and reviewer() in tools/browser-journey.test.mjs. The worker uses tools/beta-server.mjs and the local API. For a checkNames() failure, inspect the reported screen in Chrome's Accessibility panel and check label associations and duplicate IDs. A timeout during Emulation.setEmulatedMedia happens during profile setup. Check browser permissions before debugging the application.

For [template checks](TEMPLATE-SYSTEM.md#current-local-formats), trace resetPreview() in src/app/features/editor/editor.ts and the scene binding in editor.html. The guest tests in src/app/template-engine.spec.ts use the whole library. For video seeking, compare tools/beta-server.mjs with checkMediaSeeking() in tools/beta-check.mjs.

For [keyboard checks](TESTING-STRATEGY.md#keyboard-checks), trace removeComparison() in features/templates/catalogue.ts, reply() in shared/experience/details.ts and navigateTabs() in features/dashboard/operations.ts under src/app. The matching tests live in market.spec.ts, template-engine.spec.ts and operations.spec.ts.

For catalogue filtering, follow groupsFor(), selected() and formats() in src/app/features/templates/catalogue.ts. Compare the destination query with the results in src/app/market.spec.ts. The [website audit](team/2026-12-19-Raghav-21-website-audit.md) records the browser reproduction and verification limits.

For the admin view, start at the Settlements case in src/app/features/dashboard/operations.html. The component and tools/demo-settlement.mjs both call settlementDemo() in src/app/core/settlements.ts. The beta uses tools/test-settlement.mjs to parse statement rows for that same calculator. Run the [admin walkthrough](MILESTONE-21.md#fictional-settlements) with a fictional administrator.

Run `npm.cmd run demo:settlement` for the [fictional settlement walkthrough](MILESTONE-21.md#fictional-settlements). Follow the inputs in tools/demo-settlement.mjs through settlements() in tools/test-settlement.mjs. The shared parseStatement() validates the same INR format used by admin reconciliation. The beta checks the original payment IDs again after restore.

Follow the [gateway rehearsal](MILESTONE-21.md#payment-gateway-rehearsal) from tools/test-gateway.mjs through tools/beta-check.mjs to checkout and reconciliation. In tools/beta-check.mjs, follow refund() through the two admin reviews, delayed gateway entry and restored credit note. See server/refunds.mjs for the studio approval rules. Run `npm.cmd run test:gateway` for the isolated tests and `npm.cmd run test:beta` for the complete local exercise.

For [local reconciliation](MILESTONE-21.md#local-reconciliation), trace the admin Reconcile tab from features/dashboard/reconciliation.ts to core/reconciliation.ts under src/app. The comparison reads GET /api/admin/transactions and keeps CSV content in browser memory.

Trace [simulated invoices](MILESTONE-21.md#simulated-invoices-and-credit-notes) from the shared dashboard order-document component to server/order-documents.mjs. The server validates ownership and uses the saved checkout amounts. The beta rehearsal verifies identical output after restore.

Follow the [Financials example](MILESTONE-21.md#financials-and-csv) from the order_pricing link in server/checkout.mjs through server/financials.mjs to the admin CSV download.

The [refund walkthrough](MILESTONE-21.md#catalogue-refund-simulation) uses one customer and two independent administrators. See server/refunds.mjs for transitions and server/transactions.mjs for completed returns.

Follow [transaction review and receipt checks](MILESTONE-21.md#transactions-and-simulated-receipts) to trace a simulated purchase from the customer order panel to the administrator dashboard.

For [simulated pricing](MILESTONE-21.md), follow the two-admin review or the disposable settings example through checkout, retry handling and saved order details.

For an isolated walkthrough of the built app, follow [Milestone 20](MILESTONE-20.md). For the optional disposable PostgreSQL development service, use [milestone 03](MILESTONE-03.md). The original walkthrough below describes the persistent SQLite path.

**Working with the other founder?** Use the [shared sync prompt](team/README.md) to check both branches and [open the storefront preview](review/storefront-review.html#a).

**Start here if you own, develop or maintain the studio.** The first part explains the business and the work ahead. The second part walks through the existing code. For a quick update after time away, open [current progress](DEVELOPMENT-PROGRESS.md).

See the [recovered homepage, dashboard and add-on inventories](PLANNING-INVENTORIES.md) for exact feature names and later changes.

## The project in one page

The studio sells a hosted invitation website for one celebration. A customer pays for a design and the features that come with it. Guests open a link to see the invitation and respond. The studio maintains the design, keeps the site available and supports the customer.

| Who | What they do in the planned product |
| --- | --- |
| Customer | Explore demos, compare up to three options, select extras, check out directly and manage each order separately |
| Guest | Open the link, check the schedule and venue, and confirm attendance when RSVP is available |
| Two studio partners | Manage templates, orders, sensitive changes, support and operating costs. Critical actions need independent approval |

**Standard** follows the live demo. **Premium** adds configurable design and interactive features. Both are paid in full before editing. Customers preview and publish without waiting for studio review. **Exclusive** is a private commission with a 50% advance, WhatsApp consultation, revisions and the balance due before assisted publication. See the [feature comparison](PACKAGES-AND-ADDONS.md).

### Follow one celebration from purchase to renewal

1. A customer selects a template. The order records the purchased version, package and extras. Another customer can choose the same design.
2. The customer adds their details in a private draft. They confirm publication or schedule it. Hosting begins when the full invitation first goes live.
3. Guests open the invitation link. If the customer changes the venue, guests keep seeing the published address until the customer confirms the update. Changing primary names or the main date requires studio review.
4. After the event, the customer can choose an eligible ending such as a thank-you page. Hosting can be extended, but the original editing window still expires.
5. After expiry, the customer can renew the archived invitation for interactive viewing. Renewal alone does not reopen editing. See [publishing and renewals](PUBLISHING-AND-RENEWALS.md).

### How the parts fit together

The storefront helps customers choose. The editor collects their details. The server checks who owns the invitation and what they can change. The database keeps records for each event. The guest page reads the published details. The [planned architecture](TECHNICAL-ARCHITECTURE.md) adds orders, scheduled work and separate published versions. The [project map](MASTER-BLUEPRINT.md) links all 15 planning areas.

### How to share context with another developer or AI assistant

Give a developer this page and [current progress](DEVELOPMENT-PROGRESS.md). For an assistant, start with [AGENTS.md](../AGENTS.md) at the project root. It directs the assistant to the plan, approved decisions and allowed work. Codebase Memory can help locate code and its callers in an indexed checkout. The Markdown files remain readable without the tool. If an assistant misses the instructions, use the [handoff prompt](DEVELOPMENT-PROGRESS.md#reusable-handoff-for-an-agent-without-automatic-discovery).

## Developer walkthrough

Imagine two couples choose the same wedding design. One changes the venue. How does the app know which guests should see the new address?

The **template ID** selects a design. The **event ID** identifies one saved invitation. The guest link uses the event ID. The couples can share a design while keeping separate details, links and RSVP responses.

This guide follows the code at Git revision `6495a0c`. You can read it in VS Code with **Ctrl+Shift+V** or open the docs folder on GitHub once pushed. You only need an editor to follow the code.

## Choose where to start

| Your question | Read first |
| --- | --- |
| What are we building and who pays for it? | [Project map](MASTER-BLUEPRINT.md), [business model](BUSINESS-MODEL.md) and [packages](PACKAGES-AND-ADDONS.md) |
| What can I try locally? | Follow the walkthrough below |
| What will customers, guests and studio staff do? | [Customer and guest journeys](CUSTOMER-WORKFLOW.md) and [admin workflow](ADMIN-WORKFLOW.md) |
| What has been approved? | [Decision log](DECISION-LOG.md) and [open decisions](FUTURE-FEATURES.md) |
| What should I work on next? | [Current status](DEVELOPMENT-PROGRESS.md) and [roadmap](DEVELOPMENT-ROADMAP.md) |

## What works today and what will change

| Area | Current editor | Approved direction |
| --- | --- | --- |
| Customer starts with | A design they can edit or download | A live demo, package and direct checkout for one hosted invitation |
| Saving | A signed-in owner saves an event. Updating a published event can change what guests see immediately | A private draft remains separate from the published version until confirmation |
| Sharing | The dashboard creates a link on the current host | Customers publish instantly or schedule a hosted link. Exclusive work includes studio assistance |
| Storage | Local Node service and SQLite | PostgreSQL, optimized media and renewal archives |

The [roadmap](DEVELOPMENT-ROADMAP.md) describes future work. An approved feature may have no screen, database table or API yet.

## Run the existing app on Windows

Open the project folder in VS Code. Use **Terminal → New Terminal** and check that the folder contains both `angular.json` and `server/dev.mjs`. Use a compatible Node 22.14+ release in the Node 22 line or Node 24.

```powershell
node --version
npm.cmd ci
npm.cmd start
```

Run `npm.cmd ci` for a fresh checkout or when a clean dependency install is needed. It replaces installed dependencies. For a configured checkout, just run `npm.cmd start`. Keep that terminal open. Stop with **Ctrl+C**.

Open [the local editor](http://127.0.0.1:4200/editor). Use fictional information. Keep the same hostname throughout sign-in and testing. A link beginning with `127.0.0.1` points to the device opening it. Sending that link to someone else's phone will not connect them to your computer.

```text
Browser on port 4200
  Angular displays the form and holds the current edits
       |
       | /api/... requests pass through the development proxy
       v
Node on port 4317
  Checks permissions and validates the submitted details
       |
       v
SQLite file on the computer running Node
  Stores saved events and guest replies
```

[The startup script](../server/dev.mjs) starts both services. [The proxy](../proxy.conf.json) forwards API calls. The [database setup](../server/database.mjs) normally stores data at `%LOCALAPPDATA%\InvitationStudio\studio.sqlite` on Windows. The `STUDIO_DATA` environment variable can override the directory. Changing Git branches can leave you using the same database.

## Follow one venue change through the code

**Try a read-only exercise first.** Enter “Garden Hall” in the venue field of a new invitation. Watch the preview, then look for `card.venue` in the editor form. Stop before saving if you only want to explore. The remaining steps explain what happens when you save and share a local test event.

| Step | What happens | Where to look in VS Code |
| --- | --- | --- |
| 1. Open the editor | Angular matches the page URL. On a new invitation, the editor selects the template and loads sample details. | [Routes](../src/app/app.routes.ts) and [editor logic](../src/app/features/editor/editor.ts) |
| 2. Type the venue | Angular's two-way binding keeps the input and `card.venue` in sync. Here, `card` means the invitation data in memory. | [Editor form](../src/app/features/editor/editor.html), search for `name="venue"` |
| 3. Save | The form calls `save()`. A signed-out user is directed to registration. For a signed-in user, the editor sends the card and publication state to `POST /api/events`. | [Editor logic](../src/app/features/editor/editor.ts) and [request helper](../src/app/core/studio.ts) |
| 4. Store the event | Node checks ownership for updates, validates the request and saves the invitation details as JSON in the event row. | [API](../server/site-routes.mjs), search for `INSERT INTO events`, then [table definitions](../server/database.mjs) |
| 5. Share | The dashboard sends the publication change with the required confirmations. The guest URL ends in `/i/<event-id>`. | [Dashboard](../src/app/features/dashboard/dashboard.ts), search for `link(item` |
| 6. Open as a guest | The guest page requests `GET /api/guest/<event-id>`. Only a published, unblocked event is returned. The guest sees the saved venue. | [Guest page](../src/app/features/invitation-preview/guest.ts) and [guest lookup](../server/site-routes.mjs) |
| 7. Respond | When RSVP is enabled, a guest can submit attendance to the same guest endpoint with POST. The response is stored in `replies` against that event ID. | [guest replies](../server/guests.mjs), search for `INSERT INTO replies` |

**Why the draft rule matters.** If guests see “Garden Hall” and the owner saves a replacement address through `POST /api/events/draft`, the guest page continues showing “Garden Hall” until the owner confirms publication. See [snapshot compatibility](DATABASE-PLAN.md#local-snapshot-compatibility) and [publishing rules](PUBLISHING-AND-RENEWALS.md).

## Debug a problem

In Chrome, press **F12**, open **Network**, select **Fetch/XHR** and repeat the action. Inspect the request method, URL, status and response. Keep personal details, cookies and tokens out of screenshots and issue reports.

| Symptom | First check |
| --- | --- |
| Pages open but saving fails | Confirm both services started via `npm.cmd start`. If Angular is already running on 4200 and the API on 4317 is offline, run `npm.cmd start -- --api-only` and refresh. |
| No current local code | Request a new code after a restart, resend or failed sign-in. Use the latest **Copy command**. For 4200, match the API's `STUDIO_AUTH_DIR` in a second terminal. For a temporary beta, paste into its running terminal. See [local accounts](../README.md#local-accounts). |
| Save returns 401 | Check the signed-in session and whether you switched between localhost and 127.0.0.1. |
| Preview shows a new venue but the guest page still shows the old one | Check the save response, then compare the saved event ID with the guest URL. Inspect the guest GET response before changing rendering code. |
| Guest page returns 404 | Check the event ID, publication state and any administrative block. A private invitation is intentionally unavailable. |

## Before changing a feature

Read the relevant [business decision](DECISION-LOG.md) and [current scope](DEVELOPMENT-PROGRESS.md). Write down what a customer does, what a guest should see and one failure case. Trace the matching screen, API and stored data. For example, when changing venue handling, verify that a second invitation using the same template remains unchanged.

Use the scripts defined in [package.json](../package.json) when verifying authorized changes.

| Command | What it covers |
| --- | --- |
| `npm.cmd test` | Angular tests, including [application tests](../src/app/app.spec.ts) |
| `npm.cmd run test:rights` | Rights tooling and [server API tests](../server/api.test.mjs) |
| `npm.cmd run build:review` | Local review build with license, asset and distribution checks |

For the planned system, see [architecture](TECHNICAL-ARCHITECTURE.md), [data model](DATABASE-PLAN.md) and [acceptance scenarios](TESTING-STRATEGY.md). Record what you changed, how you checked it and what remains in [progress](DEVELOPMENT-PROGRESS.md). Commercial release still requires [rights clearance](COPYRIGHT-AND-RIGHTS.md).

## Keep the handbook current

Update the relevant pages alongside the change. A developer returning after a month should be able to tell what works today, why it changed and how to verify it.

| When you change… | Update… |
| --- | --- |
| How someone runs or uses the app | [Setup](../README.md), this walkthrough and the affected example |
| A business rule | [Decision log](DECISION-LOG.md), the relevant workflow and its [test scenario](TESTING-STRATEGY.md) |
| Storage, routes or integration behavior | [Architecture](TECHNICAL-ARCHITECTURE.md), [data model](DATABASE-PLAN.md) and any affected privacy or cost assumptions |
| A design or asset | [Design review](DESIGN-GUIDELINES.md), [rights records](COPYRIGHT-AND-RIGHTS.md) and affected examples |
| A milestone or blocker | [Progress](DEVELOPMENT-PROGRESS.md), supporting checks and the next action |

For example, when private drafts are implemented, update the venue walkthrough with the steps for saving and publishing separately. Record whether a guest still saw the old address before confirmation. Until that check runs, describe the expected outcome as planned.
