# Commercial release file · 17 December 2026

The [December 24 audit](2026-12-24-clearance/README.md) records the current working fingerprint, corrected pricing artwork inventory, packaging checks and outstanding evidence. The [pricing handoff](../docs/team/2026-12-21-Raghav-22-pricing.md) and December 19 schedule are historical snapshots.

The [December 21 homepage intro](../docs/team/2026-12-21-Raghav-22-home-intro.md) adds original CSS motion and reuses the existing header mark. Review it with the inline artwork, brand and motion checks. No permissions have been granted.

[December 21 verification](../docs/team/2026-12-21-Raghav-22-recovery.md) supersedes the earlier working tree fingerprint. The recovered sources still require supporting documents.

The [follow-up evidence report](2026-12-19-release-evidence.md) includes public name leads, four packaged font notices and the [source hashes](2026-12-19-source-evidence.csv). No approvals were granted.

See the [December 19 audit](2026-12-19-asset-audit.md) and its [41-file schedule](2026-12-19-asset-audit.csv) for current coverage. The font group now requires explicit owner approval in addition to redistribution and lettering evidence. The new field defaults to false. Keep private evidence outside version control.

**Commercial clearance is pending.** The working name is Digital Invitation Studio. No ownership certificate, trademark clearance, legal opinion or executed agreement has been obtained through this project audit.

## What the files establish

- [Asset register](../asset-register.json) records 37 built-in media files and four font files. Each entry has a SHA-256 digest and a source group. The status is the baseline audit record. Signed releases and legal records belong outside Git.
- [Retired image inventory](retired-images.json) records the 17 old generated images by digest. The mobile hero was removed. The other 16 were replaced by local code drawings. The separate drawing reproduction test used Sharp 0.35.6. The four font LICENSE files identify their authors and OFL 1.1 terms.
- The logo and favicon share the three-petal mark in `src/assets/icons/studio.svg`. The small seal uses the same vector path in live cards, PNGs and film. Review the inline UI paths, artwork, layouts, copy, stage geometry, code and human contributions. Retain input permissions and generation terms for AI-assisted work.
- The generator in `tools/verify-scores.cjs` reproduced both AAC files byte-for-byte with FFmpeg N-92722-gf22fcd4483. It synthesizes notes without importing samples. This identifies the source of the audio. It cannot identify a legal owner.

| Composition and recording | Included in | Evidence still needed |
| --- | --- | --- |
| waltz.m4a | Four wedding samples and other non-birthday template exports with sound | Composer, producer, master and applicable publisher or performer rights |
| candlelight.m4a | Birthday sample and birthday template exports with sound | Composer, producer, master and applicable publisher or performer rights |

For both, document synchronization, streaming, paid templates, customization, public previews, guest playback, sample downloads and customer redistribution of finished videos. The silent intros and posters contain no audio. Music follows the template ID when users switch scenes. Each group review must cover every member. Attach a signed schedule naming each work and hash. Use the earliest applicable expiry. Split groups if their grants differ.

## Outstanding decisions

1. Identify the legal operator and each contributor. Complete private copies of the [license](../LICENSE.md) or [assignment](CONTRIBUTOR-ASSIGNMENT.md), as appropriate. Include the code and both musical works and recordings. Keep originals, tool terms, contracts, source revisions and credits with the release.
2. Search the brand, device and all 23 titles in [IP India](https://tmrsearch.ipindia.gov.in/tmrpublicsearch/). The portal requested CAPTCHA and OTP and the [alternate portal](https://tmsearch.ipindia.gov.in/) required login. Check similar spellings, sounds and relevant goods and services with counsel. The release form lists all names. Trademark clearance for Digital Invitation Studio remains pending.
3. Complete reverse-image review of each current illustration, texture, paper, poster, mark, inline icon and ornament. Keep dated results, queries, links, close matches and decisions. Only submit authorized public artwork. Keep private uploads, contracts and references out of public searches. Previously attempted searches did not produce usable clearance for these final files.
4. Review the motion and complete event flow against known references. Replace close matches. Have counsel assess publication history and eligibility **before disclosure**. [IP India’s design guidance](https://ipindia.gov.in/writereaddata/Portal/Images/pdf/General-Info-Reg-of-Industrial-Designs.pdf) lists greeting cards among exclusions. Discuss software, artwork, recordings and other eligible copyright applications with the [Copyright Office](https://copyright.gov.in/). Record applications, receipts or counsel’s reason that a filing is inapplicable. Obtain an IP lawyer’s review of the release and customer terms.
5. Provision a monitored address under the operator’s control. Test inbound mail, name the responsible person and backup, and retain a dated log. Set `STUDIO_COPYRIGHT_EMAIL` to the same address on the build and API hosts. The app displays the address on Terms. It does not provision or monitor email. Reports from the form go to the local admin inbox.

## Standalone media

Keep new invitation artwork in `PRODUCT-DRAFTS/<slug>/public/`. The [Lotus at Dusk register](../PRODUCT-DRAFTS/lotus-at-dusk/asset-register.json) shows how to record files under `public/art/`. Place `asset-register.json` directly in the draft folder, outside the served files. Keep the record specific to that design.

- Document the creator and inputs in `origin`, describe known ownership or uncertainties in `holder` and record restrictions in `terms`.
- List the draft-relative provenance and supporting files in `sources`. Map each media path relative to the draft folder to its `sha256` in `files`. The Lotus register shows the format. A new draft uses paths such as `public/illustration.svg`.
- Stage media, sources and the register together. Run `npm.cmd run rights:status` and `npm.cmd run rights:staged`. Missing or inconsistent inputs, changed bytes, retired files and recorded restrictions block the commit.
- Standalone records remain unverified. The private keys `assets/<draft-folder>` and `image-search/<repository-relative-file>` can record restrictions. A blocked or expired review still stops development use. Only the normal studio register and commercial process can cover eventual distribution.

The draft register does not add an invitation to the studio or to its packaged media. Follow the [standalone workflow](../PRODUCT-DRAFTS/README.md) for integration authority. The studio review form reads both the original title definitions and the JSON section of the generated product release.

## Copyright alerts

Staging src/index.html alone triggers the current brand review. The hook and commercial form use the same trimmed page title. Pending review produces a development warning. Denied or expired permission, an unreadable title or a mismatch between staged and working titles blocks the check.

Run commands at the project root. No media is uploaded for comparison. The checker verifies recorded evidence and detects file changes. It cannot determine authorship, find every copied design, interpret a contract or decide infringement.

| Where | How it works |
| --- | --- |
| VS Code | Run `npm.cmd run rights:editor` once after installing packages. The local extension is bound to the absolute paths of this checkout and Node. Open the trusted folder or run **Developer: Reload Window**. Notifications open the warning log, the asset register or this guide. Find earlier messages under **Output → Studio copyright**. Rebuild after moving this checkout or changing Node paths. Keep the VSIX private. |
| Terminal | `npm.cmd start` includes the monitor. Use `npm.cmd run rights:watch` on its own, or `npm.cmd run rights:status` for a single report. The latter exits with a failure code while checks remain outstanding. |
| Admin | Sign in with a studio administrator account and open **Admin → Asset permissions**. Click a status to filter, click again to clear it, or search by filename or group. Expand Release reviews for individual requirements. Refresh checks polls the API, which shares results for five seconds. The panel also refreshes every 30 seconds while visible. |
| Git | Run `npm.cmd run rights:hook` for each checkout. The installer preserves existing or custom hooks. Add `node tools/rights-staged.cjs` to an existing hook manually if necessary. Run `npm.cmd run rights:staged` to test without making a commit. |
| Commercial build | The independent evidence gate remains mandatory. Passing the local hook alone cannot clear a release. |

The monitor checks the media inventory under src and public, registered fonts, the asset register, package files, review inputs and configured evidence. It reports changes to template and visual source files for manual review. Keep distributed media in src/assets. External links, dynamic imports, inline code and customer contributions still require human review. The watcher runs while the editor or development command is open. It rechecks every 15 minutes and reports the nearest renewal window at 30, 15 and 7 days, once per window per session. A dated permission covers its final UTC day. Expired grants are blocked. No background mail or cloud service is configured.

- **Unverified** means approval, evidence or the correct release fingerprint is missing. Check the source, holder and permitted uses. Add the register entry, regenerate the blank review form, then complete the applicable reviews privately.
- **Blocked** covers retired or altered bytes, expired or withdrawn permissions, missing registered files and evidence mismatches. Remove or replace the work, or obtain and record a valid renewal. Mark a denied private review, file or register group with `"blocked": true`. A block overrides an approval.
- **Approved** means the required asset group and applicable image review match their evidence for this revision. Check the remaining release obligations separately. Never approve an entire group on evidence for a single member.

Use the same private evidence directory and mailbox environment for the API, editor and Git. Restart these processes after changing their environment. The admin endpoint runs the local checks in a separate Node process, so the server needs a matching checkout, scripts and installed dependencies. It returns review status and dates without sending contracts or reviewer identities to the browser.

The local Git hook checks staged media and font changes, selected template and illustration sources, and dependency changes. Development commits can proceed with a warning when commercial reviews are pending, provided media have matching hashes and documented sources, holders and terms. Run `npm.cmd run rights:status` for the full list before publishing. Unregistered or changed media, missing sources, blocked or expired permissions, unreadable configured reviews, failed dependency checks and inconsistent staged inputs still stop the commit. Commercial builds require all approvals. Unrelated code-only commits do not require a commercial review. Git hooks are local controls and can be skipped. Keep deployment access restricted to the commercial build process.

## Using the gate

Run `npm.cmd run rights:template` after reviewing the final code and register. It replaces two blank local files. Copy `out-tsc/review-template.json` to **reviews.json** in a private directory outside the checkout. Set `STUDIO_EVIDENCE_DIR` to that directory. Keep the completed worksheet there too. Regenerating the blanks leaves the private copies alone.

The companion `out-tsc/review-worksheet.md` groups required evidence by source, claimed holder, terms, requested permissions and file hashes. Use its review keys to find the matching JSON entries. Start with the shared mark and fonts. A checked box grants no permission. The fingerprint now includes the exact bytes of every LICENSE copied by the Angular asset configuration. Earlier fingerprints require renewed review. Run the checks again after a dependency reinstall.

`npm.cmd run check:readiness` shows counts for asset groups, names, image checks and studio-wide reviews even when the commercial command stops early. The counts exclude private document names, paths and reviewers. A readable evidence file alone does not clear a release.

- Use the real licensee and monitored mailbox. Leave an entry unapproved until a reviewer has inspected proof covering the full scope. Each approved entry needs the reviewer, UTC date (YYYY-MM-DD), validThrough (inclusive UTC date or `perpetual` only where justified), and each required permission set to true.
- Store the nonempty supporting file in that same private directory. Use a simple filename in `document` and its lowercase SHA-256 in `sha256`. One supporting dossier may cover multiple items when it explicitly identifies each. Record territories, dates, usage limits and obligations in it. Use `(Get-FileHash -Algorithm SHA256 -LiteralPath 'path-to-document').Hash.ToLowerInvariant()` to obtain the digest.
- Run `npm.cmd run check:commercial` to validate the recorded scope and evidence. The fingerprint binds reviews to the register, source, tools and package configuration. Review changes before renewing approval. A hash cannot validate a signature, decide similarity, confirm a mailbox is staffed or interpret a contract. Limit write access to the evidence directory and protect the build pipeline.
- `npm.cmd run build:review` produces local QA files under `dist/studio/browser`. Only `npm.cmd run build` checks the private evidence and creates a fresh `dist/commercial-<fingerprint>.tar.gz` browser archive. Deploy only the approved archive alongside the matching API, including `src/app/core/publication.json`. Never serve the checkout, private evidence, .verify or out-tsc. A person with direct hosting access can bypass repository checks. Restrict deployment credentials accordingly.
- The GitHub workflow checks dependency and asset integrity and runs tests and a review build. It has no commercial credentials. The postinstall hook checks lockfile licenses, including optional and development packages. If installation scripts are disabled run `npm.cmd run check:licenses` explicitly. Changes to the lockfile also invalidate commercial approval.

## Reports and moderation

A guest or host can open **Report copyright concerns** and submit a report. Save its reference, review the specific work and document the decision. In Admin use the guest URL or invitation ID and record the case number and reason. Disabling stops guest reads, replies and publication. Lifting a restriction leaves the invitation private until the host confirms rights and publishes again. Review exported copies separately. Access restrictions cannot retract files that were already downloaded.

For every live publication or update, the API records the owner, invitation, content digest, UTC timestamp and version in `publication_acceptances`. The versioned permission, download and complaint text is archived in `publication_terms`. Increment the version whenever the policy changes. These records and moderation decisions survive invitation deletion. The operator should agree on retention and access controls with counsel. Prior records cannot be retroactively turned into consent.
