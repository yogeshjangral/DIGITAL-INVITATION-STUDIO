# Acceptance and testing strategy

[Milestone 20](MILESTONE-20.md) exercises the built app and a temporary API with two fictional buyers. Repeat with `npm.cmd run test:beta`. The manual checklist remains open for full browser and partner acceptance.

The [milestone 19 report](MILESTONE-19.md) records completed local checks. The broader scenarios below still require end-to-end signoff. Record environment, version, expected and actual results, evidence, failures and retest outcome in [progress](DEVELOPMENT-PROGRESS.md). Use fictional customers and owned or cleared media.

## Essential end-to-end scenarios

- [ ] Two customers choose the same template. URLs, permissions, drafts, published pages, uploads, responses and billing remain independent.
- [ ] Standard and Premium demo → direct simulated purchase → verified account → private preview → instant publication. No admin delay. Duplicate confirmation cannot create a second order.
- [ ] Exclusive deposit → private consultation → revisions → acceptance → balance → assisted publication. Also test full pre-live dissatisfaction refund and independent approval.
- [ ] Editing leaves the live site intact. Reject incomplete publication. Compare, discard, schedule, recover and roll back. Sensitive edits require review. Repeat purchase cannot copy responses.
- [ ] A scheduled release survives preparation cleanup. Test changed time zones, cancellation, retries, failed publishing, teaser access and accidental publication recovery.
- [ ] Early extensions accumulate. Expired renewals start on reactivation. Lifetime hosting and renewal preserve the original edit cutoff. Retired designs restore correctly.
- [ ] Verify postponement, countdown, optional guest reconfirmation, RSVP deadlines, imports, moderation, post-event modes and private links.
- [ ] Standard originals disappear only after successful publication. Premium originals expire at edit cutoff. Published media survives renewal. Deletion hides public access, cancels jobs and supports the 30-day recovery policy.
- [ ] Verify account isolation, mandatory admin TOTP, approval separation, access revocation, logs, backup restoration, redirects, cache privacy and independent service maintenance.
- [ ] Cover mobile, tablet, desktop, major browsers, slow connections, interrupted saves, low-performance devices, keyboard access, reduced motion and multiple languages.
- [ ] Check demo, preview and rendered guests against entitlements and rights evidence, including legacy exports while present.

## Launch sequence

Automate repeatable checks and conduct manual partner reviews. Run internal testing, then an invited private beta with simulated purchases. Resolve blocking findings. Before real orders review costs, rights, policies, provider behavior, security and operational readiness. Obtain owner approval for a limited soft launch. Monitor and review before public launch. Track incidents, performance, renewals and restoration after launch.
