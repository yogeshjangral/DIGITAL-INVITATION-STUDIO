# Digital Invitation Studio

## Design and asset rights

- Consult Open Design (Local Codex) for every design question, concept, prototype and review. Use the current design brief and compare proposals with the user's requirements. If the integration is unavailable, disclose that and flag the pending review.
- Apply the user's copyright-free requirement across the storefront, dashboards, demos, every invitation template and guest experience. Cover copy, illustrations, photos, icons, logos, fonts, 3D assets, motion, audio and video.
- Create original studio-controlled work or use verified public-domain or CC0 material. Do not copy reference designs. For any other third-party license, including open font licenses, obtain explicit user approval before use. Free downloads, royalty-free labels and AI generation alone do not establish clearance.
- Document the source, creator, rights evidence and any obligations for each asset. Verify commercial use, adaptation, embedding and reuse across paid customer sites. Flag unverified assets for replacement or clearance before publication. Check existing assets before reuse.
- Keep customer uploads separate from reusable designs. Require confirmation of rights for the specific invitation and never repurpose private or Exclusive material without permission.

## Working with existing code

- Start code analysis with Codebase Memory MCP. Use `list_projects` to match the current checkout by its full root path, then check `index_status`.
- If the index is missing, stale, or unwatched, run `index_repository` through the active MCP session for this checkout and verify readiness and watch status. Keep the index outside the repository. Respect requests for read-only work.
- Use `search_graph` to locate relevant symbols. Before changing behavior, trace callers, dependencies, and affected tests with `trace_path` or `query_graph`. Before deleting or refactoring, check for other consumers.
- Verify graph results against current source files. Search directly for Angular template bindings, route strings, dynamic imports, and API paths that the graph may miss. Check both the live preview and export paths when changing invitation rendering.
- If MCP is unavailable or coverage is incomplete, continue with direct searches and source inspection. Mention any gaps that affect the answer.
- After changes, run relevant checks and refresh the index if it still reflects old code.

## Original design work

- Create new artwork, copy, layouts and motion from the event brief. Do not trace a reference, reproduce a competitor's distinctive composition or sequence, or reuse their screenshots, names or media as template assets.
- Do not copy templates or competitor code. Search engines and Pinterest do not supply permission. Do not use third-party artwork, music, stock, characters or logos without documented rights for the actual distribution.
- Include sources, usage rights and SHA-256 records for new media. Never infer approval from a successful build, local reproduction or lack of search results. Use the commercial gate in the README.
- Record the origin and usage rights of new designs and media as described in the README. Flag missing permissions or close matches before recommending release.
- Treat every new media file, illustration, template, external embed and dependency as unverified until checked. Run `npm.cmd run rights:status` after adding or modifying creative work and `npm.cmd run rights:staged` before committing. Report the affected paths and outstanding permissions to the user. Never manufacture evidence, silence alerts, bypass the hook or mark a commercial review approved on the user's behalf.
- Review shared scenes, guest pages, exported cards and films, posters, intro clips and sample downloads together. Regenerate affected samples when designs change.
