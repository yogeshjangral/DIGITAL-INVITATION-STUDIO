# Account security, privacy and retention

A trusted [fulfillment worker](PRODUCTION-PREPARATION.md#offline-fulfillment-and-reconciliation) is the only tested writer of purchase reservations and receipts. The worker checks the original offer and recorded acceptance fields. Production must independently authenticate payment notifications and retain acceptance evidence. Reconciliation reports contain private references and belong outside shared logs. No HTTP route accepts a capture.

The integrated listener rejects browser payment claims as proof of purchase. The [order writer](../server/hosting-orders.mjs) is server-only. Keep it separate from both site and account credentials. Order identifiers and owner references can survive event removal. Agree retention and revocation procedures before use with real data.

The [account listener](PRODUCTION-PREPARATION.md#customer-account-service) stores keyed digests of client addresses, email addresses and verification proofs in a private schema. Challenge IDs, timing and counters remain sensitive. Never log these records. Workers share attempt limits, single-use checks and cancellation. The local terminal adapter remains process-local. The [integrated rehearsal](PRODUCTION-PREPARATION.md#integrated-site-rehearsal) rejects simulated checkout and requires a separate enrolled authenticator for administrator access. A change in the administrator roster changes the privileged session namespace. Login and recovery commit the accepted period in the same transaction as the account change. Real enrollment, revocation and restore procedures remain launch work.

The [isolated account service](PRODUCTION-PREPARATION.md#customer-account-service) is a separately tested customer-only listener. The local API keeps its existing session cookies, administrator factors and terminal delivery. Both adapters cancel a stalled challenge after ten seconds. Hosting preview and edits require the signed-in owner. Editing time cannot be purchased through hosting extensions in the simulation.

The [backup candidate](PRODUCTION-PREPARATION.md#protected-database-backups) excludes session rows. The optional history migration stores event identifiers and revisions, including after deletion. Define retention and deletion obligations for these identifiers and protected archives before use with real data.

Simulated checkout uses browser history state for a pending success attempt. It holds the local account ID, template ID and version, hosting options and attempt UUID. It contains no email, password, verification code, consent, guest URL or invitation content. The page removes the entry's retry data on receipt when the browser allows it. Navigating away before receipt or blocked cleanup can leave data in that history entry. The server independently checks ownership, terms, options and reviewed price.

The [gateway exercise](MILESTONE-21.md#payment-gateway-rehearsal) uses a fictional event format with temporary local signing keys. The signer and verifier run in the test process. No external callback is exposed. Never use the simulated browser outcome, generated statement or test signature as evidence of real payment.

Milestone 12 is local review only. Treat personal URLs as bearer credentials. They can appear in browser history, local database copies and server logs. Rotate compromised links and use restricted mode when needed. The guest page requests no indexing and no referrer. The owner can see and copy individual links. Public links do not authenticate respondents. Shared replies may contain duplicates. Do not use real guest data.

A Premium reply can include one browser-resized JPEG after guest consent. The prototype caps photos at 480 pixels on the long edge in the browser, 160,000 data URL characters on the server and 30 photos per invitation. Pending photos are private. Approval requires host confirmation. This does not establish commercial clearance. Production needs independent media validation and processing, access logging safeguards, abuse controls, expiry, retention, export permissions and backup cleanup before customer use.

Milestone 09 local behavior covers customer inventory 09 inside the invitation. The browser resizes photos to JPEG and embeds them in the card. Eligible MP3 data stays embedded as selected. No shared library or offline draft cache is created. Removing an item updates only the draft, with one undo held in memory. Published copies, separate drafts, release history and backups can retain media. This is not permanent erasure. Production file inspection, original retention, scheduled purge and recovery policies remain pending. Use fictional data and cleared test files only.

## Marketplace preferences

Guest favorites contain catalogue IDs in session storage, with an in-memory fallback. Sign-in shows a separate account list. Guest selections can reappear on logout in the same tab. Search, comparison and recent designs remain in application memory until reload and may remain visible across account changes in the tab. The favorites API derives ownership from the authenticated session. It accepts only canonical design IDs and a boolean selection.

## Access model

Use verified email OTP, Google or password flows, progressive registration, session and device controls, optional customer TOTP and mandatory administrator TOTP. Avoid SMS costs. One customer owner per account workspace. Customer partner access is deferred. Separate studio accounts have equal privileges with independent approval for critical actions.

Check ownership and entitlement on every operation. Isolate customers, orders, drafts, guest responses, private links and media. Public invitation access never grants edit rights. Minimize guest data and constrain exports. Record consent for optional communications and rights for uploads. Review privacy, terms, refunds and retention with qualified advice before launch.

## Local account preview

Use [the local walkthrough](../README.md#local-accounts) with fictional accounts only. Each password login, registration or recovery requires a separate simulated eight-digit code. The development API generates a random challenge and returns its identifier. The local CLI reads the associated code privately. The API never returns that code. The simulator verifies only access to this computer. No real email or Google provider is connected.

- Each challenge expires after ten minutes, allows five attempts and is consumed on a matching code, including when the subsequent password or authenticator check fails. Resends replace the previous code after a 30-second cooldown. Six requests per address per ten minutes are allowed. Restarting the process clears active challenges and counters.
- The private directory defaults to `%LOCALAPPDATA%\InvitationStudio\private-auth` on Windows. Set `STUDIO_AUTH_DIR` to a private parent directory outside the project for an isolated test. Use the same setting for the API and CLI. Keep the directory out of source control and cloud sync. Local authenticator secrets are stored unencrypted, separately from SQL data. Interrupted runs can leave expired messages. Database backups alone cannot restore authenticator state.
- Local SQLite operator enrollment invalidates sessions. An administrator without a key cannot log in. The authenticator also applies to password resets. A code can be used once, with one 30-second step of clock tolerance. Keep one local API process per store. There is no self-service lost-factor recovery.
- Sessions last up to seven days. The database holds a digest with an access-level prefix. Previous raw tokens are rejected. Role changes require fresh authentication. Resetting a password ends all sessions and requires login again. The dashboard lists expiry times and can revoke all other sessions. It does not fingerprint devices.
- Before external use, replace simulated delivery, provide protected key storage and recovery, validate Google integration if enabled, enforce HTTPS and secure cookies, and review origin protection, abuse controls, distributed replay prevention and audit controls. Local dual approval covers sensitive corrections and lifting restrictions. Other high-impact operations still need separate controls.

## Retention priorities

| Data | Intended treatment |
| --- | --- |
| Standard originals | Remove after successful publication and verification of optimized replacements. Failed publication must preserve needed inputs |
| Premium originals | Retain through original editing term, then remove |
| Exclusive originals | Follow the private agreement |
| Published optimized files | Keep dependencies needed for live display and private restoration, subject to deletion |
| Unpublished uploads and old versions | Configurable recovery and cleanup. Protect confirmed scheduled content |
| Guest lists and responses | Allow a limited export period, remove unnecessary personal details, anonymize retained counts and require explicit confirmation for guest list reuse |
| Transaction and audit records | Minimize and follow applicable obligations, with review before launch |

No standalone media library. If an original has been removed, ask for reupload when needed. Preserve shared files still referenced by eligible versions. Never repurpose customer content as studio stock.

## Account deletion

Show affected purchases, sites, renewals and lifetime benefits. Offer deactivation, a management-only account, support or permanent deletion. Require verification and acknowledgment of loss. On permanent deletion request immediately withdraw public access and cancel scheduled publication. Allow 30 days to recover. Then purge eligible personal data, invitations and media under approved retention policies. Prevent restored backups from reviving deleted public pages. The 30-day window belongs to account deletion alone.

## Proposed engineering checks

Review authorization across links, jobs, media and caches. Use scoped access, safe upload processing, secret isolation, abuse controls and redacted logging. Keep encrypted independent backups and test recovery. Document incidents without personal data. Verify obligations, providers and operational controls before production.

## Local dashboard additions

Only an invitation owner can enable or pause its aggregate request counter. The counter records no visitor identifiers. Existing guest access and reply records retain their own privacy requirements. The two referral participants can see the direction and timestamps of linking and confirmation. The response omits the other account identity, order ID and contact details. Use fictional accounts. Review guest disclosure, consent, retention and referral abuse controls before external use.

## Local release checks

The [release review](MILESTONE-19.md) covers local response headers and checks on browser requests. Requests through the development proxy should preserve the browser host. The API accepts clients without browser metadata, so continue to enforce authentication, ownership and role checks. No production environment was tested.
