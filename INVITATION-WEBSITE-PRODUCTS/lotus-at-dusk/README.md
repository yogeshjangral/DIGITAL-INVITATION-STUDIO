# Lotus at Dusk

A private, standalone invitation for a fictional wedding in Udaipur. For local review only.

## Open the invitation

From the studio root run `node INVITATION-WEBSITE-PRODUCTS/lotus-at-dusk/serve.mjs` and open [the preview](http://127.0.0.1:4327/). An optional port number follows the command. Stop a foreground server with Ctrl+C. The folder can also travel on its own. Open `index.html` directly with the other files beside it. No install, Angular build, account or database is needed.

The snowflake in the upper left toggles snowfall. Open the wax seal to lift the illustrated sheet, then scroll to the reply form. Your device’s reduced-motion setting skips the snow and opens the letter immediately.

The page starts silent. Use the music control to play a short synthesised melody. Open the envelope to read the invitation. The date download is a sample calendar event. The map link opens an external search only if selected. Try the reply with fictional information. Reloading clears the reply.

This folder sits beside `products/`. Both the studio importer and offline menu read only `products/`. Keep this prototype separate. It has no listing, template ID, shared renderer or export targets.

## Editing and verification

- `index.html` holds the copy, address, map destination and ceremony time with its UTC offset. The countdown reads that time. Update the visible date, RSVP deadline, schedule, `wedding.ics` and lettering together for any future revision.
- `invitation.css` controls the layout, paper folds and reduced-motion treatment. `invitation.js` holds the interactions and score. The node server only exposes the named guest files on loopback.
- Check the [source record](ORIGINS.md) and `SHA256SUMS` before reuse. At the studio root, `npm.cmd run products:check` verifies the connected release. `npm.cmd run rights:status` shows the prototype separately. Stage the five files in `art/` with [the local register](asset-register.json) and its source records. Commercial permissions are pending.
