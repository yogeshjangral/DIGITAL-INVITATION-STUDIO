# Raghav - December 19, 2026 - Restored scheduler

Started on Raghav at dc188f4 with existing milestone 21 work intact. Raghav requested continuation after scheduled expiry and private renewal. This session extended the local PostgreSQL recovery rehearsal using fictional records.

Updated server/postgres/rehearse.mjs and added server/postgres/restored-clock.mjs. After deletion replay, row comparison and access checks, the fresh cluster runs the real scheduler startup tick in two successive processes. Both use the restricted application login. Updated the walkthrough, milestone 03, database plan, testing strategy, progress and team index.

Node syntax checks passed. npm.cmd run test:postgres passed both restores and all 25 API tests. The eligible retry produced one release, matching consent and one publication notice. The later private changes stayed private. A damaged copy failed once, a future copy remained queued and the deleted draft stayed absent. Node still warns about module detection.

No preview restart or application behavior change. Use npm.cmd run beta:local for a disposable preview. No external providers, live records, staging or deployment. The backend owner can next test concurrent worker startup and interruption during activation. Durable post-backup change tracking remains open.
