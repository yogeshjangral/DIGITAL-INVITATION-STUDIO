# Raghav - December 19, 2026 - Offline fulfillment

Started on Raghav at dc188f4 with existing local changes. Raghav requested completion of remaining offline work, skipping design. Stayed within existing layouts and kept real services disconnected.

## Implementation

Added server/fulfillment.mjs, server/hosting-policy.mjs, server/postgres/fulfillment-grants.sql, tools/check-policy.mjs and docs/hosting-policy.example.json. Updated the hosting schema, transaction helpers, PostgreSQL rehearsal, account and order responses, site routes, local fixtures, readiness settings and package scripts. The private worker checks the server-priced reservation, owner, payment reference, terms, currency, time window and amount. Receipt and hosting writes commit together. Reconciliation is read-only. The worker has no HTTP endpoint. All records used in tests were fictional.

Updated src/app/core/checkout.ts and invitations.ts, checkout, dashboard and operations components and templates. The integrated checkout is closed. Simulator controls remain on the ordinary beta. The integrated dashboard excludes inaccessible invitations from Live and hides their share links. The integrated staff view keeps Overview, Orders, Approvals and Audit.

Updated server/api.test.mjs, server/runtime.test.mjs, tools/browser-journey.test.mjs, Angular checkout and dashboard tests, both READMEs and the developer, database, security, workflow, milestone, production, testing, progress and decision guides.

## Verification

The first combined run exposed nine checkout preview failures. Moving the loading check to the purchase controls preserved the artwork while waiting for availability. All 134 Angular tests then passed. The final npm.cmd run test:local passed all 12 stages with exit code 0, including 43 SQLite API and rights tests, 33 PostgreSQL API tests, 134 Angular tests, 8 fictional gateway tests, 6 settlement tests, both Chrome journeys, beta recovery, runtime and rights inventory. The existing Node module warning remains.

The blank policy was rejected as intended. The rights check still lists 41 unverified assets and 63 unverified reviews. Private evidence is unconfigured. The commercial gate stops on the Git index difference affecting the asset register. No rights approvals were recorded.

## Handoff

No persistent preview restart. Use npm.cmd run beta:local for the disposable simulator. The [worker guide](../PRODUCTION-PREPARATION.md#offline-fulfillment-and-reconciliation) and [blank worksheet](../hosting-policy.example.json) cover the current assumptions. The founders own commercial terms, refunds, invoicing, retention and rights evidence. Yogesh retains device and accessibility checks. Engineering still needs independent provider authentication, deployment review, operational recovery and real transaction verification at launch. No payment, email, hosting or domain connection, staging, commit or push.
