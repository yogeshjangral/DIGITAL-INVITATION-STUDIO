# Raghav - December 18, 2026 - Milestone 21 in progress

Started on Raghav at dc188f4. Raghav requested continued development and assigned remaining manual testing to Yogesh. Added [optional simulated pricing](../MILESTONE-21.md) for Standard, Premium and hosting. Prices remain pending by default. No live payment work or retail approval.

Changed server/api.mjs, server/checkout.mjs, server/api.test.mjs, src/app/core/checkout.ts, checkout and dashboard order panel templates and components, checkout.spec.ts, tools/beta.mjs and tools/beta-check.mjs. Updated handbook, progress, roadmap, workflow, data, package, testing, decision and handoff pages.

Passed 80 Angular tests, 17 API and rights tests, 11 temporary PostgreSQL tests with migration and recovery, review build and beta checks including changed rates after SQLite restore. Headless Chrome rendered 106.67 on the example checkout. Full visual and device checks remain open. Node still reports a module detection warning.

Consulted the Local Codex brief for INR and mobile presentation. The new functional labels were written for the studio in checkout.html and order-panel.html. No media, fonts, dependencies or samples changed. Commercial review remains pending for copy and all 41 registered files.

Preview via npm.cmd run beta:local with the optional settings in the walkthrough. Yogesh continues from test 06. Raghav owns pricing decisions and further development. No provider contact, spending, deployment, commit or push.
