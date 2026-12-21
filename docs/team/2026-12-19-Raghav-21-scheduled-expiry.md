# Raghav - December 19, 2026 - Scheduled expiry and private renewal

Started on Raghav at dc188f4 with prior milestone 21 work intact. Raghav requested continuation of the hosting simulation. The scheduled expiry test reproduced a queued venue change going live when the scheduler ran after renewal.

Updated server/hosting.mjs and server/publishing.mjs to check eligibility at the scheduled time and at activation. A renewal after an ineligible scheduled time preserves the prior release until the owner confirms again. This is a local implementation choice based on R06 and R13. No commercial timing policy was set.

Added coverage in server/api.test.mjs for first activation, timely and delayed workers, early extensions, restricted links, saved replies and private renewal. Updated the developer walkthrough, publishing guide, testing strategy, progress and team index.

All 25 tests passed on each database using node --test server/api.test.mjs and npm.cmd run test:postgres. Both PostgreSQL recovery checks passed. The existing Node module detection warning remains. Git whitespace checks passed with line ending warnings.

No preview restart. Use npm.cmd run beta:local for a disposable preview. No external providers, deployment, staging or design changes. The backend owner can next rehearse scheduler restart against a restored database with fictional scheduled invitations.
