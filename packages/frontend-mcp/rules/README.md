# rules/

## Purpose

The `rules/` directory is the **AI enforcement layer** of the MCP platform.

It contains JSON configuration files that tell AI agents where to place files, which packages are preferred, how to name things, and what code patterns are required or forbidden.

## Authority Levels

### Level 1 — Absolute Authority (always enforced, no exceptions)

- **File:** `architecture.json`
- Governs: folder structure, file placement, forbidden patterns
- Even if the user explicitly asks to deviate, AI must follow these rules

### Level 2 — Policy-Based Authority (enforced only if defined here)

- **Files:** `package-policies.json`, `naming-conventions.json`, `code-standards.json`, `tailwind-standards.json`
- Governs: package choices, naming rules, code quality standards
- If a package/tool is NOT listed → AI follows user freely, no interference

## Conflict Modes (package-policies.json)

| Mode       | AI Behavior                                             |
| ---------- | ------------------------------------------------------- |
| `strict`   | Refuses the non-standard package, blocks and explains   |
| `warn`     | Uses MCP-preferred, notifies user of conflict           |
| `adaptive` | Detects existing project choice and silently follows it |
| `ask`      | Pauses and asks user before proceeding                  |

**Examples:**

<<<<<<< Current (Your changes)
- **strict:** Project uses Zustand but MCP prefers Redux Toolkit → AI blocks and explains that RTK Query requires Redux.
=======
- **strict:** Project uses fetch for REST API — MCP prefers axios → AI blocks and explains.
- **warn:** Project uses Zustand but MCP prefers Redux Toolkit → AI warns and recommends RTK for new code; continues with Zustand if project already uses it.
>>>>>>> Incoming (Background Agent changes)
- **warn:** Project uses moment.js → AI uses date-fns for new code and notifies user that moment is deprecated.
- **adaptive:** Project uses TanStack Router → AI follows it; no message.
- **ask:** Project uses Sass, MCP prefers Tailwind → AI asks: "Should I use Tailwind for this component? (yes/no)"

## Files in This Folder

```
rules/
├── README.md                  → This file (human-readable explanation)
├── architecture.json          → Level 1: Folder structure and file placement rules (Week 5)
├── package-policies.json      → Level 2: Package conflict modes and preferences (Week 5)
├── naming-conventions.json    → Level 2: File, component, function, variable naming (Week 5)
├── code-standards.json        → Level 2: Code patterns, anti-patterns, TS standards (Week 5)
└── tailwind-standards.json    → Level 2: Tailwind specific design system & utility rules
```

## How AI Agents Consume Rules

- `GET /auto-context` — includes active rules summary + detected conflicts array
- `GET /rules` — returns full rules payload for deep inspection

Agents read the `conflicts` array (when present) and act by `conflictMode`: block (strict), notify (warn), follow project (adaptive), or pause and ask (ask).

## Unknown Package Rule

If a package or tool is **not listed** in `package-policies.json`:

- AI must **not interfere**
- AI must **follow the user's choice freely**
- No warning, no question — just execute

## How to Add a New Rule

1. Choose the right file: architecture (Level 1), package-policies / naming-conventions / code-standards (Level 2).
2. Add an entry with a `notes` or `reason` field explaining why the rule exists.
3. Use severity where applicable: `error` (block), `warning` (notify), `info` (context only).
4. Bump `_meta.version` in that JSON file after editing.
5. Ensure the new rule does not conflict with other rule files (e.g. architecture vs package-policies).

## How to Add a New Package Category

1. Open `package-policies.json`.
2. Add a new key under `categories`, e.g. `"myCategory": { "preferred": "...", "conflictMode": "strict"|"warn"|"adaptive"|"ask", "alternatives": [], "forbidden": [], "notes": "..." }`.
3. If `conflictMode` is `ask`, add `askMessage` in plain language for the user.
4. Bump `_meta.version` in `package-policies.json`.

## Week

This folder is created in **Week 1, Day 2**. Rules files are authored in **Week 5**. The validation engine (architecture + package scopes) is implemented in **Week 5, Day 1**.
