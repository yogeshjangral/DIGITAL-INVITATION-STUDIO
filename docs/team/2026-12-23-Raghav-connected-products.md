# December 23, 2026 - Connected products

Raghav on Raghav, starting revision c8c1768. The founder asked to combine the product workflow while keeping DIGITAL-INVITATION-STUDIO as the main application. The private product repository can be located anywhere. The personal parent directory has no project role.

The local importer in tools/products.mjs generates src/app/core/product-release.mjs from product.js, artwork.js and storefront.json in each product folder. The shared registry, venue renderer, marketplace, pricing demo links and simulated checkout now use the release. Retired listings keep a renderer and prior order support. The old drawing sources were copied and verified in the product library under origin-v1 before removing the studio duplicates. Shared application runtime changes and offline runtime changes remain separate.

The journey build and release check passed. Tests passed for 139 Angular cases, 37 API cases, 6 browser journeys and 3 importer cases. All 22 combinations of drawing and palette produced identical canvas commands. Checked addition, hiding, deletion refusal and artwork protections using temporary folders. Rights status still blocks commercial release with 41 registered assets pending review.

Preview locally using npm.cmd start and /templates or open index.html in the independent library. See the [connection guide](../TEMPLATE-SYSTEM.md#offline-product-library). Raghav owns the next backup and rights decisions. Each founder must link a trusted copy to refresh it on their own computer. Both repositories remain local and uncommitted. No deployment or external service was connected.
