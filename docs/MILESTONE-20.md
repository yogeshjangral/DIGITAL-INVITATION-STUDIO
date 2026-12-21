# Milestone 20 local beta rehearsal

## Authenticated Chrome walkthrough

The guest and second buyer use Chrome touch emulation. Viewport checks include a landscape round trip while entering an RSVP. See [testing strategy](TESTING-STRATEGY.md) for limits and [the session note](team/2026-12-19-Raghav-21-touch-rights.md) for results.

The walkthrough checks the home page, catalogue, account forms, checkout, editor, publishing, guest RSVP, guest list, customer refund, admin decision and settlements. At these checkpoints checkNames() rejects duplicate DOM IDs and empty names on the listed interactive roles in Chrome's accessibility tree. It also verifies both checked acknowledgements, unique simulation and RSVP buttons, the internal reason field, the disabled decision button before confirmation and the pressed Day 4 filter. These snapshots cannot establish announcement quality, focus order or completeness of the roles exposed. Check those manually.

Run `npm.cmd run test:journey` for a fresh review build and browser test. It defaults to Chrome under C:/Program Files/Google/Chrome/Application. Set STUDIO_CHROME to the full path of an installed Chrome executable if needed. The command runs separately from test:beta so the server checks remain usable without Chrome.

The test starts the built app and local API in a disposable SQLite beta. It creates six isolated browser contexts, uses local verification codes and provisions two fictional administrators in that temporary database. It checks a signed-out guest and both buyers at 320 or 390 CSS pixels, including an account change in the same context. The browser uses reduced motion. No provider credentials, regular account, normal browser profile or existing development store are needed.

The build uses out-tsc/journey so the running beta keeps its current files. Run from the project root to resolve the asset register. The test checks the asset search, administrator landing and dashboard switches, keyboard activation of Orders, order lookup and audit filtering. It checks a private support reply, a signed-out complaint, Exclusive proposal through assisted release, and password recovery ending two sessions. The timed home paint is a local observation only.

The two buyers each simulate a cancellation, decline and successful purchase for Marigold Veranda and Moonlit Regatta. Expect four successful orders and four invitations. One buyer publishes, receives a guest reply, adds a directory entry and saves a later private change. A guest should see only the published content. A buyer cannot open Studio operations.

Two administrators sign in with separate authenticators. The first endorses a refund and must wait for the other to finish. Expect 13 transaction records, ₹600.06 gross, ₹100.01 refunded and ₹500.05 net. Generated practice rows should give five matches and no discrepancies. They come from the same studio records. The Settlements tab uses its own fixed examples. The invoice and credit note are read in memory.

The test closes Chrome and removes its own temporary folder during teardown. A forced shutdown may leave temporary data. Manual acceptance on physical devices and hosted environments remains open.

The December 19 beta server supports single byte ranges for MP4 and MP3 files. Restart older beta sessions to pick up the change. Open /preview/lemon-tide, seek to the middle and near the end, and confirm the player stays at the selected position. The automated rehearsal checks full metadata, partial and out-of-range requests on a film and its intro.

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

Raghav reported passing 01 dashboard, 02 active sessions, 03 empty notifications and refresh, 04 referral code creation and persistence, 05 favorites, [06 catalogue search and filters](team/2026-12-19-Raghav-21-manual-06.md), [07 comparison](team/2026-12-19-Raghav-21-manual-07.md) and [08 first Standard checkout](team/2026-12-19-Raghav-21-manual-08.md). Raghav reported completing [09–30](MANUAL-BETA-CHECKLIST.md) with no issues mentioned. Individual outcomes were not supplied. Raghav reported completing 31–49. [Automated check 50](team/2026-12-19-Raghav-21-regression.md) passed with two fictional administrators. Multi-account referrals remain separate. A fresh run starts empty.

1. Run `npm.cmd run beta:local` in a checkout containing the updated beta tools. Open the printed loopback URL on that computer. Register a fictional account. Click **Copy command** and paste the command directly into the running beta terminal. Press Enter and use the eight digits privately. For a separate PowerShell terminal, first run the printed authentication directory assignment there. Repeat with a fresh code for login.
   - **06 Catalogue.** Open /templates without Favorites selected. Search for Marigold Veranda, then xyz123. Expect a match followed by an empty result. Clear search, switch between wedding and birthday and reset to All. Under Websites, try Filters → Package. Expect six Standard, five Premium and eleven for Any. Check that Standard wedding results include Marigold Veranda.
   - **07 Comparison.** Reset filters. Select Compare on two designs, open Compare designs and check the details against their cards. Close it, add a third, verify a fourth cannot be added and remove one.
2. Use separate browser profiles for two fictional buyers. Choose the same website, try cancellation and decline, then complete simulated purchases. Check that each dashboard shows only its own order and invitation. Repeat for the other package tier.
3. Open a guest link signed out before and after publication. Check the private draft stays hidden, submit a fictional RSVP and verify only the correct buyer sees it. Check keyboard navigation and narrow screens.
4. Record browser, device, steps, expected and observed behavior, severity, owner and retest result. Omit credentials, personal links and customer details. Stop testing on cross-account visibility, duplicate orders or lost data.
5. Type `exit` in the beta terminal and press Enter to stop and discard the temporary store. For a fresh session rerun the command. The regular development database is separate. A forced shutdown may leave temporary files behind.

Before inviting testers, resolve blocking findings, review rights and agree on the hosting environment, access controls, rollback and test scope with the owners. Keep transactions simulated.
