# Raghav - December 19, 2026 - Combined local batch

Started on Raghav at dc188f4 with existing work intact. Raghav requested a single batch instead of repeated continuation prompts. Group related authorized local work, finish independent checks and report one outcome. Leave the deferred design review and decisions requiring explicit approval separate.

Added `npm.cmd run test:local` in package.json and tools/test-local.mjs with control flow tests in tools/local-batch.test.mjs. Independent checks continue after a failure. Beta checks require a successful review build. Readiness reports commercial blockers separately. Updated tools/check-readiness.mjs and server/runtime.test.mjs to identify local hosting duration and clock settings without reporting their values.

Extended server/postgres/recovery-conflicts.mjs and server/postgres/rehearse.mjs with recovery-journal.mjs and recovery-journal.test.mjs. The two fictional changes and checkpoint commit together. A missing last entry blocks export. A fresh process checks the exported records against the original dump before conflict checks or scheduler restart. The journal is temporary and scoped to this fixture. Production capture, independent protected storage and missing-history recovery remain open.

All 12 local stages passed in one run. The journal and batch tests passed 5 checks, SQLite API and rights 35, PostgreSQL API 25, Angular 131, gateway 8, settlement 6, beta terminal 1 and Chrome journey 1. Both restore exercises, review and journey builds, beta recovery, runtime and verification checks and the rights inventory passed. The local Chrome journey used two buyers, one guest and two refund reviewers. The existing Node module detection warning remains.

The commercial gate remains blocked. The working asset-register.json differs from the Git index. No evidence directory was configured for the run. All 41 asset records and 63 reviews were unverified. No production API launcher exists. Payment provider work stays deferred pending website completion and owner approval. Physical devices, screen readers, partner signoff and final design acceptance remain open.

Updated the root README, walkthrough, testing strategy, database plan, milestones 03 and 21, progress and team index. No persistent preview restart. Use `npm.cmd run beta:local` for a disposable preview. No staging, commits, external services or deployment. The backend owner can use the batch for future verification. Founders retain commercial and release decisions.
