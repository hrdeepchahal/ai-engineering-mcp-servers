# MCP Platform — Frontend Engineering Brain

A **Local MCP (Model Context Provider) Server** built in Node.js that acts as a central AI engineering brain for frontend development workflows.

## What This Is

The MCP server delivers architectural rules, development standards, component templates, and structured AI context to any IDE or AI agent — so AI behaves like a pre-trained senior frontend engineer who already understands your architecture, folder structure, design system, and coding standards.

**Target consumers:** Antigravity IDE · Cursor · Future AI agents · Local automation

---

## Quick Start

```bash
# Install dependencies
npm install

# Start the server
node server.js
```

Server runs on **http://localhost:4000**

```bash
# Verify it's running
curl http://localhost:4000/health
# → MCP Running
```

---

## API Endpoints

| Methods | Endpoint         | Status          | Description                            |
| ------- | ---------------- | --------------- | -------------------------------------- |
| `GET`   | `/health`        | ✅ Live         | Health check — returns `"MCP Running"` |
| `GET`   | `/auto-context`  | ✅ Live         | Full structured context for AI agents  |
| `GET`   | `/rules`         | ✅ Live         | Full rules payload (merged + overrides)|
| `GET`   | `/templates`     | ✅ Live         | List all code templates                |
| `GET`   | `/templates/:id` | ✅ Live         | Fetch a specific template              |

### 💻 CLI Script

The local MCP can also execute natively to drop a canonical `context.json` specifically inside your own external projects instantly without using HTTP.

```bash
# In the frontend-mcp root directory
npm run generate:context -- --workspace=/path/to/my-other-project
```

This automatically produces `/path/to/my-other-project/.mcp/context.json` for Copilot or Cursor to ingest!

### `/auto-context` Payload Example

```json
{
  "_meta": {
    "version": "0.1.0",
    "generatedAt": "2026-02-24T15:00:00.000Z"
  },
  "project": { "type": "react", "status": "static" },
  "rules": { ... },
  "systemPrompt": { ... }
}
```

---

## Project Structure

```
frontend_mcp/
│
├── server.js                        → Entry point. Registers routes, starts Express.
│                                      Future: delegates to core/ and routes/ modules.
│
├── core/                            → Framework-agnostic MCP core
│   └── README.md                    → HTTP lifecycle, context pipeline, logging, validation
│
├── routes/                          → Express route handler modules
│   └── README.md                    → health.js, context.js, rules.js, templates.js
│
├── services/                        → Business logic and data loaders
│   └── README.md                    → rulesService, templatesService, promptsService, etc.
│
├── config/                          → App-wide config, constants, adapter registry
│   └── README.md                    → constants.js, paths.js, registry.js, mcpPrinciples.js
│
├── rules/                           → AI enforcement rules (JSON config files)
│   ├── README.md                    → Authority levels, conflict modes, unknown package rule
│   ├── architecture.json            → Level 1: Folder structure (Week 5)
│   ├── package-policies.json        → Level 2: Package conflict modes (Week 5)
│   ├── naming-conventions.json      → Level 2: File/function/variable naming (Week 5)
│   └── code-standards.json          → Level 2: Code patterns and anti-patterns (Week 5)
│
├── templates/                       → Code generation templates
│   ├── README.md
│   └── services/                    → Shared service-layer templates (Week 3)
│       ├── axiosBaseQuery.json
│       ├── sseHandler.json
│       ├── featureApi.json
│       └── apiUrls.json
│
├── prompts/                         → Agent system prompts
│   ├── README.md
│   └── AGENT_SYSTEM_PROMPT.md       → Canonical agent prompt (Week 1 Day 4)
│
└── project-types/                   → Framework-specific adapters
    ├── README.md
    └── react/                       → React adapter (primary)
        ├── README.md
        ├── rules/
        │   └── architecture.json    → React folder structure overrides (Week 5)
        ├── templates/
        │   ├── components/          → React component templates (Week 3)
        │   ├── forms/               → Formik + Zod form templates (Week 3)
        │   └── hooks/               → Custom hook templates (Week 3)
        └── prompts/
            └── extensions.md        → React-specific prompt additions (Week 3)
```

---

## Architecture Principles

### Framework Scope

- **Current scope:** React JS projects only
- **Future:** Add Vite/Next/etc as new framework adapters with minimal core changes
- **Core is framework-agnostic.** React specifics live in `project-types/react/`

### Authority Levels

| Level       | Authority                              | Files                                           | Overridable?         |
| ----------- | -------------------------------------- | ----------------------------------------------- | -------------------- |
| **Level 1** | Absolute — always enforced             | `architecture.json`                             | ❌ Never             |
| **Level 2** | Policy-based — enforced only if listed | `package-policies.json`, naming, code-standards | ✅ Per conflict mode |

### Conflict Modes (Level 2)

| Mode       | Behavior                                          |
| ---------- | ------------------------------------------------- |
| `strict`   | Blocks non-standard package, explains why         |
| `warn`     | Uses MCP-preferred, notifies user                 |
| `adaptive` | Detects existing project choice, silently follows |
| `ask`      | Pauses, asks user, acts on answer                 |

**Unknown packages:** If a package is not listed in `package-policies.json` → AI follows user freely. No interference.

---

## 6-Week Roadmap

| Week       | Goal                                                                   | Status        |
| ---------- | ---------------------------------------------------------------------- | ------------- |
| **Week 1** | MCP Foundation — server, folder arch, rules skeleton, context endpoint | ✅ **Done**   |
| **Week 2** | Auto AI Integration — `.mcp/context.json`, workspace awareness         | ✅ **Done**   |
| **Week 3** | Template Engine — component/form/hook/service templates, template API  | ✅ **Done**   |
| **Week 4** | Project Intelligence — `package.json` reader, framework detection      | 🔄 **Active** |
| **Week 5** | AI Guardrails — validation engine, rules system, conflict resolution   | ⏳ Pending    |
| **Week 6** | Platform Mode — versioned context, overrides, logging, optimization    | ⏳ Pending    |
