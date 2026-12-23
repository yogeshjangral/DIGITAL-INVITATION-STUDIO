# December 24, 2026 - Lotus at Dusk recovery

Yogesh on `yogesh`, starting at `2453118`. After a merge the design was missing from disk. Yogesh confirmed the recovery should preserve the merge. The local stash list contained `4ea7ff3`, based on `ce6c53a`. Restoring the list entry alone did not restore any working files.

Recovered the original 17 files in `INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/` and the two existing Lotus handoffs. Reinserted the Lotus entries in progress, the decision log and template handbook without replacing the newer draft workflow. This was a file recovery. New design work remains subject to [the standalone workflow](../../PRODUCT-DRAFTS/README.md).

All 19 recovered files matched Git's saved content. All ten recorded SHA-256 digests matched. Both scripts passed syntax checks. The nine files served on [port 4327](http://127.0.0.1:4327/) returned HTTP 200 and matched disk. The snow animation is present. The design remains outside the inclusion list.

The stash remains a backup. No branch change, merge reversal, staging, commit, integration or push. The [prior artwork restrictions](2026-12-24-yogesh-lotus-at-dusk.md) and Open Design review remain open. Yogesh owns local review.
