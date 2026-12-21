# Raghav - December 19, 2026 - Local login help

Started on Raghav at dc188f4 with milestone 21 in progress. Raghav took over the remaining manual checks and reported repeated missing local codes. The account page directed every user to a separate shell. That shell normally lacks the running beta's temporary authentication directory.

In beta:local, keep the server running. Use Copy command and paste into the terminal displaying the beta URL. Press Enter. Use the newest command within ten minutes. A fresh beta requires registration again. With npm start use a separate project shell. Local Codex reviewed the wording.

Updated src/app/features/authentication/account.html, server/local-code.mjs, tools/beta-terminal.test.mjs and the handbook, progress and team index. The disposable test reproduced a failed lookup in a different directory, then completed login using the same challenge in the beta terminal. The isolated Angular build passed. The current beta was left running with its original page. The next npm.cmd run beta:local rebuild includes the new help.

No authentication rules or media changed. Rights status still flags all 41 files. Raghav resumes catalogue check 06. No staging, commit, push or provider changes.
