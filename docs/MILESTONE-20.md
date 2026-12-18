# Milestone 20 local beta rehearsal

On December 18, 2026 the internal rehearsal passed on Windows with Node 26.15.0. Hosted staging and invited testing remain pending. Use fictional details only. The [commercial hold](MILESTONE-19.md) still applies.

## Repeatable evidence

Run from the repository root in PowerShell.

| Command | Observed result |
| --- | --- |
| `npm.cmd run test:beta` | Review build, packaged files, same-origin script loading, two buyers, guest access and SQLite restore passed |
| `npm.cmd test` | 79 Angular tests passed |
| `npm.cmd run test:rights` | 16 API and rights tests passed |
| `npm.cmd run test:postgres` | 10 API tests plus rollback, import guard and dump restoration passed on a temporary cluster |

Headless Chrome separately rendered Explore Templates and Marigold Veranda at `/templates?format=website` on the disposable server. Chrome and PostgreSQL required a retry outside the sandbox. Node reported the existing module detection warning. Browser coverage here was limited to the catalogue. The purchase and restore checks used HTTP requests.

The rehearsal rejects changing a cancelled or declined attempt into a success. Repeating the original result creates no order or event. Each successful purchase and replay yields one order and one private invitation. One buyer publishes, saves a private change and receives a guest response. The other buyer cannot edit that draft.

The test backs up SQLite, checks integrity and foreign keys, clears sessions in the copy and changes the original draft again. A fresh worker opens the copy. The old cookie fails, both buyers sign in again and the pre-backup draft, guest version, reply and separate orders survive. The later edit stays out. This exercise excludes private authentication files, external storage and production recovery timing.

## Partner walkthrough still to run

Raghav reported passing 01 dashboard, 02 active sessions, 03 empty notifications and refresh, 04 referral code creation and persistence, and 05 favorites. [Check 10](team/2026-12-18-yogesh-notifications.md) passed post-purchase notification checks in Chrome. [Check 11](team/2026-12-18-yogesh-referrals.md) passed the multi-account referral simulation on both tiers. Yogesh completed both searches and all occasion filters. [The signed-out browser run](team/2026-12-18-yogesh-package-walkthrough.md) passed the 06d package checks. [Check 07](team/2026-12-18-yogesh-comparison.md) passed in Chrome. Partner acceptance remains open. [Check 08](team/2026-12-18-yogesh-checkout.md) passed both tiers in isolated Chrome profiles. [Check 09](team/2026-12-18-yogesh-guest-check.md) passed guest access, draft privacy and keyboard RSVP isolation on two Chrome viewports. [Check 12](team/2026-12-18-yogesh-browser-widths.md) passed the signed-out responsive walkthrough in Chrome and Edge. [Check 13](team/2026-12-18-yogesh-loading.md) found silent preview navigation failure after a dropped script. Guest retry passed. [Check 14](team/2026-12-18-yogesh-save-recovery.md) recovered private drafts but exposed a misleading failure message after a lost response. A fresh run starts empty.

1. Run `npm.cmd run beta:local` in a checkout containing the updated beta tools. Open the printed loopback URL on that computer. Register a fictional account. Click **Copy command** and paste the command directly into the running beta terminal. Press Enter and use the eight digits privately. For a separate PowerShell terminal, first run the printed authentication directory assignment there. Repeat with a fresh code for login.
   - **06 Catalogue.** Open /templates without Favorites selected. Search for Marigold Veranda, then xyz123. Expect a match followed by an empty result. Clear search, switch between wedding and birthday and reset to All. Under Websites, try Filters → Package. Expect six Standard, five Premium and eleven for Any. Check that Standard wedding results include Marigold Veranda.
   - **07 Comparison.** Reset filters. Select Compare on two designs, open Compare designs and check the details against their cards. Close it, add a third, verify a fourth cannot be added and remove one.
2. Use separate browser profiles for two fictional buyers. Choose the same website, try cancellation and decline, then complete simulated purchases. Check that each dashboard shows only its own order and invitation. Repeat for the other package tier.
3. Open a guest link signed out before and after publication. Check the private draft stays hidden, submit a fictional RSVP and verify only the correct buyer sees it. Check keyboard navigation and narrow screens.
4. Record browser, device, steps, expected and observed behavior, severity, owner and retest result. Omit credentials, personal links and customer details. Stop testing on cross-account visibility, duplicate orders or lost data.
5. Type `exit` in the beta terminal and press Enter to stop and discard the temporary store. For a fresh session rerun the command. The regular development database is separate. A forced shutdown may leave temporary files behind.

Before inviting testers, resolve blocking findings, review rights and agree on the hosting environment, access controls, rollback and test scope with the owners. Keep transactions simulated.
