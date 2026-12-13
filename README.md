# Digital Invitation Studio

An Angular 21 invitation editor with a Three.js opening, personalized guest pages and a local Node/SQLite service.

## Run locally

Use Node 22.14 or compatible Node 22/24 with built-in SQLite. Install once with `npm.cmd ci` and start with `npm.cmd start`. Open [the local studio](http://127.0.0.1:4200/). Use the same hostname throughout your session.

The start script launches Angular on port 4200 and the API on loopback port 4317. Angular proxies `/api/**` to the service. Running `ng serve` alone omits the API. A Node experimental SQLite warning is expected on Node 22.14.

## Create and share

1. Open [Video templates](http://127.0.0.1:4200/templates?format=video) and choose Ruby Hour, [Pastel Riviera](http://127.0.0.1:4200/preview/pastel-riviera), [Niqah](http://127.0.0.1:4200/preview/niqah), Midnight Vows or Candlelight. Visible thumbnails loop the first nine seconds silently. Use Pause animations to stop them. With reduced motion enabled, choose Play animations to start them. Select Preview video to play the sample. The download icon saves the sample MP4 directly. Use the Cards tab for stationery.
2. Choose Edit video details. In Pastel Riviera, separate two names with & to personalize the wax seal and the lettering inside. Changing the names or venue shows the stage. Editing the date shows the calendar, and editing the time or address shows the final card. Select Preview video to play from the beginning. Select a paper design and the velvet waltz or candlelit cake scene. Sample previews start muted. Choose Sound on to hear the score. The editor's Include music option controls the exported soundtrack and guest music independently of preview volume.
3. Select Download video in the [editor](http://127.0.0.1:4200/editor/ruby-hour) for your personalized film. No account is required to download. The 18-second portrait animation includes a glitter reveal, a 3D scene, a calendar and a card emerging from an envelope. Drag the player timeline to inspect a frame. Keep the tab visible during export. The editor also offers a PNG. The downloadable card carries the core event details. Extra information, the photo and RSVP live on the interactive page.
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
- The original Three.js scene loads on demand. Reduced motion or unavailable WebGL uses a static invitation with direct access to the details. Video creation uses WebGL and exports a 720 × 1280 MP4 at 24 fps with WebCodecs H.264 support. Other compatible browsers use MediaRecorder for real-time MP4 or WebM capture. Only the animation is recorded. Player controls and guest replies are excluded.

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
- `src/assets/music` contains two original stereo scores for the waltz and birthday videos. The preview and download use the same music.
- `src/assets/videos` contains the sample MP4s and matching posters. Personalized videos are rendered locally from the same scenes.
- `src/assets/images` contains the local stationery, illustrations, silk backdrop and card designs.
- `server` contains the SQLite schema, HTTP handlers, development launcher and API tests.
