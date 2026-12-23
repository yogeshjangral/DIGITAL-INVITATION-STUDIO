# Launch decisions for founder review

Updated 21 December 2026. Raghav supplied base prices for both hosted tiers and an assisted Exclusive quote range for private rehearsal. All eleven hosted base calculations matched. The local storefront now displays estimates using the supplied figures. They are visible in the browser bundle. Review them before publication. No customer offers, policy dates or live connections were activated. The [decision log](DECISION-LOG.md) records settled product direction. Use this sheet to identify the remaining choices without reopening that direction.

## Recommended first release

| Area | Proposed operation | Required before accepting real orders |
| --- | --- | --- |
| Packages | Offer cleared hosted designs only. Keep Exclusive work on an assisted quote. | Confirm the sellable designs, inclusions, final payable totals and effective window for each tier. Confirm taxes and invoice contents with the business reviewer. |
| Hosting | Quote the base package and optional extra months separately. Count paid hosting and editing from first publication. Preserve the edit cutoff after renewal. | Standard includes two months and Premium four. First publication is due within 60 days of confirmed purchase. Editing ends with the original included period. The monthly rate is recorded privately. Confirm extension limits, reminder lead time and late renewal terms. Decide how to treat preparation expiry. |
| Lifetime | Leave the Premium lifetime price null until the service duration, storage obligations, prior-month credits and exit terms are settled. Never offer it on Standard. | If offered, approve the price and wording. Cover any Exclusive lifetime option in its own agreement. |
| Cancellation | Keep abandoned or declined checkouts out of fulfillment. Reconcile an uncertain payment before offering another attempt. | Define cancellation after capture, eligibility before and after publication, response times and escalation. |
| Refunds | Explicitly undecided. The two-administrator workflow remains a simulation. | Approve eligibility, deadlines, partial amounts, original payment route, disputes, credit notes and effects on hosting. Confirm whether and when to revoke access. |
| Data | Keep optimized invitation content for renewal subject to deletion. Keep private uploads out of the template library. Respect the agreed 30-day account recovery period. | Set package-specific original removal, guest reply and photo retention, audit and invoice retention, backup expiry and deletion exceptions. Verify purge and restore together. |

## Price rehearsal

1. Fill a private copy of the [policy form](hosting-policy.example.json) using the [field definitions](PRODUCTION-PREPARATION.md#policy-inputs). Keep the file and any output containing prices outside the shared checkout.
2. Run `npm.cmd run check:policy -- "C:\private\hosting-policy.json"`. The default check reports field names or a calculation failure without printing prices. Add `--preview` after the path only in a private terminal to print sample totals in INR paise.
3. Compare the base purchase, base plus one month, single-month extension, purchase with lifetime and standalone lifetime upgrade. A null total means that scenario is unavailable. The preview uses a hypothetical acceptance at the start of the policy window. It does not check today's availability, record consent, reserve an order or enable checkout.
4. Record the agreed document version, owners and dates privately. Match the customer terms, payment records and fulfillment rules before enabling each offer. Tax, credits, discounts, refunds and bespoke quotes are outside these sample totals.

## Remaining evidence

- [Rights](../rights/2026-12-19-release-evidence.md). Prioritize direct invitation name overlaps. Check supporting documents for the mark, imagery, recordings, font use, artwork and finished exports. Replace unsupported content only after scope and design review. Recheck the release fingerprint after project changes.
- [Acceptance](TESTING-STRATEGY.md). Record actual device, browser, assistive technology, zoom level and outcome. Verify the comparison dialog and guest invitation with a keyboard and screen reader, then retest a real phone in both orientations. Retain separate human approval for the refund exercise.
- [Launch services](PRODUCTION-PREPARATION.md). Keep payment, mail, hosting and external systems disconnected until launch authorization. Confirm restore, rollback, monitoring, fulfillment and reconciliation against authorized services before opening sales.
