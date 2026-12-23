# Yogesh - December 18, 2026 - Multi-account referrals

Started on clean yogesh at 1ac94a4. Yogesh requested the next test after order notifications. Used Chrome 159 on Windows and the disposable local beta. Each tier used a separate fictional referrer, buyer and unrelated control account. The buyer viewport was 390 x 844. Registration and login walkthroughs remained skipped.

## Check 11

Tested Marigold Veranda and Moonlit Regatta. Used dashboard controls for creating and applying codes, a mock clipboard for copying, and the local API for simulated orders and history checks.

- Codes persisted after reload. Self-referral, malformed input, lack of consent and a second incoming link were rejected.
- Replaying a purchase made before linking, cancelling and declining left both histories pending. The next successful purchase confirmed both once. Replaying it and placing another order left the confirmation timestamp and notice counts intact.
- Only the referrer received the pending notice. Both linked accounts received one confirmation. Only the buyer had orders and invitations. The unrelated account had no referral history or referral notices. No duplicate orders, missing records or uncaught browser errors were observed.

## Handoff

Yogesh reviews partner acceptance. Suggested next coverage is another browser and a real phone. Preview /dashboard on the loopback address from npm.cmd run beta:local. Reward values and activation remain deferred.

Updated this note, team index, milestone 20 and progress only. No real rewards, discounts, external delivery, deployment, merge or push. Commercial clearance remains pending.
