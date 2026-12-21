# Raghav - December 19, 2026 - Keyboard navigation

Started on Raghav at dc188f4 with local milestone 21 work. Raghav requested continuation after the website audit. Local Codex advised adjacent removal controls, focus restoration, accessible confirmation and keyboard navigation in Studio operations.

Chrome reproduced focus falling back to the page body after removing a comparison and submitting an RSVP. Updated src/app/features/templates/catalogue.ts and catalogue.html, src/app/shared/experience/details.ts and the dashboard operations component, styles and template. Added checks in market.spec.ts, template-engine.spec.ts and operations.spec.ts. Updated the handbook, customer and admin journeys, testing, decisions, progress and team index.

The review build, 96 Angular tests and git diff checks passed. Headless Chrome with mock data exercised the skip link, comparison dialog, Escape, removal, seal replay, RSVP and admin navigation at 320, 640 and 1280 CSS pixels. One fixed-delay desktop check saw the body after submission. Repeated desktop checks showed focus on the confirmation. The 640-pixel viewport approximates a narrower layout. Actual browser zoom, screen readers and physical devices still need review.

Preview with npm.cmd run beta:local at the printed address. See [keyboard checks](../TESTING-STRATEGY.md#keyboard-checks). Yogesh retains manual acceptance from 06. Raghav owns template and release review. All 41 registered assets still require commercial review. No new media, provider connection, deployment or push. Keep Razorpay disconnected until website completion and explicit approval.
