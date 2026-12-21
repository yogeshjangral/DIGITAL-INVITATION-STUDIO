# Raghav - December 19, 2026 - Offline startup and commit response loss

Started on Raghav at dc188f4 with existing milestone 21 work intact. Raghav requested continuation after the database outage rehearsal. Updated server/postgres/store.mts, server/postgres/rehearse.mjs, server/postgres/outage-clock.mjs and server/runtime.test.mjs. Updated the walkthrough, database plan, milestone 03, testing strategy, progress and team index.

Chose five total attempts for transient schema reads during local startup. Credential and incompatible schema failures stop immediately. The transaction adapter handles errors on checked-out clients, discards broken connections and preserves the original error without replaying writes.

The worker started with the disposable cluster offline and recovered after two retries. A later publication committed while socket reads were paused. After another connection saw the release, the test closed the first socket. One release, matching consent and one notification remained. A fresh transaction succeeded. This covers a lost response after commit. It does not cover a database crash during commit.

npm.cmd run test:postgres passed both restore exercises and 25 API tests. The combined SQLite API, runtime and verification run passed all 36 tests. Node syntax checks passed. The existing module detection warning remains. No preview restart. Use npm.cmd run beta:local for a separate disposable preview. No external providers, live records, deployment or staging.

The backend owner can next test conflicting post-backup changes before scheduler restart. Durable change tracking outside the backup remains open.
