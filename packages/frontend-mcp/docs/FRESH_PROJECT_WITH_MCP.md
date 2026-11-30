# Fresh Project with MCP

This guide explains how to create a **new** React or Next.js app in an **empty folder** using the MCP so that the AI follows MCP rules and structure from the first file.

---

## When to use this

- You open an **empty folder** in Cursor (no `package.json`, no existing app).
- You want to start a **Vite + React** or **Next.js** app and have all generated code follow MCP architecture, package policies, and templates.

**Not for:** Existing projects. For existing codebases, the MCP uses project-type detection and overrides; see [GETTING_STARTED.md](GETTING_STARTED.md).

---

## Prerequisites

1. **Cursor** with the Frontend MCP configured (see [CURSOR_SETUP.md](../CURSOR_SETUP.md)).
2. **WORKSPACE_PATH** in MCP config set to the **empty folder** where you want the app (or leave unset; the folder you open is the workspace).

---

## Steps

1. **Open the empty folder** in Cursor (e.g. `File → Open Folder` and choose an empty directory).

2. **Ask in chat**, for example:
   - *"Create a react app"*
   - *"Create a Vite React app"*
   - *"Create next app"*
   - *"Scaffold a Next.js app here"*

3. **The AI will:**
   - Call the MCP tool **`get_scaffold_instructions`** with `projectType: "vite-react"` or `"next"`.
   - Receive scaffold steps (CLI commands), **requiredFolders**, **requiredPackages**, and full MCP rules/templates.
   - Run the create-app command (e.g. `npm create vite@latest . -- --template react` or `npx create-next-app@latest .`).
   - Install dependencies, create any missing MCP-required folders, install the MCP preferred packages (RTK, axios, Tailwind, formik, zod, sonner, etc.), set up env, Tailwind config, RTK + dummy API, Sonner, and testing.
   - Use the returned rules and **GET /templates/:id** for all generated code so it follows MCP structure.

4. **You don’t need to** run any manual commands yourself — just have MCP and Cursor set up and ask to create the app. The AI runs the steps and applies MCP rules.

---

## What the MCP returns for a fresh project

When the AI calls `get_scaffold_instructions`:

- **scaffoldSteps** — Ordered steps (create app, install deps, create folders, install MCP stack, env, Tailwind, RTK + dummy API, toasts, testing).
- **requiredFolders** — Exact folder paths to create (e.g. `src/components`, `src/pages`, …).
- **requiredPackages** — Preferred packages from MCP policy (dependencies and devDependencies) so the stack matches MCP from day one.
- **rules** — Architecture, packagePolicies, namingConventions, codeStandards for that project type.
- **templates** — List of template ids; the AI uses **GET /templates/:id** to scaffold services, components, etc.

---

## After the app is created

Once the app exists and has a `package.json`, the MCP will **detect** the project type automatically. From then on:

- **get_auto_context** and **get_rules** return the correct rules and any package conflicts.
- All new code should continue to follow the same MCP rules and templates.

No need to pass intent anymore; detection handles it.
