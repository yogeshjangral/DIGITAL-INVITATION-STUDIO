# Your product library

DIGITAL-INVITATION-STUDIO contains the website and this product library in one Git repository. Both founders use the same checkout. From the studio root, run the following to verify the generated release.

    npm.cmd run products:check

Artwork is executable JavaScript. Store no private orders, customer photos, credentials or Exclusive work here.

| File inside products/<id> | What to edit |
| --- | --- |
| product.js | Name, fictional sample data and collection text |
| artwork.js | Editable drawing for the offline preview and studio |
| storefront.json | listed, position, alt, style and color |
| index.html | Open this file to show a standalone demo |

To add a product, duplicate a folder in products and use a new lowercase hyphenated ID. Match draft.template to that ID. Keep templateVersion 1 and choose a base with the right tier and rendering family. Update the text and original drawing. Keep collection.alt and storefront.alt equal when a collection exists. Set listed to false until ready for local listing. Use node catalogue.mjs here to update the offline menu. The private menu includes hidden products.

From the studio run npm.cmd run products:sync and restart the app. npm.cmd start also refreshes the linked library. The studio can use its generated release without a link on other machines. This does not publish anything.

Keep every previously imported folder. Retire products by setting listed to false. To change an existing drawing, opening text, tier or occasion, keep the old folder and add a new ID such as marigold-veranda-v2. Existing invitations retain their original ID. Edit sample details in the original only when they are fictional. Use a separate working copy outside the library for a specific customer.

The source and renderer.js in each folder run the offline demo. The studio runs its own shared layout, motion and server code. Those changes do not sync. origin-v1 preserves the initial TypeScript drawing sources for provenance. Edit individual artwork.js files for new products. SHA256SUMS records the initial demo export. No commercial rights approval or backup is implied.
