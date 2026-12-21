# Raghav - December 19, 2026 - Post-backup conflicts

Started on Raghav at dc188f4 with existing milestone 21 work intact. Raghav asked to continue after offline startup and commit recovery. Extended the fictional F7 recovery rehearsal for a deletion and a scheduled release cancellation.

Added server/postgres/recovery-conflicts.mjs and updated server/postgres/rehearse.mjs and server/postgres/restored-clock.mjs. Updated the walkthrough, milestone 03, database plan, testing strategy, progress and team index. Only the isolated rehearsal changed. Replay accepts exact before or after states and rolls back the batch for any other state. The application login remains absent during the conflict trials.

npm.cmd run test:postgres passed both restores, all seven conflicts, partial and repeated replay, scheduler recovery, outage checks and 25 API tests. The cancelled invitation remained private with one cancellation notice. The Node module detection warning remains. No preview restart. Use npm.cmd run beta:local for a disposable preview.

The test keeps change records in memory and discards deliberate test divergences. Real conflicts still need review. The backend owner can next rehearse durable change recording outside the backup and detection of missing entries. No live data, external providers, deployment or Git staging.
