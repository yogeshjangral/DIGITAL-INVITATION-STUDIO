# Local beta walkthrough

See the [December 19 interactive retest](team/2026-12-19-Raghav-22-rights-manual.md) for Premium and refund observations. The reusable boxes remain blank. The test used local Chrome, scripted fixture setup and one operator controlling separate fictional profiles.

## Checks 09–30

Raghav reported completing this batch on December 19 with no issues mentioned. The boxes below are reusable for retesting.

Continue from 08 with one Standard order in A. Keep the beta terminal open. Use the same printed origin in every window on this computer. Use fictional details, local simulation and original text only. Keep links, codes and passwords private. Stop for another buyer's private information, duplicate orders or lost saved work. Record the check number and what happened before retrying.

## Two buyers

- [ ] **09** In A, open Dashboard → Simulated orders. Confirm one Marigold Veranda order. Keep A signed in.
- [ ] **10** In a different browser or profile B, open /register. Register a different fictional account. Paste the copied command in the running beta terminal. B starts with no orders.
- [ ] **11** In B open /checkout/marigold-veranda?version=1. Accept the two acknowledgements if accurate. Run Checkout cancelled, then Payment declined. Each creates zero orders.
- [ ] **12** In B run Full payment succeeds once. Refresh both dashboards. Each buyer has one Standard order with a different invitation.
- [ ] **13** In A open /checkout/moonlit-regatta?version=1. Repeat cancellation, decline and one success. Only success adds one Premium order.
- [ ] **14** Repeat 13 in B. Each dashboard now has one Standard and one Premium purchase. Price pending is possible without configured test rates.
- [ ] **15** Check notifications in both accounts after refreshing. Record what appears. No other buyer's details should appear.

## Saving and publication

- [ ] **16** Edit A's Standard order using Edit this invitation. Change Names or headline to Garden A. Wait for Saved privately, reload and verify it persists.
- [ ] **17** Repeat in B with Garden B. Refresh both editors. Each should retain its own name.
- [ ] **18** Open A's Publishing and version history. Copy the guest address shown before publication. Open it in a third, signed-out window C. Garden A must stay hidden.
- [ ] **19** In A leave Publish later blank. Review the draft and confirm permissions only if true. Choose Publish draft now. Expect Guest link updated in the local beta.
- [ ] **20** Refresh C at the same guest address and open the invitation. Expect Garden A and no studio editing controls. B's invitation remains private.
- [ ] **21** Change A's headline to Garden A Draft and wait for private save. Leave it unpublished. Reload C. Expect Garden A, never Garden A Draft.

## Guest replies and account boundaries

- [ ] **22** In C open the live RSVP. Leave Your name blank and try Send RSVP. Submission should be blocked.
- [ ] **23** Enter Test Guest One, choose Yes without a companion and send once. Expect confirmation that the reply reached the host.
- [ ] **24** In A open Guest list and RSVP. Verify one attending. Refresh B and verify no reply there.
- [ ] **25** In a fresh signed-out session open the same shared address. Submit Test Guest Two with Sorry, I can’t attend. A should show one attending and one declined.
- [ ] **26** In A add a fictional guest using Add guests. Confirm permission only if appropriate. Expect an awaiting reply entry. Check that B sees no change.
- [ ] **27** Open /admin as a regular buyer. Expect access denied and no studio operations or financial data.

## Usability and persistence

- [ ] **28** Use Tab and Shift+Tab through catalogue controls and comparison. Open with Enter and close with Escape. Check visible focus and the ability to continue navigating.
- [ ] **29** Check the dashboard, editor and guest page at 200% browser zoom and in a narrow window. Look for clipped text, overlapping buttons or unreachable actions. Restore zoom with Ctrl+0.
- [ ] **30** Refresh A and B. Each keeps two orders and its own drafts. C still sees the published headline. Log out of B and check that A stays signed in.

Report results together. Include browser, device, passed ranges, skipped numbers and each issue's expected and actual result. Keep the beta running for investigation. A new beta starts empty.

## Advanced checks 31–50

Raghav reported completing 31–49. [Chrome completed 50](team/2026-12-19-Raghav-21-regression.md) in a disposable store. The following steps remain available for retesting.

Use Account A's Moonlit Regatta and a signed-out guest window. Leave Standard unchanged. Use only fictional details and photos you took and may share. Skip media checks if none are available. Confirm permissions only when true.

- [ ] **31** Open the Premium editor. Switch between Midnight and Lagoon and check the preview.
- [ ] **32** Change layout, heading style and seal initials. Check each change.
- [ ] **33** Add a Hindi greeting and extra section with a heading and body. Verify text renders.
- [ ] **34** Wait for private save and reload. Check all settings persisted.
- [ ] **35** With no existing gallery and permission unchecked, Event photo should be disabled.
- [ ] **36** Confirm permission, add a small original JPEG, PNG or WebP and verify it survives save and reload.
- [ ] **37** Remove the test photo. Wait for save and reload. It should stay removed.
- [ ] **38** Open Publishing and version history. Schedule the draft ten minutes ahead in local time. Check the confirmation and that the guest address stays private.
- [ ] **39** Cancel the schedule. Refresh and check no pending schedule remains.
- [ ] **40** Schedule again five minutes ahead. Record the extra section text privately.
- [ ] **41** Change only the extra section body and wait for private save before the due time. Leave the beta running.
- [ ] **42** After the scheduled release refresh the guest address. Expect the scheduled text. The editor should retain the later edit.
- [ ] **43** Publish the revised draft now. Refresh the same guest address to check the new text. If review is required, record the message and defer dependent checks.
- [ ] **44** Select the earlier release and republish it. Verify the original text at the same address and the newer draft in the editor.
- [ ] **45** Add a fictional guest. Copy the personal link and open it signed out. Leave it unanswered.
- [ ] **46** Replace the link. Reload the old address and verify it no longer works. Check the replacement opens.
- [ ] **47** Require personal links and save. Check that the shared address stops working and the replacement still opens. Restore shared access afterward.
- [ ] **48** Enable Premium RSVP photos and save. Submit a permitted original photo with a reply. Check it stays hidden from guests until host approval, then appears after approval and refresh.
- [ ] **49** Download the simulated receipt from the Premium order. Compare the reference and any recorded total. Submit one simulated Service issue refund request and verify it stays pending after refresh.
- [ ] **50** Test whether one person can approve a refund alone. Use the customer request from 49 and two separate test administrators on the same beta. Neither reviewer can be the buyer. Defer if these accounts are unavailable.
  1. In Studio operations → Refunds, the first administrator opens Review request, chooses Endorse for independent approval, enters a fictional reason, checks the confirmation and selects Record decision.
  2. Refresh as the first administrator. Expect Waiting for a different administrator and no way to finalize the refund.
  3. The second administrator opens the same request and chooses Confirm full simulated refund. Enter a reason, confirm and record the decision.
  4. Refresh the buyer's dashboard. Expect Full refund simulated and continued invitation access. No money moves.
