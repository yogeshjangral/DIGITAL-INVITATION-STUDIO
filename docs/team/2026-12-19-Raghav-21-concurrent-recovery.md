# Raghav - December 19, 2026 - Interrupted and concurrent recovery

Started on Raghav at dc188f4 with existing milestone 21 changes intact. Raghav requested continuation after the sequential scheduler rehearsal. Extended server/postgres/rehearse.mjs and server/postgres/restored-clock.mjs using only the fictional fresh cluster. Updated the walkthrough, milestone 03, testing strategy, progress and team index.

The first child exited after writing a publication and before commit. The parent verified rollback, preserved draft and retry state, then held the event lock until PostgreSQL showed two waiting workers. After both workers and a final restart there was one matching release, acceptance and publication notification. The damaged job generated one failure notice. The future job stayed queued and the deleted draft stayed absent.

npm.cmd run test:postgres passed both recovery checks and all 25 API tests. The Node module detection warning remains. No application changes or preview restart. Use npm.cmd run beta:local for a disposable preview. No live data, deployment, external providers or Git staging.

The backend owner can next test loss of the commit acknowledgement. Database outages, durable post-backup change tracking and conflict handling remain open.
