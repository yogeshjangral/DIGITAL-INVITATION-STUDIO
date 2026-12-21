# Raghav - December 19, 2026 - Production preparation batch

Started on Raghav at dc188f4 with the existing local milestone 21 work intact. Raghav asked to proceed with the combined production-preparation plan. Work remained local. The final design audit is deferred. Local Codex advised on separate date labels, accessible reminders and preserving the existing order panel.

The [operator guide](../PRODUCTION-PREPARATION.md) covers server/account-entry.mjs, account-server.mjs, accounts.mjs and verification-codes.mjs. The isolated listener handles customer accounts only. Local login still uses terminal codes. Tests exercised a simulated relay, session revocation, origin rejection, IP quotas and a stalled resend. A provider and hosted environment are still required for real delivery tests.

Added server/postgres/protected-backup.mjs, account-grants.sql and change-history.sql. Updated store.mts and rehearse.mjs. Both restores used an encrypted snapshot with disposable keys. The rehearsal rejected the wrong key and a modified archive. A follow-up PostgreSQL run tested the restricted account role and transactional history on the API database. No persistent database was touched. Protected off-site storage and full change replay remain open.

Updated server/api.mjs, checkout.mjs, hosting.mjs, publishing.mjs, src/app/core/checkout.ts and the dashboard and order panel. Configurable test days control editing and reminders. Previewing a renewal does not purchase it. Extensions and lifetime upgrades preserve the cutoff. Unpublishing, deletion and restoring the unchanged release remain possible.

Updated package.json, tools/check-readiness.mjs, API, runtime, verification and dashboard tests, the root README, developer walkthrough, production guide, testing, database, security, rights, customer, publishing, roadmap, decisions, progress and team index.

All 12 stages of npm.cmd run test:local passed. The journal and runner had 5 tests, SQLite API and rights 37, PostgreSQL API 27, Angular 132, gateway 8, settlement 6, beta terminal 1 and Chrome journey 1. Review and journey builds checked 644 dependency records and 41 asset hashes. The local Chrome home first contentful paint was 800 ms in this run. Following the grants and migration changes, all 27 PostgreSQL API tests and 41 combined SQLite API, runtime and verification tests passed. The Node module detection warning remains.

The commercial gate stays blocked. All 27 distinct source paths exist, but rights:status reported 41 unverified files. Readiness counted 63 unverified reviews and no configured evidence directory. The working asset register differs from the Git index. No approvals were recorded. Physical devices, screen readers, partner acceptance and hosted testing remain open.

No persistent preview restart. Use npm.cmd run beta:local for a disposable preview. No real mail, provider connection, Razorpay, deployment, staging, commit or push. The backend owner can continue with shared challenge storage and full API integration. Founders retain provider, commercial, asset and launch decisions.
