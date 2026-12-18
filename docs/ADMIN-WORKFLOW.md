# Studio administration

Two equal studio partners use individual accounts and mandatory TOTP. No shared credentials. Critical actions require approval by the other administrator. Prevent self-approval and record actor, scope, reason, result and reviewer.

## Operating responsibilities

| Area | Responsibilities |
| --- | --- |
| Catalog and CMS | Categories, products, demos, offers, navigation, reviews, content, recommendations and visibility |
| Template management | Configure approved masters, develop new masters separately, version, clear rights, preview and roll back |
| Orders | Lookup by order ID, customer history, upgrade quotations, payment status, credits and eligible refunds |
| Invitations | Support mode, inspect draft versus live, authorized corrections, links, rescheduling, recovery, pause and renewal |
| Exclusive projects | Consultation, private files, Kanban tasks, revisions, acceptance, balance, release and support |
| Guest management | RSVP support, permissions, moderation and abuse handling |
| Operations | Health, storage, backups, incidents, spending thresholds, privacy requests, analytics and monthly reports |

These groups summarize the planned 54-module admin scope. See the [54 modules by group](PLANNING-INVENTORIES.md#studio-scope) for staged planning.

## Review queues

- Standard and Premium initial publication is automatic. Sensitive edits, exceptional reactivations, extension requests and unsupported customizations enter review.
- Inspect affected orders before retiring products or applying changes. Preserve purchased benefits. Require independent signoff for critical changes, new masters, major updates and refunds. Commercial clearance remains a separate gate.
- Allow authorized intervention on live invitations. Use scoped support access, preview, reason tracking and recovery history. Protect unrelated customers.
- Maintain help articles, rule-based guidance, support tickets and WhatsApp escalation. Keep private project details outside public examples.

## Maintenance

Monitor broken links, uptime, errors, publishing failures, storage, costs and backups. Add payment monitoring only with the approved integration. Allow isolated maintenance without taking working invitations offline. Automate eligible cleanup, alert on failures and roll back supported bad releases. Test restores. Track bugs and monthly operating trends in the [progress record](DEVELOPMENT-PROGRESS.md) or the approved issue tracker.

## Exclusive rehearsal

Use Design requests and messages in Admin. Search by subject or order ID. Include scope, consultation plan, timeline and revision allowance in the proposal. During design, share a private text proof for each version. Wait for acceptance, balance and owner authorization before simulating release. For refunds, record the reason for endorsement and have a different administrator confirm the full simulated return. Neither reviewer may own the commission. Review step records in Audit and keep consultation details inside the thread.

## Local automation

Check Overview for pending retries and paused releases. A retry runs automatically after the recorded delay. Ask the owner to correct and reconfirm a paused release. The API checks for expired sessions on startup and about once a minute. Customer drafts, guest replies, media and purchased archives have no new automatic deletion policy.

## Referral rehearsal

Refresh Admin Overview for pending and confirmed referral counts. These aggregate simulation totals have no revenue or payout value. No reward campaign is active.
