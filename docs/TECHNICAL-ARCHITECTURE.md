# Technical architecture

## Baseline and target

**Implementation update** · [Milestone 03](MILESTONE-03.md) introduces a shared async storage boundary and an opt-in local PostgreSQL adapter. SQLite remains the persistent default. The migration has been rehearsed in temporary databases only.

The [existing README](../README.md) describes an Angular 21 editor with Node and local SQLite. Verify dependencies, routes, database and test coverage in milestone 01. Run the existing combined frontend and API with `npm.cmd start` when authorized. Keep local and production credentials separate.

The target is a modular repository with Angular and TypeScript, Tailwind, a Node TypeScript backend and PostgreSQL. Preserve Git history and data. Audit reuse on a separate branch before retiring standalone exports. Plan a backed-up SQLite migration, reconciliation, rollback and restore rehearsal. No migration has been executed as part of planning.

## Intended responsibilities

- Frontend — storefront, checkout, editor, guest renderer, customer and admin areas. Share technical rendering across demo, preview and live pages with explicit data boundaries.
- Server — validate ownership, entitlements, checkout state, lifecycle dates, approvals, publication and guest operations. Separate catalog configuration from purchased versions.
- PostgreSQL — authoritative relational records and persistent work queue for schedules, reminders, retries and eligible cleanup. See [proposed entities](DATABASE-PLAN.md).
- Publishing — validate one confirmed snapshot, prepare optimized media, make the complete release available together and retain rollback. Protect access even when content is cached. Repeated jobs must avoid duplicate publication, charges and messages.
- Media — local storage for development. Evaluate R2 or another approved provider before deployment. Keep reusable assets and private uploads separate. Enforce [retention](SECURITY-AND-PRIVACY.md).
- Interaction — evaluate Three.js and GSAP subject to rights and performance review. Provide fallback experiences. Evaluate server-sent events or WebSockets with periodic refresh for status updates.
- Integrations — simulated checkout and notification delivery during development. No gateway code before the approved pre-launch phase. Manual WhatsApp support first. Real delivery, monitoring vendors and paid resources need approval.

Independent workers should recover scheduled jobs after restarts. Prioritize time-sensitive publication over routine cleanup. Plan permission-checked live updates for RSVP, support, orders, publication and partner tasks, with reconnection and missed-update recovery. Refresh analytics and infrastructure metrics periodically.

## Environments and collaboration

Local development, shared staging and isolated production. Planned path is feature branch → develop → staging checks and partner review → protected main → approved release with rollback. Verify actual branch protections first. Use test fixtures outside production. Keep the data recovery plan independent of Git.

Start code work with [Codebase Memory instructions](../AGENTS.md). Verify paths, dynamic imports, template bindings and API strings directly. Never rely on the graph alone to infer business intent or feature completion.
