# Publishing, hosting and renewals

## Local publishing review

Open Publishing and version history from the dashboard or editor after saving. Replace sample details before publication. The preview does not send real replies. Review the guest address and content, then confirm rights. Leave the date empty for immediate publication. Otherwise choose a future device-local or UTC time and check the displayed offset. For a repeated daylight-saving hour choose UTC to specify the exact instant. The API optionally limits scheduling distance through STUDIO_SCHEDULE_DAYS, a positive day count. No commercial window has been set.

One confirmed copy can be scheduled per invitation. Later edits affect only the private draft. Select the scheduled copy to move its time or publish it early. Confirming a different release replaces the schedule. Cancelling a schedule does not withdraw the live version. Unpublishing, moderation and invitation deletion cancel pending publication. Removing a block never publishes automatically.

Keep the local API running. It checks on startup and every five seconds. Overdue copies can go live on restart. Guest and owner reads also check for due work. Refresh the dashboard to see changes. Each due release runs separately. A temporary activation failure preserves the previous guest page and records a retry after 5 seconds. The interval doubles up to 5 minutes. If the store itself is unavailable, the next clock check retries when possible. Publishing shows the saved attempt count and next eligible time. Replacing or cancelling a schedule clears its retry state. A failed validation pauses that copy for review. Correct the draft and explicitly replace the schedule. No external notifications are sent.

Choose a release to preview it and compare changed fields against the draft. Republish an older release with fresh consent to restore the guest experience without replacing the draft or replies. Select the latest release and discard private changes to reset the draft. The guest address stays the same. Changes to primary names, date, occasion or design are restricted after publication. For names, date or occasion, save privately, open Publishing and give a reason and comparison permission. You can withdraw a pending request. After two independent reviews, reload Publishing and confirm the approved draft. Changing the draft, prior release or moderation state can require fresh review. Design replacement stays blocked. Retention limits, paid hosting clocks, teaser scheduling and production delivery remain pending.

Keep preparation, scheduling, public visibility, editing eligibility and hosting validity separate. A pause, teaser or renewal must never silently reset all five.

## Lifecycle

| Event | Expected outcome |
| --- | --- |
| Paid order | Start configurable preparation period and private draft. No hosting consumed |
| Preparation nearing expiry | Send reminders and offer configurable extensions. Never publish an unfinished draft |
| Unpublished expiry | Apply recovery window, then retention policy. Keep order record. Reactivation may be free, paid or credited by admin. Deleted data requires resubmission |
| Confirmed schedule | Validate time zone and scheduling limits. Require extension or approval beyond preparation. Protect scheduled content from cleanup. Allow rescheduling, cancellation and earlier eligible publication |
| Teaser | Optional pre-launch experience. Full hosting clock stays stopped |
| First successful full publication | Activate unique URL and purchased hosting. Record original editing cutoff separately. No approval queue for normal Standard or Premium publication |
| Publication failure | Retry safely, notify and preserve the working page. Avoid double activation |
| Accidental publication | Permit configured recovery or temporary unpublishing, preserve link and responses, log adjustments and review repeated use |
| Event postponed | Admin reviews date correction. Offer notice, hide outdated details, update countdown, retain replies, allow reconfirmation, optional notification and discretionary pause or extension |
| Event completed | Offer eligible original, thanks, memories, moderated wishes, custom ending, private or inactive state. Support preview, automatic transition and RSVP closure |
| Hosting expires | Stop normal public access according to product rules. Archive last published version and optimized dependencies privately for future restoration |
| Early extension | Add time to existing expiry. Multiple extensions accumulate |
| Expired renewal | Start on actual reactivation. Restore last published version and original link where possible |
| Lifetime upgrade | Remove hosting expiry for eligible tiers. Preserve original editing cutoff |

Show current expiry, additional duration, resulting expiry and cost before purchase. No automatic deductions. Duration and pricing remain unset. Exclusive preparation follows the agreement.

## Editing and release

During the original editing term customers can change eligible venue, time, text, functions, dress code, contact details, photos, music, RSVP settings and design controls. Primary names, main date, category, URL and template replacement require admin review. Apply [upgrade rules](PACKAGES-AND-ADDONS.md) separately.

Autosave private edits. Compare, preview, discard, confirm immediately or schedule. Preserve URL, RSVP data and hosting validity. Serve the previous working snapshot until success. Keep recoverable versions within retention rules. After the original editing window, preserve read-only interactive viewing even after extension, renewal or lifetime upgrade. Exceptional admin corrections remain possible.

## Links and archives

Provide a unique default link per invitation. Eligible paid options include customized slug and subdomain together, or separately priced domain registration. Existing-domain linking is deferred. Maintain redirect history, optional PIN, private access and guest-specific links. Apply current access restrictions through redirects too.

Keep optimized published snapshots and required media indefinitely for renewal subject to deletion, privacy and emergency restrictions. Share common cleared resources. Move inactive content to economical archival storage where feasible. Monitor costs. See [media and deletion](SECURITY-AND-PRIVACY.md).

## Boundaries to validate before implementation

Scheduling beyond the edit cutoff, handling a changed draft after scheduling and the exact effect of a pause on validity need explicit rules before those edge cases ship. Protect the confirmed version and avoid exposing later unconfirmed edits. Do not infer free extensions.
