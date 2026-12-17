# Milestone 01 · December 18, 2026

**Ready for owner review.** The owner asked to continue after selecting storefront A. This checkpoint preserves the application and separates work records from the runtime. Milestone 02 covers brand and design. Database work belongs to milestone 03.

## Recovery

- Raghav started at `db941ac`. Local branch `backup/pre-m01-db941ac` points there. Fetched `origin/main` at `33cdefa` had an identical tree. The local branch is not an independent off-device backup. Inspect the baseline with `git diff db941ac HEAD -- src server package.json package-lock.json`. To recover separately, create a new worktree from that commit without resetting the active checkout.
- A read-only SQLite source connection produced a consistent backup using the SQLite backup API. Reopening the backup passed integrity and foreign key checks. On the original machine it is under `%LOCALAPPDATA%\InvitationStudio\backups\pre-m01-20261218-001525.sqlite`. Restrict it like the live database. Never add it to Git. No live restore was attempted.
- For recovery, stop writers, capture a fresh backup, copy the selected snapshot as `studio.sqlite` in a new private directory and use that directory as `STUDIO_DATA` in an isolated process. Verify integrity, ownership, withdrawal state and reply counts before any switch. Keep the old directory for rollback. Never restore withdrawn invitations to public access.

## What to reuse and isolate

| Existing source | Boundary and recommendation |
| --- | --- |
| `src/app/app.routes.ts`, `features/` and `layouts/` | Keep Angular 21 routing and lazy feature boundaries. Separate shopping, customer, guest and admin permissions. The offline review file is outside the runtime. |
| `src/app/core/invitations.ts` and `core/publication.json` | Preserve existing IDs and publication evidence. Split catalog versions, purchased benefits and personal content before editing product rules. |
| `features/editor`, `features/dashboard`, `shared/experience` | Keep personalization and common display logic. Editor and dashboard both reference downloadCard. PNG rendering also feeds film frames. Retiring the download UI must preserve renderCard. |
| `opening.ts`, `record.ts`, `film.ts`, `theatre.ts` in that shared directory | Opening and recording dynamically import the same film. Isolate Mediabunny encoding and retain Three.js scene dependencies pending rights and performance checks. Compare guest, editor, demo and exports before retiring anything. |
| `src/app/core/studio.ts`, `proxy.conf.json`, `server/dev.mjs` | Keep the relative API contract and combined local launch. Add typed services behind the API before replacing callers. |
| `server/api.mjs`, `server/database.mjs` | One event row holds card content and publication state. Add private drafts and immutable published snapshots before autosave. Preserve owner checks, moderation, acceptance records, guest URLs and replies. |

Codebase Memory traced the download path. Direct searches also caught the dashboard function alias, template bindings and dynamic imports. The graph has partial parses and unresolved calls. Recheck consumers before each behavior change. No runtime files moved or dependencies removed during the audit.

## Proposed migration rehearsal

1. Use an isolated SQLite copy. Inventory tables, counts, IDs, ownership, blocked events and media references. Map users and roles, events, acceptance policies and hashes, moderation, replies, inbox, messages and subscriptions. Plan session invalidation. Never fabricate historic orders or payments.
2. Import into disposable PostgreSQL in dependency order. Preserve event IDs and links. Create a published snapshot only for eligible live entries. Quarantine invalid data and keep blocked or private pages inaccessible. Reconcile per-owner counts, reply associations, content hashes, exclusions and duplicate IDs. Test repeat imports.
3. Exercise sign-in, cross-account isolation, private edits, guest links and RSVP against the copy. Rehearse rollback with writes paused. Resolve discrepancies and obtain approval before cutover. Preserve any later writes before reverting. No PostgreSQL migration ran here.

## Evidence

Node 26.15.0 on Windows. Repeat with the project's supported Node 22 or 24 before release.

- `npm.cmd run test:rights` passed 7 API and rights tests using test data. `npm.cmd test` passed 35 Angular tests.
- `npm.cmd run build:review` passed, including 630 license metadata checks, 41 asset integrity checks and packaged notices.
- `npm.cmd run rights:status` reported 41 of 41 registered files awaiting evidence. Commercial release remains blocked. The [private preview](DESIGN-GUIDELINES.md#private-comparison) requires separate clearance.
- No provider spend, purchase, deployment or production changes. See [founder history](team/README.md) for collaboration.
