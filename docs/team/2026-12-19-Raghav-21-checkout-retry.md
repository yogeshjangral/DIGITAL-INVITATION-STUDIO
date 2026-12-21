# Raghav - December 19, 2026 - Checkout retry after refresh

Started on Raghav at dc188f4 with milestone 21 local work intact. Raghav requested continuation after draft recovery. The Chrome test suppressed a successful simulation response and refreshed the original checkout. Retrying created two orders before the fix. Local Codex advised explaining same-page retry and checking the dashboard.

Updated src/app/features/checkout/checkout.ts, src/app/checkout.spec.ts and tools/browser-journey.test.mjs. A matching account, template and version can recover the attempt and hosting selection from browser history. Neither acknowledgement is restored. The API still validates the original order. Without writable history the same page retains its reference in memory. A new checkout can create a new order. Updated the handbook, customer workflow, privacy, testing, milestone 21, progress and team index.

Passed 131 Angular tests, 45 Node tests and the isolated Chrome walkthrough with the original order reference, one order and one invitation. The build verified asset integrity and notices. Node's existing module detection warning remains. Rights status still flags all 41 files. No real payments, staging, commits, pushes or provider connection.

Repeat with npm.cmd run test:journey. Existing beta sessions retain their original build. Raghav owns device and commercial review. Keep Razorpay disconnected pending website completion and approval.
