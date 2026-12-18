# Decision log

Source — owner planning conversation, consolidated 2026-12-17. These are product decisions. No development, spending or deployment approval is implied. Use [progress](DEVELOPMENT-PROGRESS.md) for execution state. Historical option letters alone do not identify a requirement.

## Decisions that supersede earlier proposals

- Sell hosted interactive invitations across occasions. Standalone photo and video products are excluded. Personal galleries and eligible background experiences remain.
- Standard and Premium publish automatically after customer confirmation. The earlier 24–48 hour admin review proposal was withdrawn. Exclusive remains assisted.
- Keep favorites and comparison. Remove family voting and the shopping cart. One customer owner per account. Two studio partners have separate equal administrator accounts.
- No general media library. Preserve optimized published content for renewal. Remove originals by package. Deletion and privacy rules override ordinary archival retention.
- Initial spending target is ₹0. Retail pricing is undecided. Defer real payment integration until pre-launch. Avoid speculative feature work.

## Final workflow review

| ID | Approved outcome |
| --- | --- |
| R01 | Indefinite optimized private archive for renewal with storage monitoring and deletion exceptions |
| R02 | Customer self-service for eligible changes, sensitive changes reviewed, one celebration per order |
| R03 | Verified account deletion, immediate withdrawal, scheduled launch cancellation, 30-day recovery and eligible purge |
| R04 | Preserve purchased appearance, verified technical fixes, optional visual upgrades and version recovery |
| R05 | Preparation before first full publication, reminders and recovery. Owner explicitly deferred day counts |
| R06 | Early extensions accumulate, renewal starts on reactivation, original editing cutoff remains |
| R07 | Eligible upgrade difference and credits, Exclusive quotation, preserve compatible data and working site |
| R08 | Retire from sale while preserving purchased use, renewals and draft rights. Emergency suspension available |
| R09 | Reviewed postponement, notice, preserved responses, optional reconfirmation and discretionary extensions |
| R10 | Product-based original, thanks, memory, private, inactive and custom post-event experiences |
| R11 | Unpublished expired order retained, configurable reactivation and credits, resubmit removed data |
| R12 | Selective reuse with consent, separate orders, no transfer of RSVP responses or payment information |
| R13 | Instant or scheduled publication, configurable limits, protected schedules, timezone, retry and teaser support |
| R14 | Mandatory validation and confirmation, controlled accidental publication recovery, preserve link and responses |
| R15 | Private autosave, preview, compare, discard, immediate or scheduled confirmed update, last working release preserved |

## Phase 15 delivery decisions

1. Controlled rebuild with audit, backups, migration planning, reusable components and Git history.
2. Build in 22 full-stack milestones.
3. Review major visuals and require owner acceptance between milestones.
4. Combine automated, manual, device, security, recovery and beta testing.
5. Maintain shared repository documentation for future people and agents.
6. Assess major changes for impact and cost, obtain approval, track revisions and tests.
7. Internal testing, private simulated beta, limited real orders after approval, then public launch.
8. Automated monitoring plus scheduled and incident-driven maintenance.
9. Preserve modular expansion options without implementing deferred features.
10. Consolidate, check open items, conduct design review and obtain explicit implementation approval.

## December 17–18, 2026 · Recovery and review

The owner authorized recovery, documentation updates and the four private storefront previews in the follow-up conversation. The [recovered lists](PLANNING-INVENTORIES.md) resolve missing names from phases 1, 3, 11 and 12. Preserve later decisions on adjustable extensions, lifetime eligibility from Premium, per-invitation media, automatic publication and removal of voting. The earlier prices were examples. Visual acceptance, application development, spending and release still require separate decisions.

## December 18, 2026 - storefront direction

The owner selected [Option A, Royal Indian illustration](review/storefront-review.html#a), for now. Keep the burgundy, ivory and gold storefront as the working direction. B, C and D remain available for comparison. This choice applies to the storefront only. Implementation and commercial clearance remain pending.

## December 18, 2026 - founder collaboration

After selecting A the owner asked to continue and share project conversations between founders. Proceed with milestone 01 and [branch handoffs](team/README.md). The owner will push personally. Keep private chat files and SQLite backups out of Git. Subsequent milestones require review.

## December 18, 2026 - milestone 02

The founder asked to continue after the baseline audit. The [brand proof](MILESTONE-02.md) explores the selected storefront direction. The new emblem, type, illustration and components remain proposals. No approval to publish, start database migration or spend money.

## December 18, 2026 - visual approval and milestone 03

The owner approved the Royal Indian brand proof and requested continuation. This supersedes the pending visual decision above. The owner also explicitly approved the pg driver and checked dependencies for local development. The [backend rehearsal](MILESTONE-03.md) preserves the SQLite default. No permission for live data conversion, commercial release or additional spending. Only the owner handles GitHub updates.

## December 18, 2026 - milestone 04

M04. The owner requested continuation after the founder sync. Resume the Royal Indian Angular homepage and shared public navigation locally. This supersedes the wait for milestone 04. [Review evidence](team/2026-12-18-Raghav-04.md) covers the working preview. Owner acceptance, accounts work and commercial clearance remain separate.

## December 18, 2026 - milestone 05

M05. The owner requested continuation after the homepage checkpoint. Proceed with local accounts. Simulated delivery and local operator enrollment are implementation choices for review. Real mailbox verification, provider setup, spending and release remain pending. See the [account handoff](team/2026-12-18-Raghav-05.md).

## December 18, 2026 - milestone 06

M06. The owner asked to continue after the account checkpoint. Implement local template versioning and the draft separation in R15. Saved review invitations retain their initial design and version. A manual private save leaves the guest release untouched. These implementation choices await review. See the [founder handoff](team/2026-12-18-Raghav-06.md). Autosave, product entitlements and commercial approval remain separate.

## December 18, 2026 — local milestone 07 proposals

Following the request to continue, the first two hosted website prototypes use a wedding for Standard and a birthday for Premium. Names, illustrations, editor choices and [media limits](PACKAGES-AND-ADDONS.md#local-milestone-07-review) remain provisional. Existing templates retain their settings. No pricing, paid access, customer hosting or commercial clearance was approved.

## December 18, 2026 — M08 proposed for local review

The owner requested continuation after the two hosted prototypes. Extend format and occasion browsing with a searchable [marketplace](TEMPLATE-SYSTEM.md#local-marketplace). Keep the existing three-design limit. Separate account favorites from temporary guest choices to avoid attaching a shared browser's selections to an account. Style and color tags remain provisional. See [verification](team/2026-12-18-Raghav-08.md). No price, review or package assignment was inferred for older samples.

## December 18, 2026 - M09 proposed for local review

The owner requested continuation after the marketplace. The manual first save avoids creating records while browsing. Reopened invitations now autosave privately, with version checks replacing unconditional updates. Conflict copies are private and carry no additional purchase entitlement. Raghav to review these choices and the single removal undo. See [editor](TEMPLATE-SYSTEM.md#private-editor), [database](DATABASE-PLAN.md), [retention](SECURITY-AND-PRIVACY.md) and [verification](team/2026-12-18-Raghav-09.md).

## December 18, 2026 - M10 proposed for local review

The owner asked to continue after the editor. Both website demos now offer direct simulated checkout alongside demo editing. Use verified local accounts, hosting options A4 and A7 and explicit acknowledgments to test order creation. Leave the total unset because retail pricing is undecided. No paid access, real transactions or final refund policy approved. See [journey](CUSTOMER-WORKFLOW.md#local-checkout-review), [package options](PACKAGES-AND-ADDONS.md#milestone-10-simulation), [storage](DATABASE-PLAN.md) and [checks](team/2026-12-18-Raghav-10.md).

## December 18, 2026 - M11 proposed for local review

The owner requested continuation after simulated checkout. Extend immediate publication with R13 through R15. Preserve one confirmed scheduled copy independently of ongoing edits. Rollback republishes a selected release and preserves both working changes and replies. Keep sensitive edits private pending review. Local activation catches up after downtime. See [behavior](PUBLISHING-AND-RENEWALS.md#local-publishing-review), [storage](DATABASE-PLAN.md) and [verification](team/2026-12-18-Raghav-11.md). No approval for deployment or paid hosting.

## December 18, 2026 - M12 proposed for local review

The owner requested continuation after publishing. Extend shared RSVP with individual access, private attendance correction, deadlines and optional Premium import and photo moderation. Keep management separate from invitation release rollback to avoid restoring revoked links or removed photos. Personal links, deadlines and technical limits remain provisional. See [local workflow](CUSTOMER-WORKFLOW.md#local-guest-review), [privacy](SECURITY-AND-PRIVACY.md), [packages](PACKAGES-AND-ADDONS.md) and [checks](team/2026-12-18-Raghav-12.md).

## December 18, 2026 - M13 proposed for local review

The owner requested continuation after guest management. Group each celebration with its own order and support history. Apply R06 and R07 to local simulations without inventing dates, prices or credits. Use an upgrade review until there is a matching Premium occasion. See [dashboard](CUSTOMER-WORKFLOW.md#local-customer-dashboard), [options](PACKAGES-AND-ADDONS.md#milestone-13-dashboard-review), [storage](DATABASE-PLAN.md) and [verification](team/2026-12-18-Raghav-13.md). No commercial or external action authorized.

## Authorization and amendments

The owner authorized repository documentation and cross-agent handoff after the final workflow review. Application changes remain pending. No additional general workflow questionnaire is planned.

Append changes with date, decision ID, prior rule, replacement, reason, approval source, affected documents and verification. Mark proposed, approved, deferred, rejected or superseded explicitly. Update the relevant topic and handoff together. When exact details are missing, preserve that uncertainty until the relevant decision is needed.

## December 18 local implementation

The owner requested merge recovery and continuation. [Milestone 14](team/2026-12-18-Raghav-14.md) implements independent review for changes to published names, date or occasion and for lifting restrictions. Ordinary first publication remains customer-confirmed. No production authorization or new commercial policy.

## December 18 - Exclusive review

Continuation after milestone 14 covers the local [Exclusive rehearsal](team/2026-12-18-Raghav-15.md). Use percentages until pricing approval. Preview copy and design notes stay in the private conversation. Simulated release closes the rehearsal refund window. Existing orders stay intact. These implementation choices do not establish commercial terms.

## December 18 - Local automation

Continuation after milestone 15 covers the [milestone 16 rehearsal](team/2026-12-18-Raghav-16.md). The local implementation uses private dashboard notices, a five-second to five-minute retry interval and expired-session cleanup only. These are simulation choices. Delivery providers, paid hosting clocks, customer data deletion and production operations remain separate decisions.

## December 18 - Dashboard additions

The owner requested continuation after milestone 16. [Milestone 17](team/2026-12-18-Raghav-17.md) uses opt-in aggregate guest loads and a simulated referral lifecycle. One incoming referral per account and confirmation on the next successful simulated catalogue checkout are local review choices. Reward amounts, activation and eligibility policy remain undecided. No external sharing or tracking service was enabled.

## December 18 - Collections

The owner requested continuation after milestone 17. The [nine additional hosted designs](TEMPLATE-SYSTEM.md#milestone-18-collection) are a provisional private inventory. The working mix adds a second tier for weddings and birthdays plus seven more occasions. Final names, scope, cultural review, pricing and commercial rights remain open. No third-party asset, automatic order transfer or external publication was authorized.

## December 18 - Release review

The owner requested continuation after milestone 18. [Milestone 19](MILESTONE-19.md) covers local technical checks. The commercial gate remains closed. No public deployment, private beta outreach or spending was authorized.

## December 18 - Internal beta rehearsal

Raghav assigned the remaining manual walkthrough to Yogesh so local development can proceed alongside testing. This leaves partner acceptance open.

Continued locally with disposable data and simulated purchases. [Milestone 20](MILESTONE-20.md) records internal evidence only. Partner acceptance, hosting and invitations remain pending. Pricing and real payments require separate approval.
