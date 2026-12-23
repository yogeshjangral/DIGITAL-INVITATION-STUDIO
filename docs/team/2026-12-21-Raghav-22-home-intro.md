# Raghav - December 21, 2026 - Homepage logo introduction

Started on Raghav at 20f9124 with the earlier recovery changes in place. Raghav supplied a residential website reference and requested only the opening logo motion and slide up. Consulted Local Codex on the existing Royal Indian direction. Used the sun gate already in the site header and an ivory background with a burgundy wordmark and champagne cursor. Chose a 900 ms lift after a 1.75 second type and hold for a total of 2.65 seconds.

## Implementation and rights

Added src/app/features/home/components/studio-intro.ts, connected it in home.ts and home.html and extended tools/browser-journey.test.mjs. The intro appears on a direct homepage load or reload. In-app returns, fragment links and reduced motion bypass it. Tap, wheel, touch movement, keyboard and focus dismiss it. No guest, export or other page animation changed. Updated the handbook, progress, decisions, rights and team guides.

The reference informed the general typewriter and upward transition only. The component and CSS were authored locally in this session. No reference code, branding, fonts, imagery or dependencies were imported. Existing src/app/shared/ui/sun-gate.ts remains part of the icons review. The studio name and motion still need commercial review. The component SHA-256 is 6c098dc06327bb532a51b58223fda91e7d7b6a098cb07f47623bf86dccbc70e7. The current release fingerprint is 71fbe5c200742e9cb9d06d95ba9fe5114cce8084664e070c1ba2de29d75ecba7. A blank worksheet was regenerated. The rights status reports 41 unverified files and private evidence remains unconfigured.

## Verification and preview

The journey build, 134 Angular tests, four local Chrome journeys and git diff --check passed. Inspected typing, wordmark and reveal frames at 330 and 900 CSS pixels. The first browser attempt exposed a late outlet initialization issue. The revised guard checks the initial navigation ID. A separate test change ensures the fragment case opens a fresh document. The Node module type warning remains.

Use npm.cmd start and reload the homepage without a fragment with motion enabled. No preview left running by this session. Raghav owns preview feedback. Rights reviewers retain release signoff. No staging, commits, push or provider changes.
