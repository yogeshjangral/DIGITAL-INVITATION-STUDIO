# Raghav - December 19, 2026 - Temporary PostgreSQL outage

Started on Raghav at dc188f4 with existing milestone 21 work intact. Raghav requested continuation after the lost confirmation rehearsal. Added an idle pool error listener in server/postgres/store.mts so a disconnected idle client does not take down the worker. No automatic replay of customer writes was added.

Updated server/postgres/cluster.mjs and server/postgres/rehearse.mjs and added server/postgres/outage-clock.mjs. The parent stopped only the second disposable PostgreSQL cluster after the scheduler's first tick. The child advanced its clock to the fictional publication time and reported a refused queue query. After the database restarted, that worker reconnected and published once. The private draft, consent, one notice, empty retry list and previously failed job all matched expectations.

npm.cmd run test:postgres passed both restores, scheduler recovery and 25 API tests. The combined SQLite API, runtime and verification delivery run passed 35 tests. Syntax checks passed. The existing Node module detection warning remains. Updated the developer walkthrough, milestone 03, database plan, testing strategy, progress and team index.

No preview restart. Use npm.cmd run beta:local for a separate disposable preview. No live records, external providers, deployment or staging. The backend owner can next test database unavailability at startup. Connection loss during commit and durable post-backup change tracking remain open.
