# Getting Started — For AI Agents and IDEs

This guide is for integrators (Cursor, Antigravity, CLI tools) that consume the MCP server.

**Creating a new app in an empty folder?** See [Fresh project with MCP](FRESH_PROJECT_WITH_MCP.md) for the flow (get_scaffold_instructions, requiredFolders, requiredPackages, and full MCP stack).

---

## 1. Run the MCP server

```bash
cd /path/to/frontend_mcp
npm install
node server.js
```

Optional: point at a workspace so context and conflicts are workspace-aware.

```bash
node server.js --workspace=/path/to/your/react-app
# or
WORKSPACE_PATH=/path/to/your/react-app node server.js
```

Server listens on **http://localhost:4000** (see `config/constants.js` to change PORT).

---

## 2. Ingest context

**Option A — HTTP (recommended for live use)**

- `GET http://localhost:4000/auto-context`  
- Response is the full context: rules, templates list, conflicts, system prompt metadata. Inject this (or a summary) into the AI’s context at session start or when the project is opened.

**Option B — File (offline or pre-generated)**

- Run: `node bin/generate-context.js --workspace=/path/to/app`  
- This writes `.mcp/context.json` inside the app. Your IDE or agent reads that file. Schema is the same as `GET /auto-context`.

---

## 3. Use rules and conflicts

- **Rules:** `GET /auto-context` includes `rules.architecture`, `rules.packagePolicies`, and (when applicable) `rules.conflicts`. You can also call `GET /rules` for the full merged rules payload.
- **Authority:** `rules.authorityLevels` describes Level 1 (architecture, always enforced) vs Level 2 (policy-based, unknown packages = follow user).
- **Conflicts:** Each entry in `rules.conflicts` has `category`, `detected`, `preferred`, `conflictMode`, and optionally `askMessage` and `askRequired: true`. When `askRequired` is true, the agent should pause and ask the user before generating code that uses that package.

---

## 4. Use templates

- `GET /templates` — list template ids and metadata.  
- `GET /templates/:id` — full template (body and parameters) for scaffolding.  
- Prefer templates whose `framework` or `type` match the current project (context already filters by project type in `rules` and template list).

---

## 4b. Create-app flow (empty folder)

When the user asks to **create a new React app** or **Next.js app** in an empty folder (e.g. "create a react app", "create next app"):

- **`GET /scaffold?projectType=vite-react`** or **`GET /scaffold?projectType=next`** — returns scaffold steps (commands to run), plus the same rules and template list that project type would get after detection. Use this **before** any project exists so the AI gets the right stack and MCP structure.
- In Cursor, the MCP tool **get_scaffold_instructions** calls this endpoint. The project rule in `.cursor/rules/create-app-mcp.mdc` tells the AI to call it when the user asks to create a React or Next app in an empty folder.
- After the app is created, `GET /auto-context` will detect the project type from `package.json` and continue to supply the correct rules.

---

## 5. System prompt

- Context includes `systemPrompt.path`, `systemPrompt.filename`, and an instruction to read that file. Agents should read the file at `systemPrompt.path` and apply its instructions as part of their system behavior.

---

## 6. Versioning

- Every response includes a `version` (or `_meta.version`). Use it to require a minimum MCP version or to adapt to breaking changes. See `docs/VERSIONING.md`.

---

## 7. Overrides (optional)

- **Project:** Put overrides in the workspace at `.mcp/overrides.json` (see `docs/OVERRIDES.md` for shape).  
- **User/global:** Set `MCP_GLOBAL_OVERRIDES` to a path, or create `~/.mcp/overrides.json`.  
- Overrides only affect packagePolicies, namingConventions, and codeStandards — not architecture.
