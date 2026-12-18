# Raghav - December 18, 2026 - Partner testing

Started on Raghav at 5b3d318 with local work through milestone 20. Raghav reported manual checks 01–05 complete and assigned remaining testing to Yogesh. Continue with [06 catalogue and 07 comparison](../MILESTONE-20.md#partner-walkthrough-still-to-run), then the two-buyer walkthrough. Earlier checks cover empty notifications and referral code creation only.

After a local verification directory mismatch, updated tools/beta.mjs to accept the copied command in the running terminal. Added tools/beta-terminal.test.mjs to the package.json beta suite and updated the handbook, progress, decisions and team index. The beta preview starts with npm.cmd run beta:local on a checkout with these changes. Existing sessions retain the old behavior.

npm.cmd run test:beta passed the review build, simulation, recovery and terminal registration including invalid input, missing challenge and cleanup. No changes to browser authentication, live payments or prices. Local only. No external contact, publishing or deployment. Raghav owns development and commercial decisions.
