# Raghav - December 19, 2026 - Guest link revocation

Raghav asked to continue milestone 21. Started on Raghav at dc188f4 with existing uncommitted work intact. Followed the customer isolation handoff using two fictional guests and two customer accounts. No product decisions or runtime changes.

Extended server/api.test.mjs and updated docs/README.md, TESTING-STRATEGY.md, DEVELOPMENT-PROGRESS.md and the team index. A different customer cannot list guests or replace a link. Recovery invalidates the old session and preserves the guest link. A stale change fails. Rotation preserves a reply and blocks a duplicate. Removing the guest deletes their reply and leaves the other link and unrelated replies intact. Revoked links reject reads and RSVP submissions even after public access resumes.

Both node --test server/api.test.mjs and npm.cmd run test:postgres passed all 28 API tests each. The disposable PostgreSQL recovery rehearsal passed. The browser journey was not rerun for this test-only change. No persistent preview started. Use npm.cmd run beta:local for local review.

The backend owner can next check guest link behavior across unpublishing and restoring the same release through the account rehearsal. Yogesh retains device and accessibility checks. Production integration and rights clearance remain open. No live connections, payment setup, staging, commit or push.
