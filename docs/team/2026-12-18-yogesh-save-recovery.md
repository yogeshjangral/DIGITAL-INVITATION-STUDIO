# Yogesh - December 18, 2026 - Interrupted saves

Started on clean yogesh at 39295f3. Yogesh asked to expedite the next test. Used disposable fictional invitations in Windows Chrome 159 at 1366 x 850 for Standard and 390 x 844 for Premium. Skipped registration and login walkthroughs.

Open the editor on a saved invitation in the local beta and edit the venue. Dropping the draft request before delivery retained the edit locally and left the previous server value intact. Retry saved the change and it survived refresh.

## Open finding

Medium severity proposed. Allow the draft POST to commit and drop only its response. Both tiers showed "Changes not saved. Failed to fetch" despite the new server value. Expect an uncertain status until the server revision is checked. Retry returned 409 and preserved the local text. After verifying the server already held the edit, Reload latest recovered it and a subsequent autosave worked. Both runs retained one invitation and kept the published guest venue unchanged. No fix applied.

Raghav reviews the misleading status. Yogesh can next test simultaneous edits in two tabs. Preview /dashboard on the loopback address printed by npm.cmd run beta:local. Updated this note, team index, progress and milestone 20 only. No external publication, merge or push.
