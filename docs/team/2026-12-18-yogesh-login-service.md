# Yogesh - December 18, 2026 - Development login service

Started on yogesh at 3e7eb23. Yogesh reported a code lookup error while testing on port 4200. The session paused before a handoff was written.

The frontend on 4200 returned HTTP 500 for the account check while the development API on 4317 was offline. Verified a private SQLite backup, then started the API alone with TypeScript stripping on Node 22.14.0. The account check and new code request returned HTTP 200. A fictional browser check verified the copied command. Yogesh confirmed code retrieval. The development store and disposable beta have separate accounts. Registration and end-to-end sign-in on 4200 were left unconfirmed at his request.

Adjusted the local start command in package.json, clarified errors in server/local-code.mjs and added tests in server/api.test.mjs. Updated README.md, docs/README.md, docs/DEVELOPMENT-PROGRESS.md and docs/team. The earlier run of npm.cmd run test:rights with NODE_OPTIONS=--experimental-strip-types passed 17 tests, including incomplete commands, directory mismatch and used codes. The API-only launch was exercised. A fresh combined development launch was not tested while the frontend was running.

No authentication policy, asset, dependency or commercial decision changed. The existing 41 registered files still need rights clearance. Local only. No deployment, merge, external contact or push.

The [local registration page](http://localhost:4200/register) requires a fresh development account for first use. Yogesh chose to skip this test and continue signed out. Resume only on request.
