# Milestone 19 release review

**Decision on December 18, 2026 — private testing only.** The local review build passed. The commercial check exited 1 because the required private evidence file was unavailable. Do not publish the review build. No staging service, beta invitations, live payments or external delivery were activated.

## Repeatable checks

Run from the project root. Tests use fictional data. The PostgreSQL rehearsal requires the local PostgreSQL tools and creates a temporary cluster.

| Command | Observed result |
| --- | --- |
| `npm.cmd test` | 79 tests passed in nine files |
| `npm.cmd run test:rights` | 16 API and rights tests passed |
| `npm.cmd run test:postgres` | 10 API tests passed, import, rollback and backup restoration verified |
| `npm.cmd run build:review` | Build and distribution checks passed. Initial bundle 315.05 kB, estimated transfer 88.36 kB |
| `npm.cmd run rights:status` | All 41 registered assets require review |
| `npm.cmd run check:commercial` | Blocked. The check verified 644 locked license records and asset integrity, then required private evidence |

Review environment was Windows with Node 26.15.0 and Chrome 159.0.8154.107. Node still warns about module detection for the shared TypeScript engine. Repeat on a supported deployment runtime before staging.

## Security and privacy

The API checks browser request metadata and JSON request shape, applies the existing request limits in UTF-8 bytes, and sets private response headers. The HTML requests no referrer from the first page load, including personal invitation routes. A local same-origin POST through the development proxy returned HTTP 200 with no-store. Automated checks covered invalid request formats, cross-origin rejection, account isolation, session revocation, administrator approval separation and anonymous guest restrictions.

The local checks target the development setup. Recheck proxy host and scheme handling, HTTPS, cookie settings, identity delivery, abuse controls, upload validation, secret storage, backup access and redacted logs in the intended hosting environment. Preserve authorized access to guest links and avoid retaining guest keys in diagnostics. See [security and privacy](SECURITY-AND-PRIVACY.md).

## Browser checks

An isolated Chrome profile loaded the built application on loopback with an anonymous API stub. Routes covered home, catalogue, Amber Stepwell preview, Kite Picnic editor, Amber Stepwell checkout, login, registration, customer and admin signed-out pages, custom contact, terms and privacy.

- At 320, 390, 768 and 1360 pixels the document stayed within the viewport. At 320 pixels the checked controls had accessible names, all images had alt attributes and each route had one main landmark with no duplicate IDs. Activating Skip to content focused main.
- With reduced motion, the hosted demo opened directly to details. The home entrance animation resolved to 0.01 ms with no sustained animation observed. With motion enabled, Enter opened the seal and focused details. Replay initially lost focus. Waiting for Angular to render the replacement control restored focus to the seal in Chrome and the regression test.
- Before scrolling, cycling through those widths on the catalogue allocated 1,382,442 canvas pixels versus 8,553,600 before the changes. Legacy image and video asset requests fell from 12 to zero during that check. At 390 pixels on a fresh load two thumbnails rendered first. After scrolling, all 11 loaded. This measures canvas sizes and resource requests, not elapsed load time.

Repeat manually with authenticated accounts, personal guest links, Hindi and long text, screen readers, keyboard-only navigation, zoom, other browsers, slower devices and network interruptions. The automated browser sample cannot establish full accessibility or production performance.

## Release blockers and responsibility

1. The founders need documented permission or approved replacements for each applicable asset and font, the brand and all 23 design names, contributor work, inline art, motion and distribution scopes. Follow the [rights guide](../rights/README.md). Keep evidence private. Rerun the checks against the exact intended release.
2. The engineering owner needs to verify the hosting controls above and the remaining [acceptance scenarios](TESTING-STRATEGY.md), including recovery and retention. The database rehearsal used disposable data.
3. Raghav reviews this checkpoint before milestone 20. Internal rehearsal can use fictional data. External testing, deployment, spending and commercial activation require separate decisions.

For rollback, restore the prior reviewed application sources as a unit in an isolated checkout. This milestone adds no schema or asset migration. Keep customer stores separate from test runs.
