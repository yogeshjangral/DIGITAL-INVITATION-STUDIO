# Production preparation · local verification only

## Launch boundary

Raghav reserved every real connection for launch on December 19. Keep the local site on fictional data and the terminal mailbox. Run npm.cmd run test:local for verification. Do not configure external services as part of a local handoff.

| Work | Local coverage | Reserved for launch |
| --- | --- | --- |
| Accounts | Injected mailbox, shared verification state, customer and staff sessions, authenticator replay checks | Sender identity, mail provider, bounce handling, hosted identity and admin access |
| Checkout | Fictional orders, callbacks, refunds and settlement | Razorpay including test mode, credentials, bank and webhook configuration. Notify Raghav first and wait for explicit approval after site completion |
| Website | Loopback servers, review builds and local Chrome | Domain, DNS, certificates, proxy, hosting, CDN, deployment and public traffic |
| Recovery | Disposable PostgreSQL, protected test archives, restore and rollback | Managed database, storage, external media, backup schedule, off-site copies and production recovery drills |
| Operations | Local probes, activity history and local reports | External monitoring, analytics, messaging, third-party APIs and integrations |

Before launch the founders still need to resolve retail terms, commercial records, retention, asset evidence and release approval. Yogesh has the manual device and accessibility checks. The final design review remains deferred. Engineering has a local [integrated site rehearsal](#integrated-site-rehearsal). The [order and hosting checks](#order-and-hosting-checks) use fictional inputs. Commercial rules and a verified source of payment records remain open. Do not expose the simulator to fill those gaps.

The full site still uses a local API. These components are for engineering review. No service has been deployed, no real mail has been sent and the payment provider remains disconnected.

## Work that can proceed before connections

| Owner | Remaining decision or check | Evidence to keep |
| --- | --- | --- |
| Founders | Set retail prices, included hosting, editing window, renewal and refund terms, invoice requirements and data retention | Approved values and effective dates. Keep fictional examples separate |
| Rights reviewers | Check source records, names, visual similarity and usage permissions for each release asset | Private supporting evidence described in [the rights guide](../rights/README.md). Keep the public register consistent with the exact reviewed release |
| Yogesh and founders | Finish physical phone, screen reader, zoom and keyboard review and record manual two-reviewer acceptance | [Manual checklist](MANUAL-BETA-CHECKLIST.md) and test environment. Check 50 has automated coverage and still needs independent manual signoff |
| Engineering | Apply approved terms, review exceptions and reconcile release access with independently verified transactions | Offline tests with fictional orders first. Recheck against approved services at launch |
| Founders | Final design review and launch decision | Recorded signoff after outstanding checks. An automated green build alone cannot authorize publication |

## Customer account service

The separate entry point is `server/account-entry.mjs`. It loads the PostgreSQL adapter and customer routes without importing the local verification directory, test pricing, guest routes, admin tools or payment simulations. The local site still runs through `server/dev.mjs`. The account listener cannot replace the entire API.

The service candidate requires a Node runtime with TypeScript stripping and the installed `pg` dependency. The checkout currently lists pg under development dependencies. Include it when preparing a server artifact. Use a fresh database with the studio schema and a separate unprivileged login. The [account grants](../server/postgres/account-grants.sql) assume a new role named `studio_accounts`. The role can read account and session rows, register customers, update credentials, rotate sessions and insert account notices. It does not need access to invitation content. Do not share the local simulator database or an administrator login.

| Setting | Purpose |
| --- | --- |
| NODE_ENV | The separate entry point requires production mode. Keep local studio database, terminal, beta and test flags out of its environment. |
| ACCOUNT_ORIGIN | Exact public HTTPS origin without a path |
| ACCOUNT_PORT | Unprivileged loopback port behind a same-origin HTTPS reverse proxy |
| ACCOUNT_DB_HOST, ACCOUNT_DB_NAME, ACCOUNT_DB_USER | Dedicated PostgreSQL service on port 5432 with certificate validation |
| ACCOUNT_DB_PASSWORD | Database login secret supplied at runtime |
| ACCOUNT_STATE_KEY | Independent random 32-byte secret encoded as 64 hex characters, shared by all account workers |
| ACCOUNT_MAIL_URL, ACCOUNT_MAIL_TOKEN | Approved HTTPS verification relay and its bearer secret |

The launcher command is `npm.cmd run start:accounts`. It opens a database connection. Use it only in an authorized environment. Keep secrets in the deployment secret store, outside source files and shell history. The proxy must preserve the expected Host and Origin, replace X-Real-IP with the validated client address and restrict incoming traffic to the HTTPS origin. Disable request body, cookie and authorization header logging. Keep the listener on loopback.

Allowed routes under `/api/` are GET me, GET or POST sessions, POST code, register, login, recover and logout, and GET health/live and health/ready. POST requests require JSON, matching origin and at most 8192 bytes. The listener uses a Secure, HttpOnly, SameSite=Lax host cookie and a separate session digest namespace. Recovery revokes sessions. Administrator authentication stays closed on this listener.

The relay receives a POST with to, purpose, code and expires in milliseconds. The challenge reference is the Idempotency-Key. A 202 response means accepted for delivery. Redirects are rejected. Delivery has a ten-second timeout. A failed resend preserves the previous unused code. The browser receives only the challenge reference. Tests use an injected mailbox and simulated HTTP responses. Provider acceptance, sender setup, delivery, bounce handling and abuse reporting require separate verification.

The account service shares limits and challenge state through account_private.buckets. All workers need the same key and synchronized clocks. Limits are 30 account requests per client address per minute, six delivery attempts per email per ten minutes and five guesses per code. A worker reserves a delivery, releases its database lock, then activates only the still-current reservation on acknowledgement. Recovery and registration clear pending and active challenges in the account transaction. Changing the state key invalidates outstanding codes and resets quotas. Coordinate rotations across all workers.

The account grants create a restricted unlogged table outside the studio archive. A worker restart preserves state. Database crash recovery, failover or restoration can clear it. Reapply the grants on a fresh restore and request new codes. Expired entries stop working at expiry and are reclaimed during new admissions. Production abuse monitoring and limits at the proxy remain open.

The local integration test wires siteRoutes from server/site-routes.mjs to the secure account cookie. It verifies a private draft, publication, guest response and owner access after recovery and logout. It also unpublishes a restricted invitation and restores its earlier release. Active personal links regain access, revoked links remain invalid and existing replies survive.

The account test in `npm.cmd run test:journey` runs Angular against the account and customer handlers on a disposable loopback origin. It uses an in-memory mailbox and three isolated Chrome profiles. The separate buyer and refund journey still uses terminal authentication. The account exercise does not test a hosted HTTPS proxy, PostgreSQL in Chrome, external delivery or production routing. The production account entry point has no invitation routes.

## Integrated site rehearsal

The combined listener in the API tests and tools/account-journey.mjs passes siteRoutes and an explicit administrator roster to accountServer. The production account launcher supplies neither. Its customer-only behavior is unchanged. Never deploy server/api.mjs or the browser fixture. Both depend on local services.

One listener enforces host, client address, request origin and JSON checks before dispatch. Account and site requests use separate shared counters with respective limits of 30 and 240 per client per minute. These are provisional test limits. The ready probe checks the site store as well as account tables when both are configured. A database failure leaves liveness available.

| Path group | Local rehearsal |
| --- | --- |
| Accounts | Registration, login, recovery, logout and session management with the secure cookie |
| Customer and guest | Invitation edits, publication, guest links, replies, inbox, favorites, notifications, analytics, contact and referrals |
| Staff | Enrolled administrator session required for operations, lookup, moderation, review decisions and subscriptions |
| Commerce | Order history reads use local fixtures. Checkout, order writes, pricing, refunds, invoices and settlement actions are unavailable on this listener. The separate payment rehearsal remains fictional |

Administrator access needs a database administrator flag and an independently provisioned authenticator. The test worker creates a fictional account and receives a temporary seed over private worker data. No HTTP provisioning route exists. Each administrator needs a different key. The configuration fingerprint separates privileged sessions from customer sessions. Deploy the same roster on every worker. Remove affected sessions during a change of privilege or credential and retire all workers with old configuration.

PostgreSQL records the last accepted authenticator period in account_private.factor_steps. A conditional write in the login or recovery transaction rejects reuse across workers. The table survives a normal restart and is outside the studio archive. A fresh restore needs the account grants reapplied and an administrator recovery procedure, including invalidation of old sessions and re-enrollment before access. Keep real seeds in a separate protected store.

[Site server](../server/site-server.mjs) assembles the account listener and application handlers with two separate pools. The caller supplies the HTTPS origin, state key, delivery adapter and administrator roster. Construction opens no listener. Listening starts scheduled publication on the site role and session cleanup on the account role. Closing the listener stops the clock. The caller owns shutdown of the pools. A production-mode import cannot fall back to the development database. Only a disposable rehearsal has supplied all these dependencies.

[Site grants](../server/postgres/site-grants.sql) apply to a new studio_site role. The role can read names and role flags but has no user credential, session or verification access. It handles invitation and guest writes and reads hosting order records. The account role has no invitation access. Neither role should inherit the simulator role. After an isolated restore, recreate both sets of grants and verify them before opening access.

Launch still needs production provisioning, verified fulfillment, hosted proxy verification and operational recovery. The integrated rehearsal cannot authorize public traffic or real customer orders.

## Offline fulfillment and reconciliation

The [fulfillment module](../server/fulfillment.mjs) consumes trusted records inside a worker. There is no network listener, payment credential, callback verifier or live payment input. The disposable tests supply fictional data. Never pass a browser assertion of payment to this module.

### Policy inputs

Copy the [policy template](hosting-policy.example.json) outside the checkout and run `npm.cmd run check:policy -- "C:\private\hosting-policy.json"` with the chosen path. The example has the selected preparation and editing periods. Prices and activation fields remain empty. Running the command without a filename should fail on that incomplete example. Invalid fields are identified by name. A valid structure triggers a rehearsal of both tiers through the worker price function. The default output omits amounts. Append `--preview` after the path to print draft paise totals privately. See the [founder worksheet](LAUNCH-DECISIONS.md) for scenarios and limitations. It does not approve terms, verify a signature, load deployment settings or activate payments.

| Field | Meaning |
| --- | --- |
| version, termsVersion | Identifiers for the price policy and accepted terms. Preserve the matching source documents separately |
| effectiveFrom, validUntil | Positive UTC epoch milliseconds. The offer must start in the policy window and expire no later than its end |
| basePaise, monthlyPaise, lifetimePaise | Positive safe integers in INR paise. Premium lifetime pricing can remain null to disable the upgrade |
| includedMonths | Base hosting months. The initial order records total months. The monthly rate applies to additional months |
| prepareDays | New reservations give the buyer 60 days from confirmed capture. Older reservations without a day count keep their recorded deadline |
| editMonths | Two calendar months for Standard and four for Premium, matching includedMonths. Leave editDays null. Hosting extensions never change this value |
| editDays | Historical fixed-day policies only. Do not combine a day count and a month count |
| reminderDays | Whole days before expiry or null for no reminder flag |

These calculations cover package and hosting amounts only. Confirm refund and renewal rules, tax and invoicing requirements, Exclusive agreements and record retention with the founders before use. Do not assume the test formula represents an approved retail offer.

### Transaction sequence

1. For first purchases, preparePurchase reads the owned draft, resolves the hosted design and checks the recorded choice, accepted version and price. It generates fresh references. Retain that exact offer for retries and bind its independently obtained payment reference before reservation. It verifies the tier, amount, time window, hosting dates, terms identifier and acceptance time. reservePurchase checks ownership and the current invitation or renewal revision and reserves a unique attempt and payment reference. Concurrent offers for the same event revision cannot overlap. Retain independent evidence of acceptance and the original policy.
2. After an independent provider adapter authenticates a capture, fulfillCapture checks the stored account, attempt, payment, amount, INR currency and capture time. A late delivery can succeed when the actual capture was inside the reservation window. An authorization alone cannot create an order. The receipt and hosting change commit together. An identical retry returns the original result. A conflicting retry fails.
3. For a complete independent list of captures, call reconcileCaptures with an inclusive start and exclusive end in UTC milliseconds. It reports duplicate references, mismatches, missing captures, missing receipts and missing hosting records. It sums integer paise and returns totals as decimal strings. Treat identifiers in the result as private. It makes no corrections, grants, charges or refunds. Investigate unresolved records before taking action.
4. Keep the [worker grants](../server/postgres/fulfillment-grants.sql) separate from both listener roles. Only the disposable rehearsal provisions this login. The role needs event row locking, so the test grant includes update access to the event revision column. It cannot change invitation content, read credentials or erase receipts. Review the role, archive retention and independent statement recovery before launch.

The older fictional gateway and settlement checks are separate simulations. Matching a record in these tests does not establish provider authenticity, bank settlement or entitlement to a commercial invoice.

## Order and hosting checks

The integrated site reads hosting_orders and hosting_changes. The simulator retains its original tables and private terminal codes. A simulated payment and a browser's claimed payment status cannot open the integrated guest page.

1. Install the [hosting tables](../server/postgres/hosting-orders.sql) once after the base schema and before the [site grants](../server/postgres/site-grants.sql) on a disposable database. The grants assume a fresh role. Existing installations need a separate privilege review, including removal of obsolete simulator access. Do not run this rehearsal against a customer database.
2. The [offline worker](#offline-fulfillment-and-reconciliation) uses the transaction helpers in [hosting orders](../server/hosting-orders.mjs). It must independently verify the transaction, owner, invitation, template version, package, months, lifetime eligibility, preparation deadline and editing terms. No HTTP route supplies these records. The only writer tested here uses fictional data. No provider callback has been configured.
3. An order covers one existing private invitation. The integrated server checks ownership and design again at publication. Private drafts can exist without an order. A preparation extension can move the deadline before first publication. Scheduling checks the proposed time. The scheduler rechecks at activation. Late processing preserves an eligible preparation reservation. A revoked order stays closed.
4. The first release starts hosting and the separate editing period. Hosting renewals retain the original editing cutoff. Changed drafts cannot be scheduled beyond that cutoff. Releasing the unchanged last version remains possible while hosting is active. An expired invitation stays private. Guest reads and replies require current access on both shared and individual links.
5. Fulfillment changes carry an independent reference and the next revision. Exact repeats have no additional effect. Conflicts and gaps fail. The candidate supports preparation extensions, hosting extensions, Premium lifetime upgrades and explicit revocation. Revocation is terminal in this model. No refund or dispute automatically triggers it. Confirm reversal rules before launch.

The site role reads the ledger without write privileges. Admin order totals count recorded orders, including revoked ones. Published flags describe saved release state and do not guarantee a working public link. Order history survives invitation removal. Set retention, invoice, dispute and deletion rules before real use. The integrated dashboard removes simulator actions, shows hosting status and hides inaccessible guest links. Checkout stays closed. The local beta keeps the simulation. Design review is deferred. Real payment and mail services remain disconnected.

## Protected database backups

[Protected backup tooling](../server/postgres/protected-backup.mjs) supports small PostgreSQL custom dumps up to 128 MiB in memory. It captures the studio schema and excludes session rows. It does not capture external media, other schemas, roles or secret stores. The archive contains private customer data. Use a restricted storage location outside the repository and keep the independent 32-byte key in a managed secret store. Losing the key loses recovery access.

The command takes a 64-character hex key through BACKUP_KEY_HEX. BACKUP_DIRECTORY must be an existing absolute directory outside the checkout. Creation also requires PGHOST, PGUSER, PGDATABASE, PGPASSFILE and PGSSLROOTCERT. It requires a verified TLS connection. Use a dedicated backup login and restricted access to the password file. The filesystem must support hard links. Protect the directory using the host's access controls.

| Command | Result |
| --- | --- |
| `npm.cmd run backup:postgres -- create` | Streams the database command's output into process memory, encrypts it with AES-256-GCM and a fresh nonce, publishes a new file without overwriting and checks the recovered bytes. |
| `npm.cmd run backup:postgres -- verify <archive-name>` | Checks the archive and key without writing plaintext. |
| `npm.cmd run backup:postgres -- extract <archive-name>` | Writes a verified plaintext dump into a separate private RESTORE_DIRECTORY outside the checkout. Never extract into public storage. |

Only restore into an isolated empty target. Exclude archived privileges when recreating roles. Validate the schema, session exclusion, pending jobs, deletions, private visibility and conflict history before restoring access. Dispose of plaintext according to the retention policy. The local rehearsal used temporary keys and storage, rejected a wrong key and a damaged archive and restored both test databases from the recovered dump. It did not exercise a hosted TLS endpoint or retain a permanent customer backup.

## Recording changes

The optional [change history migration](../server/postgres/change-history.sql) runs once under a trusted schema owner. Apply it separately from the base schema. Grant application access by named table and keep the history inaccessible to application roles. Its triggers record the invitation identifier, table, operation, time and applicable revisions in the same transaction as the change. They omit names, contact details, invitation content and guest tokens. Treat identifiers as private. Sequence gaps can follow a rollback. Sequence numbers alone cannot prove a complete history or commit order.

This metadata helps identify changed invitations and cancelled schedules. It cannot reconstruct edits. The [recovery journal](MILESTONE-03.md#recovery-journal) still covers only two fictional operations. Continuous off-site change capture, protected storage independent of the database, scheduling, retention, key rotation, monitoring, conflict review and recovery objectives remain deployment decisions.

## Verification and rollback

Run `npm.cmd run test:local` for the disposable tests. The targeted commands are `npm.cmd run test:runtime` and `npm.cmd run test:postgres`. Keep production routing unchanged until the separate service is reviewed. For an unsuccessful rehearsal stop the disposable service and retain the previous release configuration. Preserve backup keys and existing history. Any migration rollback needs a reviewed database plan. No schema migration runs against an installed database during the tests.
