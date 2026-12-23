# December 23, 2026 - Yogesh's local merge check

Yogesh asked to unblock a local commit on `yogesh` at `4e0c9c9` during the merge of `144675d`. Git still held conflict markers in the staged `package.json`. The working copy had two start scripts.

Kept the Node 22.14 type stripping flag and the incoming scripts in `package.json`. Removed a duplicate block in `server/local-code.mjs` while retaining the guidance for both development and beta terminals. Updated `server/api.test.mjs` to await code issuance.

The staged rights check and installed pre-commit hook allowed development. All 48 tests in `npm.cmd run test:rights` passed with `NODE_OPTIONS=--experimental-strip-types`. A separate check confirmed the beta guidance for a missing local code. No browser preview was needed.

Yogesh can retry the local merge commit. The hook and clearance requirements are unchanged. All 41 registered files still require commercial review. No publication or GitHub update.
