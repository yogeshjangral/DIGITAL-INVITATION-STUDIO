# Raghav - December 19, 2026 - Customer isolation and recovery

Raghav requested a sync and continuation. Started on Raghav at dc188f4 with existing uncommitted milestone 21 work. After fetch, origin/Raghav was already included in origin/main at 3e5f17b. origin/yogesh matched origin/main. Both shared the beta handoff. No branch changes or merges.

The checkout already contained shared verification state in server/shared-codes.mjs and the customer route rehearsal in server/api.mjs. Extended server/api.test.mjs to cover two registered customers, stale saves, blocked cross-owner edits and publication, and preservation of the draft, guest venue and reply through recovery. Updated docs/README.md, TESTING-STRATEGY.md, DEVELOPMENT-PROGRESS.md and the team index. No runtime behavior or product decision changed.

The first sandbox run failed at PostgreSQL startup and Chrome emulation. The separate SQLite and rights suite passed 37 tests and the disposable PostgreSQL run passed 27 API tests. A full npm.cmd run test:local rerun outside the sandbox passed all 12 stages, including Chrome. The offline docs/review/storefront-review.html#a loaded in headless Chrome. No persistent preview started. Use npm.cmd run beta:local for the disposable preview.

The account integration uses simulated delivery. The regular browser journey still uses terminal codes. The backend owner can next test personal guest links and revocation through the account rehearsal. Yogesh retains physical device and accessibility checks. The full production API and commercial checks remain open with 41 assets and 63 reviews unverified. Real integrations including Razorpay remain disconnected. No staging, commit, push or deployment.
