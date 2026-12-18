# Proposed data model

Milestone 13 adds order_activity after simulated_checkouts and inbox. GET /api/orders returns each successful checkout with its original selection, calculated hosting options, ordered changes and linked request status. POST /api/orders validates ownership, active invitation, revision and eligibility before recording a confirmed simulation or local request. The event lock serializes changes with deletion and moderation. The order and revision form the primary key. A stale confirmation requires refresh. Support and quote requests create a linked inbox record in the same transaction.

The working draft, release history, guest records and purchase snapshot are unchanged. Deleted invitations keep read-only order history. Restart the updated SQLite API. Temporary PostgreSQL import accepts older backups without the table. The rehearsal checks the new rows in migration and dump restoration.

Milestone 12 adds guest_rules, guest_list and guest_photos. Restart the matching API. Older code ignores restrictions and deadlines. Never serve an upgraded database with an older API. Import accepts older databases without the three tables. The owner-only POST /api/guests endpoint uses an invitation-specific revision separate from draft saves. Personal replies use the matching guest record ID, shared replies get independent IDs. Event locking serializes attendance, access changes and moderation. Removing a reply cascades to its photo. Deleting an invitation also removes its list and settings.

The public invitation read checks publication, restrictions and the optional personal token. Reply writes recheck the deadline and access. Photos have guest consent and optional host approval timestamps. No private notes, guest list or personal tokens are in the public response. Neither the public card nor calendar exports include recipient names from the guest list.

Milestone 11 adds publication_queue and SQLite release history. Restart the matching API. Avoid opening the same database with older builds that cannot cancel scheduled work. PostgreSQL uses fresh rehearsal schemas only. Import preserves release revisions and pending copies, checks matching live evidence and resets the identity sequence. Previously published SQLite cards can seed history only when their current snapshot matches prior approval. Older overwritten versions cannot be reconstructed.

POST /api/publication handles owner review and revision-checked actions. Scheduling stores the private copy, content digest, absolute time, chosen zone, consent time and terms version. The scheduler locks the event before checking the queue again. Activation, publication evidence, guest snapshot, event revision and queue deletion commit together. An older release restored to the same URL becomes a new history entry. Deleting the invitation removes releases and queued content by cascade. Establish production retention and backup restore safeguards before deploying an automatic scheduler.

Milestone 10 adds simulated_checkouts in SQLite and fresh PostgreSQL rehearsals. Restart the API before testing. POST /api/checkout/simulate binds one attempt reference to the signed-in account. A unique owner and attempt pair protects concurrent retries. The server derives the tier and stores the version, included features, hosting choices, unpriced total, terms, acknowledgments, outcome and time. Only success writes an order reference and private event together. Repeating the same request returns the original identifiers. A changed selection under that reference fails.

GET /api/orders returns that owner's successful simulations. The event ID is historical so deleting an invitation retains the order without retaining its card or recreating it on replay. The importer supports old copies without this table. Review financial record retention, provider verification and production migration separately.

Milestone 09 uses the numeric events.updated value returned by GET /api/events as a revision. Existing invitation writes, including deletion, must echo updated. Under a SQLite immediate transaction or PostgreSQL row lock, the API checks ownership and rejects stale or missing revisions with HTTP 409. Saves and moderation advance the value by at least one millisecond. Reload old tabs after restarting the API. No schema change.

POST /api/events/draft updates only the private card and revision for an existing invitation, whether published or private. A live SQLite invitation must have a verified snapshot before the first private edit. PostgreSQL uses its existing release records. Neither path publishes a draft. A conflict copy creates a private event with its own ID and no replies or live link.

Milestone 08 adds a favorites table keyed by owner and design in local SQLite and the disposable PostgreSQL schema. Account deletion cascades to these rows. The importer accepts older copies without the table and checks row fingerprints when present. Restart the updated API to initialize SQLite. The PostgreSQL schema targets fresh rehearsal databases only.

The [initial PostgreSQL schema](../server/postgres/001.sql) covers existing local API records and confirmed release snapshots. The [migration rehearsal](MILESTONE-03.md) uses temporary databases. The wider product model below remains conceptual.

| Area | Records and relationships |
| --- | --- |
| Identity | Account, verified identity, session, role, owner, administrator and second-factor enrollment |
| Catalog | Occasion, template, immutable version, tier, offer, add-on eligibility, price and retirement state |
| Orders | Account to many orders. Each purchase binds one celebration to an order ID, purchased terms, entitlements and policy acknowledgments |
| Financial history | Simulated events in development. Later separate installments, credits, adjustments, refunds and status history |
| Invitation | Stable identifier, owner, purchased version, working draft, confirmed schedule, live snapshot and archived releases |
| Access | Unique link, redirect history, guest-specific access and visibility settings |
| Time | Preparation, recovery, scheduled time and zone, first publication, original edit cutoff, hosting expiry, lifetime flag and adjustments |
| Media | Original, optimized variant, rights evidence, owner, snapshot references, retention category and deletion state |
| Guests | Invitation-scoped guest groups, attendance by function, deadline, wishes, uploads, moderation and consent |
| Operations | Exclusive brief, milestones, revisions, approvals, support ticket, audit event, notification and retryable job |

## Local snapshot compatibility

The card JSON includes `templateVersion`. SQLite adds `live_cards` and the `guest_cards` view. Older records remain intact. Guest reads require a published, unblocked record matching the latest owner acceptance hash. For a legacy record without a snapshot, the first private save copies the verified live bytes before replacing the working card. Missing or inconsistent publication evidence requires review. SQLite keeps the current snapshot only. Temporary PostgreSQL uses its existing releases table. Import verifies the SQLite snapshot separately from the working draft.

Use `POST /api/events/draft` to save private changes on a live invitation. Normal publication still requires rights confirmation. The older SQLite API reads `events.card` directly and could expose working edits. Keep old checkouts on independent databases and use a matching pre-change backup for rollback.

## Invariants to test

1. Two orders sharing a template cannot read or mutate each other's private state. New catalog prices cannot rewrite past purchases.
2. Keep primary URLs unique and preserve redirect history. Resolve the current invitation access policy before serving a snapshot.
3. Publishing switches a single live reference only after validation. Failed or repeated jobs preserve the prior site and original first-publication date.
4. Hosting extensions cannot silently grant editing. Deletion requests override scheduled publication and routine archival retention.
5. A retired master remains available to eligible purchases. Prevent deletion of referenced content. Track cleanup eligibility separately from active rendering dependencies.
6. Critical administrative approvals require distinct actors. Link both Exclusive payments to one order.

Before migration inventory current SQLite data, back up, map identifiers and media, rehearse against a copy, reconcile counts and relationships, verify rollback and obtain approval before touching live data.

## Local administration

SQLite and temporary PostgreSQL store approval state in review_cases and action history in studio_audit. Import and recovery include both tables. Review reasons and account references are sensitive. Keep backups private. Production retention and audit integrity controls remain pending.

## Exclusive history

The exclusive_steps table records ticket, sequential revision, actor, action, private note, order reference and time. A signed-in custom brief starts the history. Existing upgrade requests can start at the proposal through order_activity. An inbox row lock or SQLite write transaction serializes decisions. Import and dump restoration cover this table. Older backups without it remain supported. No payment credentials or real amounts are collected.

## Local automation storage

publication_retries references the queue by event with cascading removal. A savepoint inside the event transaction rolls back incomplete publication writes before recording a delay or validation failure. notifications stores the account, kind, optional reference, timestamp and read flag. A notification commits with the action that created it. Neither guest keys nor message contents belong in the feed. Both tables are included in temporary PostgreSQL import and dump restoration. Older backups can omit them. Keep restored stores isolated before starting a worker because overdue schedules can activate.

## Dashboard counters and referrals

invitation_views holds one enabled flag and total per opted-in event and cascades on deletion. referral_codes maps an owner to a unique random code. referrals records one incoming link per invited account and an optional unique confirmation order. Simulated checkout updates the pending record and writes both private notices within its transaction. Temporary PostgreSQL migration and restore include all three tables. Older backups may omit them.
