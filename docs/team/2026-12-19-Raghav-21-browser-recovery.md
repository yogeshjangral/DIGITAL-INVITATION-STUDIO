# Raghav - December 19, 2026 - Browser account recovery

Started on Raghav at dc188f4 with uncommitted milestone 21 work. Raghav requested that work resume from the latest local project conversation. The earlier combined verification had no recorded final result. Continued the offline batch with fictional data and kept real connections reserved for launch.

Added tools/account-journey.mjs and updated tools/beta-server.mjs and tools/browser-journey.test.mjs. An isolated Chrome test now exercises the account service and customer routes with a disposable SQLite store. Registration survives reload, recovery in another profile ends access in the original profile, and login and logout work. The buyer and refund test remains separate. No new preview mode for users.

Extended server/api.test.mjs to check unpublishing and restoring a restricted release after revocation. Updated tools/check-readiness.mjs and tools/local-batch.test.mjs to filter mixed-case Windows settings. Updated docs/README.md, TESTING-STRATEGY.md, PRODUCTION-PREPARATION.md, DEVELOPMENT-PROGRESS.md and the team index.

All 12 stages of npm.cmd run test:local passed outside the sandbox, including 38 SQLite API and rights tests, 28 PostgreSQL API tests, recovery and both Chrome journeys. Commercial clearance remains blocked with 41 unverified assets and 63 unverified reviews. No live mail, Razorpay, domain, deployment, staging, commit or push. No persistent preview started. Use npm.cmd run beta:local for the terminal-code preview.

The backend owner still needs to integrate and review the complete production API. The browser fixture covers customer accounts and selected routes only. Yogesh retains device and accessibility checks. The founders retain commercial decisions, final design review and launch approval.
