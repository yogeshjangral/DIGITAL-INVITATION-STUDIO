# Raghav - December 19, 2026 - PostgreSQL recovery

Started on Raghav at dc188f4 with existing milestone 21 work intact. Raghav requested continuation with the design audit deferred. This session covered local database preparation using fictional records only.

Updated server/postgres/rehearse.mjs to narrow application writes, omit sessions from the dump, compare all other tables and views and verify signup, moderation and permissions as the restored application login. Updated milestone 03, the database plan, developer walkthrough, progress and team index.

Run npm.cmd run test:postgres to repeat. Recovery checks passed along with 17 PostgreSQL API tests, 17 SQLite API tests and five runtime tests. Node reported the existing module detection warning. No UI changes or preview restart. Use npm.cmd run start:postgres for a fresh temporary preview on port 4201.

Readiness remains blocked with 41 files and 63 reviews unverified and no production API launcher. The next backend owner should test recovery into a fresh cluster with separately provisioned roles and reconcile deletions before enabling background work. No production migration, provider connection, staging or deployment.
