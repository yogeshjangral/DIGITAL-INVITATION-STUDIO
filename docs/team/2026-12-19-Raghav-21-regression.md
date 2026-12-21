# Raghav - December 19, 2026 - Automated regression and admin login

Started on Raghav at dc188f4 with milestone 21 local work intact. Raghav requested automated testing and fixes in place of further manual batches. The proposed 50–125 ranges described areas to cover. They did not define 76 individual acceptance cases. This report records actual coverage.

## Fixes

The previous browser test expected a customer dashboard even after administrator verification. In src/app/features/authentication/account.ts an ordinary admin login now opens /admin. Checkout and matching draft resumption retain priority. Local Codex recommended testing explicit intent, switching, logout and narrow screens. No change to role grants or authentication checks.

Updated package.json, tools/beta-server.mjs and tools/check-distribution.cjs so test:journey builds and verifies out-tsc/journey separately from dist/studio. This avoids replacing the running preview and keeps rights reporting in the project directory. Expanded tools/browser-journey.test.mjs and updated the handbook, admin workflow, testing strategy, beta checklist, milestone 20 and progress.

## Local results

| Proposed range | Evidence |
| --- | --- |
| 50–65 | Two temporary authenticator administrators signed in directly, switched dashboards, searched orders and inspected pricing, approvals, asset permissions and audit. First reviewer could not finalize the refund. Second completed it. The buyer retained the private venue change and the guest saw the published version. |
| 66–75 | Chrome ran an Exclusive brief, proposal, advance, two previews with revision, acceptance, balance, authorization and simulated release. The API suite covered refunds at both installment stages. |
| 76–85 | Chrome checked the support reply, complaint receipt and inbox separation. API tests covered moderation, restrictions and independent approval. |
| 86–95 | Browser checked 13 transaction records, simulated totals, five matching movements, settlements, invoice and credit note. Gateway and settlement tests included retries and discrepancies. |
| 96–105 | Account switching, administrator access, password reset ending both active buyer sessions, and return to checkout with extras passed. |
| 106–115 | Chrome at 320 and 390 CSS pixels sampled document width, control names, duplicate IDs, comparison dismissal and keyboard tab activation. Home first contentful paint was 632 ms on the final local run. Reduced motion and a local server limit performance conclusions. |
| 116–125 | Angular, API, rights, runtime, package integrity, browser, simulation and recovery checks passed locally. |

120 Angular tests and 45 Node tests passed. The isolated Chrome journey passed. The PostgreSQL migration and restore rehearsal passed including 17 API tests repeated on PostgreSQL. The SQLite beta recovery rehearsal also passed. Chrome and PostgreSQL ran outside the sandbox using temporary stores. Node reported its existing module detection warning.

## Remaining work

Physical-device playback and touch, screen-reader behavior, hosted performance and staging are unverified. Commercial checks stop at the existing unstaged register difference. The evidence location is unconfigured, with 41 files and 63 reviews unverified. Readiness also flags no production API launcher. Raghav owns commercial evidence, pricing and provider approval. Keep Razorpay disconnected. No staging, commit, push, deployment or real transactions.

Use npm.cmd run test:journey to repeat. The current preview stays on the earlier build. A later npm.cmd run beta:local starts a fresh temporary store. Preserve any ongoing session until it is no longer needed.
