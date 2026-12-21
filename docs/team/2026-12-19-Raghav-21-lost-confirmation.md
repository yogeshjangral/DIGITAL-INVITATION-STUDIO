# Raghav - December 19, 2026 - Lost scheduler confirmation

Started on Raghav at dc188f4 with prior milestone 21 changes intact. Raghav requested continuation after concurrent scheduler recovery. Extended server/postgres/rehearse.mjs and server/postgres/restored-clock.mjs. Updated the walkthrough, milestone 03, testing strategy, progress and team index.

The fresh cluster test advances one worker's clock to a restored invitation's due time. After PostgreSQL commits, a test wrapper withholds the success result and throws once. The scheduler logged the expected warning. The parent read the committed records through a separate connection and compared them after a new worker started one simulated minute later. The same release, acceptance and notice remained. The private draft stayed private. No duplicate or pending retry appeared.

Node syntax checks and npm.cmd run test:postgres passed, including both restore exercises and 25 API tests. The existing Node module detection warning remains. Only the fictional rehearsal changed. No preview restart, external providers, live data, deployment or staging. Use npm.cmd run beta:local for a separate disposable preview.

The backend owner can next test a temporary database outage and scheduler reconnection. The driver received the real commit response in this exercise. Connection loss during commit and durable post-backup change tracking remain open.
