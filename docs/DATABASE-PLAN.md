# Proposed data model

The [purchase tables](../server/postgres/hosting-orders.sql) store a frozen reservation per attempt and a receipt per successful order revision. The separate [worker login](../server/postgres/fulfillment-grants.sql) can insert and read these records. The two listener roles cannot read them. The updated file is for new databases. An older installation needs a separate migration. The protected restore compares both new tables, including a retained receipt. See [worker access and exception handling](PRODUCTION-PREPARATION.md#offline-fulfillment-and-reconciliation).

The [hosting schema](../server/postgres/hosting-orders.sql) adds a single immutable order per event and revisioned changes with unique fulfillment references. Apply it before site-grants.sql. The site role has read access only. Tests use a fixture writer to insert records. The studio archive includes both tables, including retained evidence for a removed event. Commercial retention and the production writer role remain open. See [order and hosting checks](PRODUCTION-PREPARATION.md#order-and-hosting-checks).

The [site grants](../server/postgres/site-grants.sql) give a separate studio_site role access to the invitation and guest tables and selected user columns. No session, credential or payment writes are granted. The local PostgreSQL rehearsal provisions this role separately from studio_accounts and studio_app. Follow the [integrated site rehearsal](PRODUCTION-PREPARATION.md#integrated-site-rehearsal) for connection ownership.

The logged account_private.factor_steps table tracks one accepted authenticator period per enrolled administrator. Only the account role receives read, insert and period update grants. A fresh schema-only studio restore skips this table. Follow [administrator recovery](PRODUCTION-PREPARATION.md#integrated-site-rehearsal) before reopening access.

The [account grants](../server/postgres/account-grants.sql) create account_private.buckets separately from the studio schema. Only the account role needs access to this temporary verification and quota state. The studio backup omits it. Recreate it empty after restoration. See [restart behavior](PRODUCTION-PREPARATION.md#customer-account-service).

See [production preparation](PRODUCTION-PREPARATION.md) for the optional change history migration, account-specific grants and encrypted snapshot commands. The disposable PostgreSQL API database now tests both SQL scripts. The separate recovery fixture uses the base schema and the two-operation rehearsal journal. No changes were applied to a persistent database.

PostgreSQL startup checks the schema up to five times for connection refusal, connection reset, timeout code ETIMEDOUT or server startup code 57P03. Delays are 250, 500, 1000 and 2000 milliseconds plus connection time. Authentication and incompatible schema errors stop startup immediately. PostgreSQL mode never falls back to SQLite.

The transaction adapter discards a broken client or one whose COMMIT failed. It preserves the original error if rollback also fails. A lost response alone cannot tell callers whether a write committed. The scheduler reads the queue again on the next tick. The adapter does not automatically repeat a transaction.

The local PostgreSQL pool reports idle connection failures without printing database errors or credentials. The pool removes the disconnected client, and later requests can open a fresh connection. The [outage rehearsal](MILESTONE-03.md#temporary-postgresql-outage) checks continued scheduler operation across a controlled stop and start of the disposable database. It does not replay failed customer writes.

The [fresh cluster exercise](MILESTONE-03.md#recovery-conflicts) replays a fictional deletion and cancellation before granting application access. Replay checks the affected invitation and publication records together. A conflicting second change rolls back the first. A [temporary journal](MILESTONE-03.md#recovery-journal) records both changes outside the dump and checks their completeness against a source checkpoint. The test tables exist only in the disposable fixture database. Production still needs ongoing change capture, an independent protected copy, retention decisions and conflict review. Keep production publication workers offline until post-backup changes have been reconciled and verified.

The [local recovery rehearsal](MILESTONE-03.md#december-19-recovery-check) excludes session rows from the PostgreSQL dump. Restored users must sign in again. The application role leaves administrator status to the database default on signup and can update only credentials on users, card content and publication state including timestamps on events, and status and timestamps on inbox tickets.

The order_pricing table links a successful simulated order to the immutable pricing_history revision read during checkout. It is written in the checkout transaction. That revision stores the active plan even if another proposal was pending. Startup rates and older orders have no link. SQLite adds the table on startup. PostgreSQL import allows earlier sources without this table. The rehearsal includes the link in backup comparisons. GET /api/admin/financials returns aggregates with paise encoded as decimal integer strings.

Catalogue refund_steps references a successful simulated checkout by order ID. The order and revision pair prevents competing decisions from both succeeding. The API writes a step, audit record and any notification in one transaction. Only the latest action and revision go into the customer order summary. Completed refunds derive their full amount from the original snapshot. SQLite adds the table at startup. The fresh PostgreSQL rehearsal covers import and restore, including older SQLite sources without refund_steps.

The C3 rehearsal appends a pricing_history row and studio_audit entry in one transaction. A unique next revision prevents stale decisions. SQL NULL active inherits startup settings, JSON null explicitly removes prices, and an approved plan holds integer paise for rates and private costs. Each pending proposal belongs to its submitting actor. SQLite adds the table on startup. The fresh PostgreSQL rehearsal includes import, insert permissions and restore checks. Older SQLite backups may omit the table.

[Milestone 21](MILESTONE-21.md) keeps the existing simulated_checkouts schema. A priced snapshot adds quote with currency INR and integer paise for base, hosting and total. The existing total field mirrors quote.total. Unpriced rows retain null total and omit quote. Discounts remain null. No payment ledger or migration was introduced.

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
