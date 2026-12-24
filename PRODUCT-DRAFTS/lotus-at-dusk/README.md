# Lotus at Dusk

A private, standalone invitation for a fictional wedding in Udaipur. For local review only.

## Open the invitation

From the studio root, run `node PRODUCT-DRAFTS/preview.mjs lotus-at-dusk` and open the local address it prints. For [port 4327](http://127.0.0.1:4327/), run `node PRODUCT-DRAFTS/lotus-at-dusk/serve.mjs`. An optional port number follows the latter command. Stop a foreground server with Ctrl+C.

To preview offline, open [public/index.html](public/index.html). Keep the contents of `public/` together. No install, Angular build, account or database is needed.

Three-dimensional red rose petals, crimson blossoms, and botanical rose leaves drift continuously across both the starting cover and the opened letter, with no snow icon or toggle. Open the wax seal to burst the red petals and leaves outward and unfold the whole invitation card as a floating 3D layered sheet with subtle pointer tilt, golden sheen, scroll micro-tilt, staggered inner animations, countdown plaques with tick-flips, and an interactive 3D schedule timeline. The RSVP section has been removed. Your device’s reduced-motion setting skips the floating petals and 3D motion and opens the letter immediately.

The page starts silent. Use the music control to play a short synthesised melody. Open the envelope to read the invitation. The date download is a sample calendar event. The map link opens an external search only if selected. Try the reply with fictional information. Reloading clears the reply.

This standalone draft stays out of both catalogues. Keep guest-facing files in `public/` and rights records, checksums and design notes in the draft root.

## Editing and verification

- `public/index.html` holds the copy, address, map destination and ceremony time with its UTC offset. The countdown reads that time. Update the visible date, RSVP deadline, schedule, `public/wedding.ics` and lettering together for any future revision.
- `public/invitation.css` controls the layout, paper folds and reduced-motion treatment. `public/invitation.js` holds the interactions and score. The node server only exposes the named guest files on loopback.
- Check the [source record](ORIGINS.md) and `SHA256SUMS` before reuse. Run `npm.cmd run rights:status` from the studio root to review the standalone entries. Stage the five files in `public/art/` with [the local register](asset-register.json) and its source records. Commercial permissions are pending.
