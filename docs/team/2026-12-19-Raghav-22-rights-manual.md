# Raghav - December 19, 2026 - Rights evidence and interactive testing

Started on Raghav at dc188f4 with existing local work. Raghav requested copyright clearance and direct manual testing. Work stayed local apart from public text searches and reading the license and registry sites. No artwork, private links or user data went to search services. No design, application code, provider settings, approvals or Git index entries changed.

## Evidence

See the [release report](../../rights/2026-12-19-release-evidence.md) and [source schedule](../../rights/2026-12-19-source-evidence.csv). Updated the rights guide, developer walkthrough, progress, decision log, manual checklist and team index. A blank worksheet and form were generated under ignored out-tsc/rights-packet-19ce842b5a. Never enter private evidence in this checkout.

The asset and dependency checks passed for 41 files and 644 locked packages. All 43 cases in test:rights and both existing browser journeys passed. A Node module-type warning remains. The live rights status had no private evidence, with 41 files unverified and 63 open reviews. The commercial gate stopped on the index mismatch. No release package was produced.

## Interactive walkthrough

Used the existing journey build with disposable SQLite data, automatic setup of fictional accounts and local checkout, and step-by-step Chrome DevTools commands. Inspected DOM state, accessibility names, focus, screenshots and responses. Dialog confirmations and clipboard capture used local test substitutes. No physical device, system clipboard, native file picker, screen reader or independent human acceptance was tested.

- 31–37. Changed Midnight to Lagoon, layout, heading style, initials, Hindi greeting and an extra section. Checked preview state, seal, Hindi switch and persistence on reload. Event photo was disabled before permission. An original plain test PNG persisted after reload and disappeared after removal and reload.
- 38–41. A ten-minute schedule kept the address private. Cancellation survived reload. Scheduled a fresh copy five minutes ahead, changed the directions privately and verified distinct saved draft and scheduled previews.
- 42–44. The release clock published the scheduled directions at 23:19 local time while the draft retained the later edit. Publishing the draft changed the same guest page. Republishing release 1 restored the original directions while preserving the newer draft.
- 45–47. Added a fictional guest, opened their personal link signed out, replaced it and checked the old address was unavailable. Requiring personal links blocked the shared address while the replacement still opened. Restored shared access.
- 48. Enabled photo submissions. A personal RSVP with the test PNG was visible to the host for review and absent on the shared page. After approval and reload the shared page contained Guest photo 1.
- 49. In a separate disposable Premium session, intercepted the receipt download in memory and compared its filename, order reference, tier and simulated ₹200.02 total with the order and dashboard. A Premium Service issue request remained pending after reload.
- 50. Used a Standard order in a separate run. One buyer submitted a request. Endorsement required a reason and confirmation. The first reviewer saw the waiting message after refresh and could no longer record a decision. The other reviewer completed it. The buyer saw Full refund simulated and the signed-out guest retained access. This tested separate accounts operated by one tester. No funds moved.
- Touch dispatch initially failed with touch emulation off. With touch enabled, checked the controls at 320×720 and 844×390, including Tab and Enter to record each decision. At 360×740 the guest skip link moved focus to main, View seal moved focus to Open invitation and opening returned focus to the paper.

## Handoff

The local walkthrough sessions were stopped. Use npm.cmd run beta:local for a fresh disposable preview. Actual phone, screen reader and independent acceptance checks remain open. The rights holders and authorized reviewers still need to document grants, image reviews, font acceptance and formal name findings. No live email, payment, hosting or domain setup, commit or push.
