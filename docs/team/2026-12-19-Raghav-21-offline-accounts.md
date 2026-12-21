# Raghav - December 19, 2026 - Offline account integration

Started on Raghav at dc188f4 with existing uncommitted work. Raghav requested one combined local pass and reserved email providers, Razorpay, domain and every real connection for launch. No external setup, deployment, staging, commit or push. Existing payment approval and final design review boundaries remain.

Updated server/account-entry.mjs, account-server.mjs, accounts.mjs, shared-codes.mjs and postgres/account-grants.sql under server. The account worker uses a separate key and restricted shared verification table. The customer route rehearsal in server/api.mjs is wired only by server/api.test.mjs. The account launcher still serves accounts alone. The local site keeps its terminal mailbox.

Updated server/runtime.test.mjs and tools/check-readiness.mjs, test-local.mjs and local-batch.test.mjs. Batch children discard inherited provider and database settings. Updated the developer walkthrough, production preparation, database, security, testing, roadmap, decisions, progress and team index.

All 12 stages of npm.cmd run test:local passed. Journal and runner had 6 tests, SQLite API and rights 37, PostgreSQL API 27, Angular 132, fictional gateway 8, settlement 6, beta terminal 1 and Chrome journey 1. Local Chrome first contentful paint was 744 ms. Runtime checks, builds, beta recovery and rights inventory ran successfully. The existing Node module detection warning remains.

Two listeners shared one database in the same Node test process. Checks included simultaneous redemption, five invalid attempts, failed resend, cancellation while delivering, quotas, draft privacy, acceptance, guest RSVP and revoked cookies after recovery and logout. PostgreSQL also enforced role separation. The test does not reproduce a hosted proxy, independent machines or a real mail service.

Commercial verification stopped on a Git index mismatch with the media or register. Evidence was unconfigured with 41 unverified files and 63 unverified reviews. No clearance was granted. The founders retain rights, terms and release decisions. Yogesh has physical device, accessibility and manual acceptance checks. Engineering still needs reviewed production routing, admin access and operational recovery before live use.

No persistent preview was restarted. Use npm.cmd run beta:local for disposable review. See the [launch checklist](../PRODUCTION-PREPARATION.md#launch-boundary) before changing deployment settings. Keep private test records and secrets outside shared notes.
