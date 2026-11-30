# prompts/

## Purpose

The `prompts/` directory stores **canonical agent system prompts** for the MCP platform.

These prompts are the source of truth for how AI agents should behave when working on projects governed by this MCP. They encode engineering standards, authority levels, decision trees, and behavioral rules in a format consumable by any IDE or AI tool.

## Files

```
prompts/
├── README.md                → This file
└── AGENT_SYSTEM_PROMPT.md   → Canonical system prompt (Week 1, Day 4)
```

## What AGENT_SYSTEM_PROMPT.md Contains

The system prompt encodes:

- MCP authority levels (Level 1 absolute, Level 2 policy-based)
- Conflict mode decision tree
- Folder placement rules (reference to `rules/architecture.json`)
- Package preference rules (reference to `rules/package-policies.json`)
- Naming convention summary
- Code standards summary
- How to consume context from `GET /auto-context`
- How to handle unknown packages (no interference)

## How AI Agents Consume Prompts

1. **Via IDE System Prompt config** — Cursor / Antigravity loads the prompt at startup
2. **Via `/auto-context`** — The context response includes a `promptRef` field pointing to this file
3. **Direct file read** — Agents can read this file directly via the MCP filesystem

## Rules

- ❌ Do not store project-specific prompts here — those live in `project-types/<type>/`
- ✅ This file is framework-agnostic — applies to all project types
- ✅ The system prompt references `rules/` files rather than duplicating them

## Week

This folder is created in **Week 1, Day 2**. The system prompt is authored in **Week 1, Day 4**.
