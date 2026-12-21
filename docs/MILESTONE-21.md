# Milestone 21 · Local pricing and payment simulations

The [server-only fulfillment tests](PRODUCTION-PREPARATION.md#offline-fulfillment-and-reconciliation) exercise reservation, confirmed capture, replay, renewal and reconciliation with fictional records. They are separate from the local gateway and provider activation. The [blank policy](hosting-policy.example.json) can be checked with npm.cmd run check:policy. It has no commercial defaults.

For a full local pass, run `npm.cmd run test:local`. The [batch guide](TESTING-STRATEGY.md#combined-local-checks) explains the stage results and separate commercial blockers. See the [latest combined rehearsal](team/2026-12-19-Raghav-21-local-batch.md) for the recovery journal and verification results.

## Interrupted checkout

The [checkout recovery test](team/2026-12-19-Raghav-21-checkout-retry.md) drops the browser response after a successful local simulation. On refresh the same checkout uses the pending reference for the same account, design and version. Confirmation still requires deliberate input. The server compares a retry to the original selection and quote. A mismatch with a committed order returns a conflict. Review the original order on the dashboard before choosing a different purchase.

## Fictional settlements

Sign in as a local administrator and open **Studio operations → Settlements** at `/admin`. Select **missing** on Day 3 and expand Batch C. It was due on Day 2. Change to Day 4 to show all four batches again. C received ₹976.40 late. D is still ₹1 short. The overdue total falls from ₹977.40 to ₹1. Batch B remains within schedule and is counted separately. Switching tabs discards the view. No customer or gateway records feed this display.

Run `npm.cmd run demo:settlement` in a terminal. No keys or accounts are needed. The two tables show four batches on exercise days 3 and 4. A matches after a full refund. B remains pending through day 4. C is missing on day 3 and arrives late on day 4. D is short by ₹1. Difference means received minus expected.

The example charges 2% per payment and 18% on that fee, each rounded half up to whole paise. A refund subtracts the full purchase without reversing fees in this exercise. These are fictional assumptions. The model expects one credit per positive batch. It flags multiple credits and negative balances for review and lists unassigned movements and unmatched credits separately. It does not carry balances forward.

Run `npm.cmd run test:settlement` for isolated checks or `npm.cmd run test:beta` to replay a separate batch before and after restoring studio data. Two ₹106.67 payments less one ₹106.67 refund, ₹4.26 fees and ₹0.76 simulated tax leave ₹101.65. Credits are synthetic inputs replayed in memory. Browser checkout remains unchanged.

The owner deferred Razorpay until the whole website is complete. Notify Raghav and wait for approval before connecting even in test mode.

## Payment gateway rehearsal

Run `npm.cmd run test:gateway` for eight isolated event tests. Run `npm.cmd run test:beta` to include the built app, local API, disposable gateway ledger and database restore. Use fictional data only. No credentials, provider account or network listener for payment events are needed.

1. The automated buyer reserves an attempt for a priced fictional order. The separate SQLite ledger binds the account, attempt, payment reference, INR amount and checkout selection. Declines and cancellations create no order.
2. The test signs fictional event bodies with a temporary key. An authorization keeps the order pending. A valid capture permits submission to the existing simulation endpoint. Conflicting final states, reused event IDs with changed contents and mismatched details fail. Repeated captures and late authorizations leave the first result intact.
3. The rehearsal deliberately loses a successful checkout response. It closes and reopens the ledger, repeats the capture and retries checkout with the original attempt. Each buyer must still have one order and one invitation.
4. Confirm two ₹106.67 purchases match at ₹213.34 net. The second buyer requests a return. Two temporary administrators sign in with TOTP. The first endorses the request and must receive a refusal when attempting final approval. The second completes the simulated return.
5. Before the gateway reports the return, expect exactly one missing refund and a ₹106.67 difference. Deliver the signed full refund twice. The payment stays intact and the statement adds one refund with a distinct ID. Wrong orders, partial amounts and refunds before order creation fail.
6. Restore the studio database under changed prices while keeping the separate gateway ledger. Both before and after restore, expect three matching movements, ₹106.67 net and zero difference. Compare the first buyer’s invoice and second buyer’s credit note with the originals. The automated reviewers exist only in disposable test data.

The gateway is a test fixture under tools. The ordinary browser checkout still lets testers select the outcome. The fictional event format, temporary keys and local retry exercise establish no provider compatibility or real verification. There is no production callback endpoint, retry service, settlement feed or gateway refund integration. Provider selection, test credentials, provider-specific checks, retail terms and activation remain open.

Prices stay pending without configuration. This opt-in rehearsal uses fictional values. No payments, discounts, tax calculations, commercial invoices or hosting services are activated.

## Admin pricing and direct costs

Start the updated API with `npm.cmd start` and use two separate fictional TOTP administrator accounts in different browser profiles on the same local database. Follow the [administrator setup](../README.md). Open [Admin Dashboard](http://localhost:4200/admin) → Studio operations → Pricing.

1. Enter rupees with up to two decimal places for each website package, one extra month and the Premium lifetime upgrade. A test price of 1.01 and cost of 1.10 should show a ₹0.09 loss. Zero costs are allowed. Profit is a per-item estimate before tax, fees and overhead.
2. Give a reason and submit. Open Pricing as the other administrator and select Reload pricing. Compare current and proposed amounts. Give an independent reason and approve or reject. Only the second administrator can decide. Stale revisions require reloading.
3. Reopen checkout to see approved prices. Verify that existing orders retain their original totals. Check Audit for both actions. The Pricing tab handles its own reviews separately from invitation approvals.
4. To revert to pending prices, propose removing test prices and have the other administrator approve. Before the first approval, startup settings supply any configured prices. An approved plan or removal overrides startup settings on that database, even after restart. To restore earlier amounts, submit them again.

The pricing API uses integer paise. Only administrators receive costs and reasons. Public checkout reads only the four effective prices. The disposable walkthrough below uses a fresh database.

## Walkthrough

Use a fresh PowerShell window at the project root. Set four positive whole numbers in paise for Standard, Premium, each A4 month and the A7 lifetime upgrade, in that order.

```powershell
$env:STUDIO_TEST_RATES = '10001,20002,333,4444'
npm.cmd run beta:local
```

Open the printed address and follow the [local registration steps](MILESTONE-20.md#partner-walkthrough-still-to-run). Use fictional accounts. Open /checkout/marigold-veranda?extra=2 and expect ₹100.01 plus ₹6.66 for a simulated total of ₹106.67. On /checkout/moonlit-regatta?extra=lifetime expect ₹200.02 plus ₹44.44 for ₹244.46. These are arithmetic fixtures only.

After a simulated success, open the order in the dashboard and compare its original total. A decline or cancellation creates no order. Later hosting changes are separate simulations. Exclusive continues to use percentages.

Type exit in the beta terminal to discard this session. Close that PowerShell window or run `Remove-Item Env:STUDIO_TEST_RATES` before restarting for pending prices. Existing running sessions do not pick up code or configuration changes.

## Developer notes

GET /api/checkout/rates returns the four public simulation inputs or null. Malformed settings block new checkout. Production mode ignores the setting. The Angular summary and server use testQuote in src/app/core/checkout.ts. POST /api/checkout/simulate validates the design and hosting options, calculates the amount independently and compares it with the reviewed breakdown. Changed amounts require reloading checkout. After a lost response, retry the same attempt or check the dashboard before starting another order.

The server resolves an existing attempt against its saved breakdown before looking at current rates. The unique owner and attempt pair still prevents concurrent duplicate orders. The recovery rehearsal restores the original ₹106.67 order under different rates. See the [test report](team/2026-12-18-Raghav-21-pricing.md).

Approved retail terms, provider integration, commercial invoices, settlement and real refunds remain open.

## Transactions and simulated receipts

Run the updated local API and app together. Use fictional records on the same database for both roles.

1. As a customer, simulate a decline, a cancellation and a successful catalogue purchase. From the dashboard expand the successful order and choose **Download simulated receipt (.txt)**. Verify the original order reference, UTC time, template, version, package, hosting and price. A purchase without configured prices should say the price is pending.
2. Change the simulated hosting selection later. Download again and confirm the original checkout terms remain unchanged. The text file contains no contact details, guest link, private conversation or internal costs. It is a testing artifact only.
3. As a TOTP administrator open Studio operations → Transactions. Search by order reference or package and filter by outcome. Only successful catalogue orders have **View order**. A repeated confirmation with the same attempt should appear once. Declines and cancellations have attempt references and contribute nothing to the total.
4. Compare a simulated Exclusive deposit and balance against their conversation. Each represents 50 percent. Completed reimbursements show −50 or −100 percent. Pending requests do not count as reimbursements. These entries stay separate from INR amounts.
5. Use **Refresh** to fetch new activity. Filters apply to the entire response, with 20 matches displayed per page. Needs review identifies inconsistent stored checkout breakdowns. Those rows do not contribute to totals or produce customer receipts.

GET /api/admin/transactions reads checkout attempts, completed catalogue refunds and Exclusive steps in one query. It returns only time, reference, type, tier, percentage and validated amount or review status. The local implementation loads all activity into the admin browser. Server-side pagination, provider verification, settlement matching and tax invoices remain open.

## Catalogue refund simulation

Use the updated local app and API with one fictional customer and two separate TOTP administrators on the same database. Duplicate orders and service issues are rehearsal scenarios. Retail eligibility and final policy remain undecided. Exclusive continues in its private conversation.

1. In the customer dashboard open a successful Standard or Premium order, expand **Refund review**, select the issue and confirm. Submit once. The order should show that it awaits review.
2. As the first administrator open Studio operations → Refunds. Verify the original order and amount. View order opens Orders. Return to Refunds, choose Review request and enter an internal reason. Try declining the request. The customer should receive a private update and can submit a new request after reloading.
3. Endorse the new request. The same administrator cannot complete it. As the other administrator, refresh Refunds, check the first review and confirm the simulated full refund. Neither administrator can review their own purchase.
4. Refresh the customer dashboard. Check the status and notifications. The original receipt, invitation access and publication remain unchanged. Internal reasons stay in the admin workflow. The completed refund cannot be repeated.
5. Filter Transactions by the order reference. A priced purchase and full return should show the original gross amount, the same refund amount and zero net. Filtering only to refunds gives a negative net. Unpriced orders stay pending in the totals. Exclusive percentages stay separate. Audit records each step.

Only the original checkout is covered. No partial returns, payment provider calls, service cancellations or changes to hosting, referral history or publication are performed. Test pricing changes after purchase do not change the amount.

## Financials and CSV

Open Admin Dashboard → Studio operations → Financials in the updated local app. Select all months or one UTC purchase month. Refresh to fetch changes. The report covers Standard and Premium simulations. Exclusive percentages, failed attempts and later hosting changes are excluded.

1. With the second administrator, approve a fictional Standard price of ₹100.01 and a direct cost of ₹99.99. Complete a new Standard order without extra hosting. Gross and net sales should increase by ₹100.01 and estimated profit by ₹0.02.
2. Change the test plan. Earlier costs should stay fixed. Extra hosting uses the original monthly cost times the month count. Premium lifetime adds only its original upgrade cost to the package cost.
3. Complete a simulated full refund. The original purchase month now includes ₹100.01 in refunds for this order. Its net sales fall to zero. Its direct cost remains ₹99.99, producing a ₹99.99 loss. The simulation records no cost recovery.
4. Check an order with startup prices. Older orders and startup prices have no cost link. Priced orders without costs contribute to sales but are excluded from profit. Unpriced and inconsistent records are counted separately. A dash means unavailable. A known zero displays as ₹0.00.
5. Download the selected summary CSV. Compare its combined row and two package rows with the screen. The combined row already includes both packages. Amounts use decimal INR. Unavailable values are blank. The file contains no customer identities or order references. Keep cost reports private.

Estimated profit equals net sales for orders with known costs less their direct costs. It excludes fees, taxes and overhead. Earlier months can change when a refund completes.

## Simulated invoices and credit notes

Use a priced fictional catalogue order on the updated local app and API. Both documents are standalone HTML files for testing. No money is due. The app does not issue tax invoices.

1. As the customer, open the dashboard order panel and choose **Download simulated invoice**. Open the file offline. Check the order ID, UTC checkout time, design version, package, hosting and INR total. Print or choose Save as PDF in the browser. The existing text receipt remains available for unpriced orders.
2. In Admin → Transactions, search for the full invoice reference or filename. Choose the document action on the successful order. Check that the admin copy matches and the request appears in Audit.
3. Complete the catalogue refund walkthrough. Check that a pending endorsement does not offer a credit note. After completion, refresh the customer order and the admin transaction list. Download the credit note, confirm the negative amount and original invoice reference, then download the original invoice again. Its total must stay unchanged.
4. Check the two files on a narrow screen and in print preview. Keep them private. The documents include order references. They exclude contact details, customer media, guest links, internal costs and reasons for refunds.

The owner or an authenticated administrator requests a document through POST /api/order-document. The server reads the successful checkout snapshot and completed refund step. References use SIM-INV- or SIM-CR- followed by the order ID. Documents are regenerated on demand without a storage migration. No archived versions, external delivery or provider verification are implemented. Exclusive remains percentage-based.

## Local reconciliation

Open Admin Dashboard → Studio operations → Reconcile on the updated local app with a fictional TOTP administrator. Use only fictional records. Compare the entire local catalogue history, including completed full returns. The Financials summary CSV has a different format and cannot serve as a transaction statement.

1. Create a priced test purchase, then select **Generate practice rows**. Compare the rows. This creates a matching example from the studio records themselves. It cannot independently verify a payment.
2. Change one amount by one paise. Compare again. Expect a mismatch with a line number. Repeat a transaction ID, duplicate a payment with another ID, remove an entry and add an unknown order to check each warning.
3. Try a refunded order. The payment and refund must have different transaction IDs and share the order ID. Change both amounts by the same value. Both discrepancies should appear even though the net difference is zero.
4. Clear the input. Paste a separate fictional statement or load a plain UTF-8 CSV up to 500 KB. The following example uses placeholder IDs. Replace the order reference with a local test order ID.

```csv
transaction_id,order_id,kind,currency,amount_paise
test-001,fictional-order,payment,INR,10667
test-002,fictional-order,refund,INR,10667
```

Use the exact header and unquoted values. IDs are case-sensitive, up to 80 characters, starting with a letter or digit and containing only letters, digits, underscores or hyphens. Each amount is a positive whole number in paise. Refunds are subtracted. The statement total includes duplicates. Unpriced entries are counted separately. Inconsistent studio amounts need review. Exclusive percentages, declines and cancellations are outside the expected movements.

Each comparison fetches current admin transactions. Statement parsing and comparison stay in the browser. Editing clears prior results. Clear or leave the tab to discard the working statement. No payment state, order or refund changes. Settlement batches, fees, partial returns, commercial verification and real provider integration remain open.
