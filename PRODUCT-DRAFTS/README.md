# Start each new invitation here

Both founders and all contributors use this workflow, including for design revisions. Keep one Git repository. Each draft is its own standalone website.

1. Create a new folder with a unique lowercase hyphenated name. For example, use `PRODUCT-DRAFTS/garden-evening/public/index.html`. Put only browser-ready files and local assets in public. Keep source, tests, the brief and asset provenance beside public in that draft folder. Start the [creative records](#original-prompts-and-creative-records) before generation.
2. Work from the brief using original or cleared assets and fictional data. Follow the design consultation and rights rules in AGENTS.md. Keep the studio, existing products, shared renderer, customer files, API and payment systems out of the draft. Simulate forms locally. Use draft-local dependencies and builds if needed.
3. From the main directory, run `node PRODUCT-DRAFTS/preview.mjs garden-evening`, replacing the example name. Open the printed local address. Each run uses its own port and serves just that draft's public folder. Stop it with Ctrl+C. Test only the draft while iterating. Do not run the main app or its product sync for a draft.
4. Show Raghav the standalone preview. Keep it here until he explicitly authorizes adding this specific version to the main website. Feedback, liking the design or another person's approval does not authorize integration. Record the decision, date and reviewed revision in the handoff. Keep drafts free of sensitive information because anyone with repository access can read committed files.
5. Only after permission, follow [the integration guide](../docs/TEMPLATE-SYSTEM.md#maintain-products). Adapt the approved work to a dedicated product folder, add its ID to the inclusion list, then verify the website and offline experience against the preview. Preserve earlier versions. Publication, rights clearance and GitHub updates remain separate decisions.

## Original prompts and creative records

For every new invitation and revision, copy [the starter folder](../docs/templates/draft-rights/) to `PRODUCT-DRAFTS/<unique-slug>/rights/`. Keep it outside `public/`. From the repository root in PowerShell, replace the example slug before running this once for a new draft.

```powershell
$draft = 'PRODUCT-DRAFTS/garden-evening'
New-Item -ItemType Directory -Path $draft -ErrorAction Stop
Copy-Item -LiteralPath 'docs/templates/draft-rights' -Destination "$draft/rights" -Recurse
```

1. **Before generating**, record the founder's original brief and prompts in `rights/original-prompts.md`. Include the AI provider, model if known, date, relevant account plan and terms in effect. Check whether the terms cover paid hosted invitations, customization, exports and offline delivery as applicable. Use fictional placeholders. Keep private originals, contracts, customer material and account details outside Git and reference them by a safe ID only.
2. **During creation**, design original artwork, layouts, copy, code and animation from the brief. Follow the design consultation in [AGENTS.md](../AGENTS.md). Never trace references, copy competitor templates or import unverified media. Record human choices, edits, rejected variants and revisions in `rights/creation-history.md`. Link each revision to its prompts and files. Record unknowns honestly.
3. **Before preview**, populate `rights/asset-origins.json` for artwork, fonts, scripts, inline visuals, motion, sound and any other inputs. Record each file's SHA-256 and link the entry to the draft's existing `asset-register.json`, `ORIGINS.md` and `SHA256SUMS` where applicable. Keep redistributable notices in `rights/licenses/` and include required notices with delivered files. Refresh affected entries after edits.
4. **Review each version** for close matches and missing permissions. Prefer original studio-controlled work or verified public-domain/CC0 material. Other licences require explicit owner approval before use. An AI output or a prompt alone proves no rights. Flag uncertainties, replace unsupported material and keep unresolved work out of commercial distribution. Preserve the draft records and reference them in the handoff after approval. Never ship internal prompt logs to customers.
5. **Custom Exclusive** means the studio will never reuse or resell that customer's design. Keep private work outside the shared repository. Do not promise worldwide uniqueness or transfer of unverified rights.
