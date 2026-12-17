# Digital Invitation Studio

**Commercial release blocked pending rights review.** See the [rights guide](rights/README.md) and [unsigned license form](LICENSE.md). The project name and all 12 template names await clearance.

An Angular 21 invitation editor with illustrated and Three.js openings, personalized guest pages and a local Node/SQLite service.

## Run locally

The default command keeps SQLite. To try the current app with an empty, temporary PostgreSQL database, run `npm.cmd run start:postgres` and open [port 4201](http://127.0.0.1:4201/). Records disappear at shutdown. Read [requirements and recovery checks](docs/MILESTONE-03.md).

Use Node 22.14 or compatible Node 22/24 with built-in SQLite. Install once with `npm.cmd ci` and start with `npm.cmd start`. Open [the local studio](http://127.0.0.1:4200/). Use the same hostname throughout your session.

The start script launches Angular on port 4200 and the API on loopback port 4317. Angular proxies `/api/**` to the service. Running `ng serve` alone omits the API. A Node experimental SQLite warning is expected on Node 22.14.

## Create and share

1. Open [Video templates](http://127.0.0.1:4200/templates?format=video) and choose [Petals on Pichola](http://127.0.0.1:4200/preview/petals-on-pichola), [Lemon Tide](http://127.0.0.1:4200/preview/lemon-tide), [Eight Stars at Dusk](http://127.0.0.1:4200/preview/eight-stars-at-dusk), Midnight Vows or Candlelight. Visible thumbnails loop the first nine seconds silently. Use Pause animations to stop them. With reduced motion enabled, choose Play animations to start them. Select Preview video to play the sample. The download icon saves the sample MP4 directly. Use the Cards tab for stationery.
2. Choose Edit video details. Separate two names with & to show their initials and individual names in the illustrated openings. Changing the names or venue shows the stage. Editing the date shows the calendar, dial or rosette, and editing the time or address shows the final card. Select Preview video to play from the beginning. Select the printed paper and animated scene independently. Sample previews start muted. Choose Sound on to hear the score. The editor's Include music option controls the exported soundtrack and guest music independently of preview volume.
3. Select Download video in the [editor](http://127.0.0.1:4200/editor/petals-on-pichola) for your personalized film. No account is required to download. The 18-second portrait animation includes an illustrated or 3D opening, a date reveal and a card emerging from an envelope. Drag the player timeline to inspect a frame. Keep the tab visible during export. The editor also offers a PNG. The downloadable card carries the core event details. Extra information, the photo and RSVP live on the interactive page.
4. Register or log in from the editor to save. The draft stays in memory while you sign in within the app. Reloading before saving discards unsaved changes.
5. Confirm content rights, accept the terms and publish in [My Studio](http://127.0.0.1:4200/dashboard). Anyone who has the guest URL can open the event and RSVP. Responses on sample previews are demonstrations only.
6. Open the guest link in another browser window on this computer. Reply to the invitation, then refresh the dashboard replies to see attendance, plus-ones and notes. CSV export is available after the first response. Multiple submissions are separate responses.
7. Updating a live invitation requires fresh confirmation and preserves its URL and replies. Unpublish disables the link. Deleting an invitation also deletes its replies.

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
- The renderer loads on demand. Illustrated scenes use Canvas 2D. The sapphire waltz and cake require WebGL. Guest pages offer a static invitation with direct access to the details for reduced motion or when playback is unavailable. Video creation exports a 720 × 1280 MP4 at 24 fps with WebCodecs H.264 support. Other compatible browsers use MediaRecorder for real-time MP4 or WebM capture. Only the animation is recorded. Player controls and guest replies are excluded.

## Copyright alerts

`npm.cmd start` watches the project while you work. To monitor it without starting Angular, run `npm.cmd run rights:watch`. The local [admin dashboard](http://127.0.0.1:4200/admin) shows affected files, reasons, expiring permissions and release reviews. A warning means stop and check the work before commercial use.

For a new checkout, run `npm.cmd run rights:hook` to install the local Git check and `npm.cmd run rights:editor` for VS Code notifications. See the [alert guide](rights/README.md#copyright-alerts) for setup, limits and how to resolve a warning.

## Verification

```powershell
npm.cmd test
npm.cmd run test:rights
npm.cmd run check:assets -- --index
npm.cmd run build:review
npm.cmd run rights:template
```

The service test uses an in-memory database. Local QA output is written to dist/studio/browser. Only npm.cmd run build creates a commercial archive after the private evidence checks. Direct Angular builds skip those checks.

## Code map

- `src/app/core` contains event models, the design library, account state and API helpers.
- `src/app/features` contains home, catalogue, preview, guest, editor, account, dashboard and information pages.
- `src/app/shared/experience` contains the 3D stage, guest information and RSVP, card renderer, downloads and message inbox.
- `src/assets/music` contains two original stereo scores for the waltz and birthday videos. The preview and download use the same music.
- `src/assets/videos` contains the sample MP4s and matching posters. Personalized videos are rendered locally from the same scenes.
- `src/assets/images` contains the local stationery, illustrations, silk backdrop and card designs.
- `server` contains the SQLite schema, HTTP handlers, development launcher and API tests.

## Design and media review before release

### Illustrated collection, 17 December 2026

The previous three wedding films and two-phone homepage were retired following a visual review. Existing preview and editor links resolve to their replacements. The studio maps old saved events to new defaults when it reads them. The original event IDs, replies, personal details and existing database records are preserved.

| Design | Illustration and motion | Paper and scene key | Previous links |
| --- | --- | --- | --- |
| Petals on Pichola | Folded water lilies opening in sequence on a rose lake | swans | ruby-hour, swan-serenade |
| Lemon Tide | Citrus branches, stepped harbour houses, a travelling sailboat and gulls | coast | pastel-riviera |
| Eight Stars at Dusk | Eight mosaic stars rotating into place and lighting up in sequence | jali | niqah, moonlit-jali |

The new drawings were authored with AI assistance in `src/app/shared/experience/landscapes.ts` for this project. The geometry, gradients and animation are defined in code. No external illustrations were imported for these scenes. The lettering and timing live in `film.ts`. The existing Fontsource fonts and local waltz soundtrack are reused. The homepage presents the rendered posters as a selectable fan of prints. Keep the code and review records with the release. No legal clearance or exclusivity is implied.

### Digital Invitation Studio artwork and release review

The 17 previous generated image files are excluded. The mobile hero was retired and the other 16 files were replaced by procedural drawings. The [retirement inventory](rights/retired-images.json) records the previous digests. The mark and favicon use the local three-petal SVG. The card ornament is shared with the film renderer.

Midnight Vows uses a rotating brass orrery, a waltzing couple and a date dial. Candlelight opens a hinged gift around a tiered cake, lights three wicks in sequence and unfolds a paper rosette around the date. Both preserve the original scene keys for saved events. The five posters, silent intros and full samples use the shared renderer.

To reproduce the assets, install Sharp, playwright-core and FFmpeg in a separate tooling directory, make those modules available through `NODE_PATH`, and set `FFMPEG` to the encoder executable. Chrome and the project's esbuild installation are required for video generation.

- `node tools/draw-art.cjs` overwrites the 16 illustrations, textures and papers.
- `node tools/verify-scores.cjs` synthesizes both scores under out-tsc and compares them with the distributed masters. Use the original encoder build for exact comparisons.
- `node tools/render-landscapes.cjs` overwrites all five sets of samples and the three illustrated papers. Pass current film IDs to select specific films. The `--proof` flag skips encoding and still writes selected illustrated papers. Review the card and stage frames under .verify/landscapes.
- Recheck origins and licenses before updating the [register](asset-register.json). Retain source revisions and evidence privately. Review the generated rights form again after changes. The [rights guide](rights/README.md) explains the checks, private evidence, complaint handling and release process.

### Historical search log, 17 December 2026

These checks predate the current branding, artwork and final films. They do not clear the current release.

- The new names distinguish the films from [Eternal Wedding Bells](https://www.eternalweddingbells.com/templates/swan-serenade) and [Diya House](https://diyahouse.com/card/wedding-moonlit-jali-premium/). Public web searches found no clear invitation listing with either replacement title.
- [USPTO Trademark Search](https://tmsearch.uspto.gov/search/search-information) returned no results for the exact combined-mark phrase searches `CM:"Petals on Pichola"`, `CM:"Eight Stars at Dusk"`, `CM:"Digital Invitation Studio"`, `CM:"Lemon Tide"` and `CM:"Midnight Vows"`. Candlelight returned 148 records including inactive files. Restricting that search with `AND LD:true AND (IC:009 OR IC:016 OR IC:042)` returned four results, including longer names. Review the actual goods, services and similar marks before using it as a brand. This is a limited US screen. No conflict decision was made for other card names.
- [IP India](https://tmrsearch.ipindia.gov.in/tmrpublicsearch/) required an OTP and CAPTCHA. [WIPO](https://branddb.wipo.int/en/quicksearch) and [TMview](https://www.tmdn.org/tmview/) did not return usable search forms. Indian and wider checks remain open, including similar spellings, pronunciation and logo marks.
- Google Lens requested verification on the logo and Lemon Tide. Bing Visual Search did not process the logo or the posters for the three illustrated films and Midnight Vows. There is no public reverse-image result. Use the final posters and logo to complete that check before publication. No customer uploads were submitted.
- Local comparison only. The five sample posters, three illustrated papers and logo had no identical 256-bit grayscale difference hashes against full and cropped versions of 42 local reference screenshots. This cannot establish independent creation or rule out similarity. Keep release evidence in a private location.

### Checklist for every new design or replacement

1. Keep a dated record of the design ID, author, independent brief, sketches, source files, asset paths, origin, permission or license, restrictions, evidence location and reviewer. Keep contracts and personal information private.
2. Check that permissions cover commercial templates, user customization, guest links, downloadable samples and customer exports. For music check both the composition and recording, including use with video. Check attribution, territory and expiry.
3. Compare the finished layout and motion with known references. Reverse-search artwork you are authorized to submit. Investigate close matches. A different name, altered colours or an empty search result cannot establish clearance.
4. Check the homepage, gallery, editor, saved invitations, guest page, PNG and video exports. Rebuild affected posters, intro clips and full samples. Inspect the production output for obsolete files because Angular copies all of `src/assets`.
5. Keep the review with the release record. Before public launch, provide a monitored contact for rights concerns. The current inbox runs locally. Set STUDIO_COPYRIGHT_EMAIL on both the API and build hosts after verifying the mailbox.
