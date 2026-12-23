# Yogesh - December 18, 2026 - Slow and interrupted loading

Started on clean yogesh at 711f81d. Yogesh requested the next test. Used isolated Windows browser contexts against the disposable beta. No changes to system network settings. Registration and login walkthroughs stayed skipped.

## Check 13

Chrome 159 with reduced motion and simulated 350 ms latency, 1.5 Mbps download and 0.75 Mbps upload showed 11 website cards at 390 x 844 in 4.49 seconds and 1366 x 850 in 4.48 seconds. These single observations measure navigation to the eleventh card, not completion of all media. Search and the Marigold Veranda preview worked at both widths.

On a separate signed-out guest load at both widths, delayed the first invitation response for 1.75 seconds and reset the connection. Loading appeared, followed by "Failed to fetch" and Retry. Pressing Enter on Retry recovered the released venue on the second request. The private edit stayed hidden. Used fictional data and local simulated publication only.

## Open finding

Medium severity proposed. In a fresh Chrome 159 or Edge 159 profile at 390 x 844, open /templates?format=website on the beta loopback URL. After the cards load, drop only the first script request triggered by clicking Marigold Veranda. Allow all subsequent traffic.

Expected a clear recovery message or automatic recovery. Both browsers logged an error and stayed on the catalogue. No retry prompt appeared. A second click loaded the preview without refreshing. Repeated once per browser and observed no new message text or alerts during the 2.4-second observation window. No fix applied.

Raghav can review preview navigation recovery. Yogesh can recheck both browsers after a fix. Suggested next test is interrupted save recovery. Start a fresh preview with npm.cmd run beta:local. Updated this note, milestone 20, progress and team index only. No app change, external publication, merge or push.
