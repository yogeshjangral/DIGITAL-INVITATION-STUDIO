# Raghav - December 19, 2026 - Local hosting expiry

Started on Raghav at dc188f4 with existing milestone 21 changes intact. Raghav asked to resume the prior chat. The verification delivery handoff identified hosting expiry as the next backend task. The final design review remains deferred.

Added server/hosting.mjs and updated server/checkout.mjs, server/api.mjs, server/publishing.mjs and server/api.test.mjs. Updated the walkthrough, publishing guide, progress and team index. The fictional base duration is opt-in and stays in each new checkout snapshot. First publication starts the clock. Expiry blocks guest access and new releases while preserving data for renewal. See [local hosting clock](../PUBLISHING-AND-RENEWALS.md#local-hosting-clock).

All 19 tests passed on each of SQLite and PostgreSQL. Both recovery rehearsals passed. PostgreSQL rejected an initial test fixture that attempted to change release history. The revised test uses a temporary clock and keeps grants unchanged. The existing Node module detection warning remains.

No preview restart. Use npm.cmd run beta:local for a disposable preview. No provider connection, deployment, staging or commercial decision. The backend owner can continue with scheduled expiry and private renewal integration coverage. The founders still need to choose commercial durations and editing rules.
