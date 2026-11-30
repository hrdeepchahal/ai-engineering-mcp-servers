# core/

## Purpose

The `core/` directory is the **framework-agnostic heart of the MCP server**.

It owns the foundational system logic that all framework adapters, routes, and services build upon. Core must never contain React-specific, Next.js-specific, or any other framework-specific code.

## Owns

- HTTP server bootstrap logic
- Application lifecycle (startup, shutdown)
- Central context schema definition
- Context loading pipeline (orchestrates rules + templates + prompts)
- Shared logging utilities
- Core validation framework interface

## Rules

- ❌ Never import from `project-types/` directly (use the adapter registry instead)
- ❌ Never hardcode React, Vite, or Next.js assumptions
- ✅ All framework-specific behavior is delegated to adapters via `config/registry`

## Planned Files (added in later weeks)

```
core/
├── app.js              → Express app setup, middleware registration
├── contextPipeline.js  → Orchestrates: workspace path → full context object
├── logger.js           → Structured logging utility
└── validator.js        → Core validation framework interface
```

## Week

This folder skeleton is created in **Week 1, Day 2**. Core logic is wired in **Week 2–4**.
