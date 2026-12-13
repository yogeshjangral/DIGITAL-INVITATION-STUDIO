# Digital Invitation Studio

An Angular 21 invitation editor with a Three.js opening, personalized guest pages and a local Node/SQLite service.

## Run locally

Use Node 22.14 or compatible Node 22/24 with built-in SQLite. Install once with `npm.cmd ci` and start with `npm.cmd start`. Open [the local studio](http://127.0.0.1:4200/). Use the same hostname throughout your session.

The start script launches Angular on port 4200 and the API on loopback port 4317. Angular proxies `/api/**` to the service. Running `ng serve` alone omits the API. A Node experimental SQLite warning is expected on Node 22.14.

## Create and share

1. Visit [Templates](http://127.0.0.1:4200/templates) and filter by occasion. Preview a design, play its opening and scroll through the sample guest invitation.
2. Choose Customize. Edit names, date, venue, schedule and photo. Select a paper design and the velvet waltz or candlelit cake scene. Music starts only after the guest selects Play music.
3. Download a PNG or, in compatible browsers, a 12-second silent WebM or MP4. Stay on the editor tab until recording ends. The downloadable card carries the core event details. Extra information, the photo, RSVP and optional music live on the interactive page.
4. Register or log in from the editor to save. The draft stays in memory while you sign in within the app. Reloading before saving discards unsaved changes.
5. Publish in [My Studio](http://127.0.0.1:4200/dashboard). Anyone who has the guest URL can open the event and RSVP. Responses on sample previews are demonstrations only.
6. Open the guest link in another browser window on this computer. Reply to the invitation, then refresh the dashboard replies to see attendance, plus-ones and notes. CSV export is available after the first response. Multiple submissions are separate responses.
7. Updating an invitation preserves its URL and replies. Unpublish disables the link. Deleting an invitation also deletes its replies.

## Studio inbox

Signed-in customers can submit a custom brief on the Contact page and exchange messages through their dashboard. Guest requests go to the studio inbox with the supplied email address. Newsletter submissions are stored locally.

To grant studio access, first register an account, then run the following in a separate PowerShell window in this project, replacing the example address with that registered email.

```powershell
npm.cmd run make-admin -- you@example.com
```

Reload [the admin dashboard](http://127.0.0.1:4200/admin). Administrators can reply, update request status and see newsletter addresses. No account is granted this role automatically.

## Local scope

- Invitations, account records, messages, replies, images and subscription addresses are stored in `%LOCALAPPDATA%\InvitationStudio\studio.sqlite` on Windows. Set `STUDIO_DATA` to use another database directory. Browser login lasts up to seven days.
- This setup serves one computer. Links using localhost or 127.0.0.1 cannot reach other devices. A public deployment needs a web host with HTTPS, SPA fallback for deep links, and the API behind the same origin with persistent storage. Static deployment alone cannot serve invitations. The dashboard hides WhatsApp sharing for loopback URLs.
- Local plans have no charges. There is no billing, outbound email, account recovery or external designer service. A studio operator handles custom requests. Reviews are examples.
- The original Three.js scene loads on demand. Reduced motion or unavailable WebGL uses a static invitation with direct access to the details. Video creation needs WebGL and MediaRecorder.

## Verification

```powershell
npm.cmd test
node --test server/api.test.mjs
npm.cmd run build
```

The service test uses an in-memory database. The optimized browser bundle is written to `dist/studio/browser`.

## Code map

- `src/app/core` contains event models, the design library, account state and API helpers.
- `src/app/features` contains home, catalogue, preview, guest, editor, account, dashboard and information pages.
- `src/app/shared/experience` contains the 3D stage, guest information and RSVP, card renderer, downloads and message inbox.
- `src/assets/images` contains the local stationery, illustrations, silk backdrop and card designs.
- `server` contains the SQLite schema, HTTP handlers, development launcher and API tests.
