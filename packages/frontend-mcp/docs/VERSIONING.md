# MCP Versioning Strategy

## 1. MCP Server Version

- **Source of truth:** `config/constants.js` → `MCP_VERSION` (e.g. `0.1.0`).
- **Exposed in:** Every public API response:
  - `GET /health` → `version`
  - `GET /auto-context` → `_meta.version`
  - `GET /rules` → `version`
  - `GET /templates` → `version`
  - `GET /templates/:id` → `version`
- **Use:** Clients and agents can require a minimum server version or adapt to breaking changes.

## 2. Context Schema Version

- The shape of `GET /auto-context` (and `.mcp/context.json`) is the **context schema**.
- **Current policy:** Schema is tied to server version. When we make a **breaking** change to the context shape (e.g. rename a top-level key, remove a field), we bump the **minor** or **major** server version and document it in CHANGELOG.
- **Non-breaking** changes (e.g. adding optional fields like `rules.conflicts`, `rules.authorityLevels`) do not require a schema version separate from the server version.
- **Future:** If we need to support multiple schema versions in parallel, we can add `_meta.schemaVersion` (e.g. `"1.0"`) and document compatibility in this file.

## 3. Rules File Versions

- Each rule file has `_meta.version` (e.g. in `rules/architecture.json`, `rules/package-policies.json`).
- **Purpose:** Track when rule content changed. Agents can cache rules and invalidate when version changes.
- **Bump:** On any edit to that rule file. Format: semantic-ish (e.g. `0.1.0` → `0.1.1` for small updates, `0.2.0` for new sections).

## 4. Summary

| What              | Where                 | When to bump                          |
| ----------------- | --------------------- | ------------------------------------- |
| MCP server        | `config/constants.js`  | Release; breaking API/schema changes  |
| Context schema    | Implicit in server     | Breaking context shape → bump server  |
| Rule files        | `_meta.version` in each file | Any change to that file        |
