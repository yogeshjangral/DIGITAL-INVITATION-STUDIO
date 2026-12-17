# Proposed data model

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

## Invariants to test

1. Two orders sharing a template cannot read or mutate each other's private state. New catalog prices cannot rewrite past purchases.
2. Keep primary URLs unique and preserve redirect history. Resolve the current invitation access policy before serving a snapshot.
3. Publishing switches a single live reference only after validation. Failed or repeated jobs preserve the prior site and original first-publication date.
4. Hosting extensions cannot silently grant editing. Deletion requests override scheduled publication and routine archival retention.
5. A retired master remains available to eligible purchases. Prevent deletion of referenced content. Track cleanup eligibility separately from active rendering dependencies.
6. Critical administrative approvals require distinct actors. Link both Exclusive payments to one order.

Before migration inventory current SQLite data, back up, map identifiers and media, rehearse against a copy, reconcile counts and relationships, verify rollback and obtain approval before touching live data.
