# Digital Invitation Studio

## Working with existing code

- Start code analysis with Codebase Memory MCP. Use `list_projects` to match the current checkout by its full root path, then check `index_status`.
- If the index is missing, stale, or unwatched, run `index_repository` through the active MCP session for this checkout and verify readiness and watch status. Keep the index outside the repository. Respect requests for read-only work.
- Use `search_graph` to locate relevant symbols. Before changing behavior, trace callers, dependencies, and affected tests with `trace_path` or `query_graph`. Before deleting or refactoring, check for other consumers.
- Verify graph results against current source files. Search directly for Angular template bindings, route strings, dynamic imports, and API paths that the graph may miss. Check both the live preview and export paths when changing invitation rendering.
- If MCP is unavailable or coverage is incomplete, continue with direct searches and source inspection. Mention any gaps that affect the answer.
- After changes, run relevant checks and refresh the index if it still reflects old code.
