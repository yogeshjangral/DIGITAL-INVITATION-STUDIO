# Digital Invitation Studio — project handbook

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
| 4. Store the event | Node checks ownership for updates, validates the request and saves the invitation details as JSON in the event row. | [API](../server/api.mjs), search for `INSERT INTO events`, then [table definitions](../server/database.mjs) |
| 5. Share | The dashboard sends the publication change with the required confirmations. The guest URL ends in `/i/<event-id>`. | [Dashboard](../src/app/features/dashboard/dashboard.ts), search for `link(item` |
| 6. Open as a guest | The guest page requests `GET /api/guest/<event-id>`. Only a published, unblocked event is returned. The guest sees the saved venue. | [Guest page](../src/app/features/invitation-preview/guest.ts) and [guest lookup](../server/api.mjs) |
| 7. Respond | When RSVP is enabled, a guest can submit attendance to the same guest endpoint with POST. The response is stored in `replies` against that event ID. | [API](../server/api.mjs), search for `INSERT INTO replies` |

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
