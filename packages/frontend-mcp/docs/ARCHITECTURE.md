# MCP Platform — High-Level Architecture

## Purpose

The MCP server is a **local Model Context Provider** that supplies AI agents (Cursor, Antigravity, CLIs) with:

- **Rules** — Folder structure, package policies, naming, code standards.
- **Templates** — Scaffolds for components, services, hooks.
- **Context** — A single JSON payload (and optional file) that agents inject into their session.

Agents are expected to behave like a senior frontend engineer who already knows the project’s architecture; the MCP is the source of that knowledge.

---

## Components

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Clients        │────▶│  MCP Server      │────▶│  Rules /        │
│  (Cursor, CLI)  │     │  (Express)       │     │  Templates /    │
│                 │◀────│  GET /auto-      │◀────│  Prompts        │
└─────────────────┘     │  context, /rules │     └─────────────────┘
                        └──────────────────┘
                                 │
                                 ▼
                        ┌──────────────────┐
                        │  Workspace       │
                        │  (package.json,  │
                        │   .mcp/overrides)│
                        └──────────────────┘
```

- **Routes** — HTTP API: health, auto-context, rules, templates. No business logic; they call services and return JSON.
- **Core** — `contextPipeline`: assembles the canonical context from services. Optional 30s TTL cache.
- **Services** — Stateless modules: rulesService (load/merge rules), templatesService, promptsService, workspaceService, projectTypeDetector, packageReader, conflictResolver, validationEngine, logger.
- **Config** — constants, paths. Single place for PORT, version, and filesystem paths.
- **Rules** — JSON only (architecture, package-policies, naming-conventions, code-standards). Merge order: core → framework → global → project. Architecture is Level 1 (never overridden).
- **Project types** — Adapters under `project-types/<type>/` (e.g. react, next) for framework-specific rules and templates.

---

## Data Flow

1. Server starts: loads rules, prompts, templates, detectors. Optionally a workspace path (CLI or env).
2. On `GET /auto-context`: pipeline runs (or returns cached result). It uses projectType and workspace path to merge rules, resolve package conflicts, and attach templates list. Response includes `rules.conflicts` when workspace deps disagree with package-policies.
3. On `GET /rules`: returns merged rules (same merge order) for deep inspection.
4. On `GET /templates` / `GET /templates/:id`: list or fetch template definitions for scaffolding.

---

## Design Principles

- **IDE-agnostic** — JSON and file-based contract; no Cursor-specific code.
- **Data-driven rules** — All policy in JSON; services only load and merge.
- **Authority levels** — Level 1 (architecture) is absolute; Level 2 (packages, naming, code) applies only where listed; unknown packages = follow user freely.
- **Override precedence** — Documented in `docs/OVERRIDES.md`. Versioning in `docs/VERSIONING.md`.
