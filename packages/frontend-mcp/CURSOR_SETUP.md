# Use Frontend MCP in Cursor — Simplest Way

## 1. Open Cursor’s MCP config

- **Mac/Linux:** `~/.cursor/mcp.json`
- **Windows:** `%USERPROFILE%\.cursor\mcp.json`

If the file doesn’t exist, create it.

## 2. Add the server

Paste this (and fix the two paths):

```json
{
  "mcpServers": {
    "frontend-mcp": {
      "command": "node",
      "args": ["/data/Workstation/mcp/frontend_mcp/bin/mcp-stdio.js"],
      "env": {
        "WORKSPACE_PATH": "/path/to/your/project",
        "HOST": "http://localhost",
        "PORT": "4000"
      }
    }
  }
}
```

- Replace **`/data/Workstation/mcp/frontend_mcp/bin/mcp-stdio.js`** with the **full path** to `bin/mcp-stdio.js` in your Frontend MCP repo (if different).
- Replace **`/path/to/your/project`** with the **full path** to the project you’re working in (the app where you want MCP rules and templates to apply).
- **`HOST`** (optional) — IP or hostname the API uses (server bind and stdio bridge URL). Default: `localhost`. Use e.g. `127.0.0.1` or your machine’s IP if needed.
- **`PORT`** (optional) — Port for the HTTP server. Default: `4000`. Same value is used across the project (server and stdio bridge).

If you already have other servers in `mcp.json`, add only the `"frontend-mcp"` block inside `mcpServers`.

## 3. Restart Cursor

Reload the window or restart Cursor so it loads the MCP server.

## 4. Use it

In Cursor you’ll see the **frontend-mcp** server and these tools:

- **get_auto_context** — full context (rules, templates list, prompt info)
- **get_rules** — architecture and package rules
- **get_templates** — list of templates
- **get_template** — full template by id (for scaffolding)
- **get_scaffold_instructions** — when the user says "create a react app" or "create next app" in an **empty folder**, call this with `projectType: "vite-react"` or `projectType: "next"` to get scaffold steps (commands to run) plus MCP rules and templates for that stack. Then follow the steps and use the returned rules for all generated code.

**Create-app flow:** If the user asks to create a new React app or Next.js app in an empty directory, call **get_scaffold_instructions** first (not only get_auto_context), then follow the returned scaffold steps and rules. The project rule in `.cursor/rules/create-app-mcp.mdc` enforces this.

Use them from the MCP / tools UI when you need rules or templates.

---

**Tip:** To use MCP for the **same repo** you’re editing (this frontend_mcp repo), set `WORKSPACE_PATH` to `/data/Workstation/mcp/frontend_mcp`. To use it for **another app**, set `WORKSPACE_PATH` to that app’s folder.
