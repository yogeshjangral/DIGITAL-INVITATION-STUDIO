# Studio administration

In the local rehearsal, select Finance and then Transactions, Refunds, Pricing, Financials, Reconcile or Settlements. The first visit waits for a selection before loading records. Arrow keys move focus among the top tabs. Enter or Space activates a tab. Tab reaches the finance buttons. The integrated dashboard does not expose Finance.

The integrated administrator dashboard exposes Overview, Orders, Approvals and Audit. Published counts reflect stored releases. The simulator retains its payment tests and rights panel. The [private reconciliation function](PRODUCTION-PREPARATION.md#offline-fulfillment-and-reconciliation) runs separately and has no administrator HTTP endpoint.

The integrated staff listener reads the [hosting ledger](PRODUCTION-PREPARATION.md#order-and-hosting-checks) for totals, recent orders and lookup. It cannot grant hosting. Its published invitation count includes saved releases whose guest access has expired or been revoked. The local beta still shows simulated transactions.

The [integrated account test](PRODUCTION-PREPARATION.md#integrated-site-rehearsal) uses a fictional pre-enrolled administrator to reach the dashboard and operations queue. The separate beta preview still uses local terminal codes and the existing local authenticator. No administrator was created outside the disposable tests. Payment and pricing tools remain confined to the simulation.

An ordinary administrator sign-in opens /admin. Use My studio for personal invitations and Admin to return. A checkout or matching pending draft takes priority when signing in to continue work. The dashboard destination does not grant permissions.

Use Tab to reach the current Studio operations tab. Left and Right wrap through the sections. Home and End go to the first and last tab. Press Enter or Space to open the focused section, then Tab to reach its panel and controls. Moving focus alone preserves the current form. Finish unsaved work before opening another section.

In **Studio operations → Settlements**, compare the four fictional batches on Day 3 and Day 4. Open a breakdown to inspect fees and credit timing. The summary always covers every batch. Filters only narrow the list. This tab uses fixed examples and cannot access a bank or change an order. See the [exercise](MILESTONE-21.md#fictional-settlements).

For C1 [local reconciliation](MILESTONE-21.md#local-reconciliation), use Reconcile with fictional statement rows. Check individual discrepancies even when the net difference is zero. This exercise never authorizes a payment or refund.

For C6 [simulation documents](MILESTONE-21.md#simulated-invoices-and-credit-notes), search Transactions by document reference or downloaded filename. A priced success offers its invoice. A completed priced return offers the credit note. Audit records administrator requests, without confirming that a file was saved.

Open [Financials](MILESTONE-21.md#financials-and-csv) for C5 simulated sales and estimated profit by purchase month and package. The C6 summary CSV includes private cost estimates. Check how many orders have costs before interpreting profit.

[C2 catalogue refunds](MILESTONE-21.md#catalogue-refund-simulation) appear in Refunds. One non-owner administrator endorses and another confirms. Review reasons remain internal. Transactions displays completed simulated returns. Keep Exclusive decisions in the existing private conversation.

[C1 transaction review](MILESTONE-21.md#transactions-and-simulated-receipts) lists simulated catalogue attempts and completed Exclusive payment and reimbursement steps. Amounts reflect the original checkout. The filtered sum excludes pending prices, inconsistencies and percentage entries.

[C3 simulated pricing](MILESTONE-21.md#admin-pricing-and-direct-costs) supports direct cost estimates and independent review. Open Pricing for pending proposals and Audit for decisions. Both submissions require a reason.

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
