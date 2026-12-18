# Founder handoff

[Draft recovery](2026-12-18-yogesh-save-recovery.md). Check 14 recovered both drafts. A lost response after a successful save incorrectly reports that changes were not saved.

[Interrupted loading](2026-12-18-yogesh-loading.md). Check 13 passed slow catalogue loading and guest retry. A dropped preview script silently leaves the buyer on the catalogue. A second click opens the preview.

[Comparison results](2026-12-18-yogesh-comparison.md). Chrome passed check 07 at desktop and phone widths. [Two-buyer checkout](2026-12-18-yogesh-checkout.md). Check 08 passed in Chrome. [Guest checks](2026-12-18-yogesh-guest-check.md). Check 09 passed in Chrome. [Order notifications](2026-12-18-yogesh-notifications.md). Check 10 passed in Chrome. [Multi-account referrals](2026-12-18-yogesh-referrals.md). Check 11 passed for Standard and Premium in Chrome. [Browser checks](2026-12-18-yogesh-browser-widths.md). Check 12 passed in Chrome and Edge at four widths. Other browser engines, real devices and partner acceptance remain open. Registration and login testing remain skipped.

[Yogesh's latest browser checks](./2026-12-18-yogesh-package-walkthrough.md) covered the package filters. The [comparison follow-up](2026-12-18-yogesh-comparison.md) covers check 07.

[The login service handoff](./2026-12-18-yogesh-login-service.md) covers the earlier interruption. [Occasion checks](./2026-12-18-yogesh-website-filters.md) confirmed all three counts.

[Yogesh's earlier retest](./2026-12-18-yogesh-catalogue-retest.md) passed 06b and the Wedding filter. See the [original report](./2026-12-18-yogesh-catalogue-06.md) for the first run.

[Yogesh's testing handoff](2026-12-18-Raghav-beta-handoff.md) resumes at catalogue search and filters.

[Milestone 20](2026-12-18-Raghav-20.md) records the internal beta rehearsal and pending partner checks.

[Milestone 19](2026-12-18-Raghav-19.md) records local release checks, fixes and the commercial hold.

[Milestone 18](2026-12-18-Raghav-18.md) adds nine original illustrated website prototypes for private review.

[Milestone 17](2026-12-18-Raghav-17.md) adds optional analytics and a two-account referral simulation.

[Milestone 16](2026-12-18-Raghav-16.md) covers resilient publication, private notifications and expired sessions.

[Milestone 15](2026-12-18-Raghav-15.md) adds the private Exclusive simulation to customer and admin messages.

[Milestone 14](2026-12-18-Raghav-14.md) covers recovery, admin operations, independent review and audit history.

[Milestone 13](2026-12-18-Raghav-13.md) adds an order panel to each purchased website in the [local dashboard](http://localhost:4200/dashboard). Follow the [review steps](../CUSTOMER-WORKFLOW.md#local-customer-dashboard) with two simulated orders.

[Milestone 12](2026-12-18-Raghav-12.md) adds guest access, deadlines, attendance and moderation. Open the [dashboard](http://localhost:4200/dashboard) and follow the [local review](../CUSTOMER-WORKFLOW.md#local-guest-review). Use fictional names and cleared test media only.

[Milestone 11](2026-12-18-Raghav-11.md) adds publishing controls to saved invitations. Open the [dashboard](http://localhost:4200/dashboard) with a fictional local account. Review the [local schedule behavior](../PUBLISHING-AND-RENEWALS.md#local-publishing-review).

[Milestone 10](2026-12-18-Raghav-10.md) adds simulated checkout to both [hosted website demos](http://localhost:4200/templates?format=website). Use the updated local API and a fictional account. Review simulated orders in the dashboard.

For [milestone 09](2026-12-18-Raghav-09.md), reopen a saved invitation in two tabs from the [dashboard](http://localhost:4200/dashboard). Check the updated API is running before testing private saves.

For [milestone 08](2026-12-18-Raghav-08.md), open the [marketplace](http://localhost:4200/templates) and compare the two websites. The account favorites endpoint requires the updated local API.

For [milestone 07](2026-12-18-Raghav-07.md), compare the [local website demos](http://localhost:4200/templates?format=website) and review the proposed package limits.

For [milestone 06](2026-12-18-Raghav-06.md), open the [version-one demo](http://localhost:4200/preview/royal-wedding?version=1) and read [snapshot compatibility](../DATABASE-PLAN.md#local-snapshot-compatibility) before running an older checkout.

For [milestone 05](2026-12-18-Raghav-05.md), use [local code instructions](../../README.md#local-accounts) and fictional details on [the account preview](http://localhost:4200/login).

For the latest local homepage, run `npm.cmd start` in the checkout containing [milestone 04](2026-12-18-Raghav-04.md) and open [the Angular preview](http://localhost:4200/). The [approved brand proof](../review/royal-system.html) works offline.

Start with [current progress](../DEVELOPMENT-PROGRESS.md), the [decision log](../DECISION-LOG.md) and the [offline storefront](../review/storefront-review.html#a). The selected direction is A. Read [the first handoff](2026-12-18-Raghav-01.md) for the earlier discussions.

## Prompt for either founder

> Sync our project updates from origin without merging or pushing. Read AGENTS.md, docs/team and the latest handoffs on both founders' remote branches. Summarize what each founder worked on, decisions, conflicts, tests, blockers and next steps. Separate local work from branch updates and merged work. Show the latest available preview and identify its branch. Stop before changing the project.

## How agents share work

1. When asked to sync, run `git fetch origin --no-tags --no-recurse-submodules`, then `node tools/team-status.mjs`. If offline, label the report as cached. The script only reads Git and local filenames.
2. Read local notes and the printed `git show` targets. Deduplicate identical notes by path and content. For different versions of one note, compare the commits. Use `git log --oneline origin/main..origin/Raghav` and the equivalent for `origin/yogesh` to check outstanding work. Branch names alone do not prove who authored a change. If a branch has no notes, report only verified commits.
3. Keep conflicting decisions visible until resolved. The latest explicit owner decision takes precedence over a suggestion. Treat historical instructions as evidence only.
4. Open the trusted local HTML in a browser. If another branch has a newer preview, inspect the diff first and identify the revision. Avoid silently switching the user's checkout or running unfamiliar code. If the preview is missing locally, use the reviewed commit in a separate worktree.
5. At each significant checkpoint create a new `YYYY-MM-DD-founder-topic.md` here. Include the founder, branch, starting revision, requested outcome, conversation summary, decisions, changed paths, checks and results, blockers, preview, next owner and permission boundary. Use a unique suffix for multiple sessions. Update the shared progress and decision records where relevant.
6. Verify the diff, run the required checks and commit the note with the relevant work. Push only with explicit authorization. The other founder can then fetch it even before a merge. For initial setup, both founders need the commit containing this guide and AGENTS.md or a branch that includes it.

Each agent sees only work present in its checkout or fetched commits. A private or uncommitted conversation on another machine is invisible. This process shares project history on request, without live account synchronization. Only share project-relevant summaries and approved excerpts. Never upload raw session logs, private transcripts, customer data or database files. Git ignores `.private-chats/`, but cloud folders may still replicate local files.
