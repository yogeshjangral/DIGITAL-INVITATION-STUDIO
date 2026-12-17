# Current status and handoff

**Joining the project?** Read the [developer walkthrough](README.md) for local setup, a worked example and debugging tips. The walkthrough follows the source at 6495a0c. It does not establish runtime test results.

## 2026-12-17 — documentation checkpoint

- **Authorized scope** — project documentation and agent handoff. No application changes authorized. No development milestone started. No deployment, live payments or purchases authorized.
- **Planning** — 15 phases covered, financial integration deferred, 15 follow-up decisions approved. See [decision history](DECISION-LOG.md). Documentation is a consolidated record of available decisions. Missing feature names or prices are not approved defaults.
- **Baseline** — branch Raghav at 6495a0c before documentation edits. [Root README](../README.md) describes Angular, Node, SQLite, invitation pages and downloadable media. This is a documentation baseline only. No implementation audit or migration has taken place.
- **Release blocked** — rights review outstanding. [Rights requirements](COPYRIGHT-AND-RIGHTS.md) apply to existing and future material.
- **Documentation maintenance** — update the affected pages during each change using the [developer checklist](README.md#keep-the-handbook-current). The owner requested ongoing updates for developers and agents.
- **Design preparation** — recovered the saved brief locally and compared it with later workflow decisions. Prepared [two shopper tasks and a comparison table](DESIGN-GUIDELINES.md) for four directions. The built-in connection remained closed, but a direct local connection reached the existing design project and listed Local Codex. The first comparison brief awaits confirmation. No previews generated or approved.
- **Shared context** — the [handbook](README.md) now opens with the business, customer journey and technical overview. Confirmed that the local Codebase Memory project handoff points to the repository instructions, blueprint, progress and decision log. Other machines need access to the files and their own tooling.
- **Next** — confirm the review brief, generate the four storefront previews in the separate design workspace and review them individually. Present the consolidated plan and outstanding decisions to the owner, then obtain explicit development approval before [milestone 01](DEVELOPMENT-ROADMAP.md). Keep payment integration until milestone 21.
- **Unresolved** — [deferred choices](FUTURE-FEATURES.md), precise catalog of older add-ons and module lists, visual review, actual production cost and asset clearances.
- **Verification scope** — documentation links, roadmap and decision coverage, repository status and local handoff lookup. Application tests and visual checks belong to later work.

## Start any new session

1. Read [AGENTS.md](../AGENTS.md), [blueprint](MASTER-BLUEPRINT.md) and [decision log](DECISION-LOG.md). Check git status, branch and recent changes. Compare against this checkpoint.
2. Read the relevant topic. For code analysis, match Codebase Memory to the full path and check indexing and watch status. Open files directly if the tool is absent or misses Markdown.
3. State the current milestone, permitted work, blockers and next action. Do not infer approval from a checkbox or the presence of a roadmap.
4. After authorized work, update this page and affected documents. Never label planned work as tested. Record a commit ID only once it exists.

## Reusable handoff for an agent without automatic discovery

> Read AGENTS.md, docs/MASTER-BLUEPRINT.md, docs/DEVELOPMENT-PROGRESS.md and docs/DECISION-LOG.md in this checkout. Verify the working tree. Summarize approved scope, existing behavior, open decisions and next steps before proceeding within the owner's authorization.

## Progress entry format

Date and branch or commit · milestone · permission and source · changed paths · checks and results · unresolved risks · next step · review outcome. For bugs include reproduction, impact, owner and retest evidence. Keep older checkpoints below the current one.
