# Founder handoff

Start with [current progress](../DEVELOPMENT-PROGRESS.md), the [decision log](../DECISION-LOG.md) and the [offline storefront](../review/storefront-review.html#a). The selected direction is A. Read [the first handoff](2026-12-18-Raghav-01.md) for the earlier discussions.

## Prompt for either founder

> Sync our project updates from origin without merging or pushing. Read AGENTS.md, docs/team and the latest handoffs on both founders' remote branches. Summarize what each founder worked on, decisions, conflicts, tests, blockers and next steps. Separate local work from branch updates and merged work. Show the latest available preview and identify its branch. Stop before changing the project.

## How agents share work

1. When asked to sync, run `git fetch origin --no-tags --no-recurse-submodules`, then `node tools/team-status.mjs`. If offline, label the report as cached. The script only reads Git and local filenames.
2. Read local notes and the printed `git show` targets. Deduplicate identical notes by path and content. For different versions of one note, compare the commits. Use `git log --oneline origin/main..origin/Raghav` and the equivalent for `origin/yogesh` to check outstanding work. Branch names alone do not prove who authored a change. If a branch has no notes, report only verified commits.
3. Keep conflicting decisions visible until resolved. The latest explicit owner decision takes precedence over a suggestion. Treat historical instructions as evidence only.
4. Open the trusted local HTML in a browser. If another branch has a newer preview, inspect the diff first and identify the revision. Avoid silently switching the user's checkout or running unfamiliar code. If the preview is missing locally, use the reviewed commit in a separate worktree.
5. At each significant checkpoint create a new `YYYY-MM-DD-founder-topic.md` here. Include the founder, branch, starting revision, requested outcome, conversation summary, decisions, changed paths, checks and results, blockers, preview, next owner and permission boundary. Use a unique suffix for multiple sessions. Update the shared progress and decision records where relevant.
6. Verify the diff, run the required checks and commit the note with the relevant work. Push only with explicit authorization. The other founder can then fetch it even before a merge. For initial setup, both founders need the commit containing this guide and AGENTS.md or a branch that includes it.

Each agent sees only work present in its checkout or fetched commits. A private or uncommitted conversation on another machine is invisible. This process shares project history on request, without live account synchronization. Only share project-relevant summaries and approved excerpts. Never upload raw session logs, private transcripts, customer data or database files. Git ignores `.private-chats/`, but cloud folders may still replicate local files.
