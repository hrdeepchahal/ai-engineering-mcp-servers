# Override System — Precedence and Locations

## Precedence (lowest to highest priority)

1. **Core rules** — `rules/*.json` in the MCP server repo (defaults).
2. **Framework adapter** — `project-types/<type>/rules/*.json` (e.g. `project-types/react/`). Applied when `projectType` is detected (e.g. `react`, `next`).
3. **Global / per-user overrides** — Single file applied to all workspaces for this user.
4. **Project overrides** — `.mcp/overrides.json` in the workspace root. Highest priority; project-specific.

**Exception:** Architecture rules (Level 1) are **never** overridden. Only core and framework architecture files apply; global and project overrides cannot change architecture.

---

## Where overrides are loaded from

| Layer        | Source (optional) | Example path / env |
| ------------ | ----------------- | -------------------- |
| Core         | MCP repo          | `rules/package-policies.json` |
| Framework    | MCP repo          | `project-types/react/rules/package-policies.json` |
| Global/user  | User machine      | `MCP_GLOBAL_OVERRIDES` or `~/.mcp/overrides.json` |
| Project      | Workspace         | `<workspace>/.mcp/overrides.json` |

- **Global:** Set `MCP_GLOBAL_OVERRIDES` to an absolute path to a JSON file. If unset, the server looks for `~/.mcp/overrides.json`. If the file is missing or invalid, it is skipped (no error).
- **Project:** Optional. Create `<workspace>/.mcp/overrides.json` to override packagePolicies, namingConventions, or codeStandards for that workspace only.

---

## Override file shape

Same shape as the rule blocks you want to override (partial merge):

```json
{
  "packagePolicies": { "categories": { "css": { "conflictMode": "adaptive" } } },
  "namingConventions": { "files": { "reactComponent": { "rule": "PascalCase" } } },
  "codeStandards": { "typescript": { "strictMode": { "level": "error" } } }
}
```

Do **not** put `architecture` in override files; it is ignored. Architecture can only be extended via framework adapters (`project-types/<type>/rules/architecture.json`).
