# Yogesh - December 18, 2026 - Browser and viewport checks

Started on clean yogesh at 69b36b1. Yogesh requested the next check after referrals. Tested the signed-out local beta with reduced motion and separate browser contexts. Kept registration and login skipped.

## Check 12

On Windows, Chrome 159.0.8154.59 and Edge 159.0.4402.55 passed the same workflow at 320 x 640, 390 x 844, 768 x 1024 and 1366 x 850. Both browsers use Chromium. The first three sizes used touch emulation.

- Opened the homepage and used navigation to reach the catalogue. The compact menu opened on tap. Website filters returned six Standard, five Premium and eleven Any.
- Compared two designs and closed the dialog with Escape. Marigold Veranda and Moonlit Regatta opened directly to details. View seal returned focus to the seal. Enter reopened the details and focused the panel.
- Reached both simulated checkout pages and verified two extra months in the continuation links. No purchase or sign-in.
- All 70 layout observations passed the measured checks for horizontal overflow in the document and selected containers and controls beyond the viewport. No uncaught page errors or HTTP error responses observed. These checks do not rule out all visual overlaps.

## Handoff

Yogesh can next test slow connections and interrupted loading. Real devices, other browser engines and partner acceptance remain open. Preview the root of the loopback URL from npm.cmd run beta:local.

Changed this note, team index, milestone 20 and progress only. No application change, deployment, merge or push. Commercial clearance remains pending.
