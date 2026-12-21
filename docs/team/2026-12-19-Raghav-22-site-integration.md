# Raghav - December 19, 2026 - Local site integration

Started on Raghav at dc188f4 with extensive uncommitted work. Raghav requested faster completion toward launch while reserving all real connections for launch. Milestone 21 still has commercial decisions outstanding. This work covers offline preparation for milestone 22.

## Implementation

Server changes include server/site-server.mjs, site-routes.mjs, site-store.mjs, api.mjs, exclusive.mjs, guests.mjs, operations.mjs and publishing.mjs. The site factory accepts separate account and application pools. Scheduled publication runs on the application pool and session cleanup uses the account pool. The local simulator remains behind its runtime guard. The new server accepts an order reader. Simulated writes, pricing, refunds and payment routes stay outside the combined listener.

Updated server/accounts.mjs, account-server.mjs, authenticator.mjs, local-auth.mjs and shared-codes.mjs. Privileged login needs the database role flag, a separately enrolled key, password and email verification. A transaction records the accepted authenticator period to prevent reuse across workers. The ordinary account entry point retains its customer-only configuration.

Updated server/postgres/account-grants.sql, site-grants.sql and rehearse.mjs. The disposable studio_site role cannot read password hashes, session tokens, verification state or private history. The account role cannot read invitation content. The browser test uses SQLite and a fictional staff member provisioned only inside its temporary database.

Tests and tools include server/api.test.mjs, server/runtime.test.mjs, tools/account-journey.mjs, beta-server.mjs, browser-journey.test.mjs and check-readiness.mjs. Updated both READMEs, the production guide, database, security, administrator and testing pages, roadmap, decisions, progress and team index.

## Verification and remaining work

The first combined run passed before the database split. During the split the restore rehearsal exposed a startup dependency on the local database. Explicit database binding now covers both requests and scheduler ticks. Corrected the guest and administrator fixture naming collision and bound the direct retry test to its store. Reruns passed 39 SQLite API and rights tests and 29 PostgreSQL API tests, including restart, rollback and privilege checks.

The final npm.cmd run test:local completed with exit code 0. All 12 stages passed, including 6 journal and runner tests, 39 SQLite API and rights tests, 29 PostgreSQL API tests, 132 Angular tests, 8 gateway and 6 settlement tests, review build, beta recovery, terminal, both Chrome journeys, runtime and rights inventory. Local first contentful paint was 832 ms. The Node module detection warning remains. Local link checks and git diff --check passed.

Commercial checks remain blocked. The working asset-register.json differs from the index. No private evidence was configured. The inventory listed 41 unverified assets and 63 unverified reviews. No rights decisions were made.

The [launch guide](../PRODUCTION-PREPARATION.md#work-that-can-proceed-before-connections) lists next owners. Engineering still needs approved commercial rules, paid order and hosting enforcement and operational recovery. The founders retain commercial decisions and final design approval. Yogesh retains physical device and accessibility review. Manual check 50 remains distinct from automated refund coverage.

No persistent preview was started. Use npm.cmd run beta:local for the disposable simulator. The new integrated server has no public launcher. No real data, mail, domain, deployment, payment provider or external connection was used. No files staged, committed or pushed.
