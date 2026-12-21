# Raghav - December 19, 2026 - Template and guest audit

Started on Raghav at dc188f4 with local milestone 21 work. Raghav requested continuation after keyboard review. Local Codex suggested checking personalization, guest access, motion and output consistency. Kept the existing artwork and templates.

## Findings and changes

- All five video designs hid details when selected inside the editor with reduced motion enabled. Direct loading already respected the preference. Shared resetPreview() across loading, design and scene changes in src/app/features/editor/editor.ts and editor.html. Added film switching and personalized guest coverage in src/app/template-engine.spec.ts.
- In the running beta, all ten MP4 files returned to zero when seeking. The same files decoded at distinct times from memory. Added single-range media serving in tools/beta-server.mjs and response checks in tools/beta-check.mjs. Updated the developer walkthrough, template system, testing, milestone 20, progress, decisions and team pages.

## Checks

- Headless Chrome with fictional responses opened all 23 previews and guest pages at 320 CSS pixels. Seals and opening skip controls led to details. Reduced motion exposed the details directly. The 22 RSVP forms reached confirmation against mock responses. With Love omitted RSVP as expected. Edited names appeared in all private previews. Maximum-length names and venues showed no detected horizontal overflow at 320, 390 and 1280 pixels.
- In-memory output checks decoded 12 PNGs at 1200 × 1800, 12 invitation MP4s at 720 × 1280 for 18 seconds and five Premium teasers at 720 × 960 for six seconds. No generated samples were saved. All five posters decoded. The registered nine-second intros have no audio track. The 18-second films have 18-second AAC tracks. After the fix Chrome reached three distinct frames in each of the ten files through the local beta.
- Passed 120 Angular tests, the review build, gateway and settlement tests, local beta recovery, media checks, terminal registration and git diff checks. Node module detection warnings continue. Rights status still flags all 41 registered files. No new assets or dependencies.

## Preview and owners

Start a fresh session with npm.cmd run beta:local. Open /preview/lemon-tide to seek, then /editor/royal-wedding with reduced motion enabled and switch to a film. Verify details stay visible.

Yogesh retains manual acceptance from 06. Raghav owns authenticated browser review and commercial decisions. Automated checks do not establish visual quality, audible synchronization, phone compatibility or permission to publish. Keep Razorpay disconnected through website completion and explicit owner approval. No deployment or push.
