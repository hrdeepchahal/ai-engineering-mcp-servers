# config/

## Purpose

The `config/` directory holds **application-wide configuration, constants, and the framework adapter registry**.

It is the single source of truth for all configurable values: server port, file paths, adapter registration, and MCP platform settings.

## Responsibility

- Define server constants (port, version, environment)
- Define all resolved filesystem paths (rules dir, templates dir, prompts dir)
- Maintain the framework adapter registry (maps `projectType` → adapter folder)
- Store MCP platform-level design principles in structured form

## Rules

- ❌ No runtime logic — config files export plain objects or constants only
- ❌ No secrets or credentials
- ✅ All paths that other modules use must be defined here
- ✅ Adding a new framework adapter requires only a change to `registry.js`

## Planned Files

```
config/
├── constants.js    → PORT, MCP_VERSION, environment flags
├── paths.js        → Resolved absolute paths for rules/, templates/, prompts/, project-types/
├── registry.js     → Maps projectType enum to adapter folder paths
└── mcpPrinciples.js → Structured MCP design principles (authority levels, conflict mode enum)
```

## Week

This folder skeleton is created in **Week 1, Day 2**. Config files are populated starting in **Week 1, Day 4** and completed in **Week 4**.
