## Implemented Services

### `rulesService.js` ✅ (Week 1, Day 3)

In-memory loader for both rules JSON files. Loaded **once at server startup** via Node's `require()` cache.

**Internal API:**

```js
const rulesService = require("./services/rulesService")

// Get everything
rulesService.getRules()
// → { architecture: {...}, packagePolicies: {...} }

// Get only architecture rules (Level 1 — Absolute)
rulesService.getArchitectureRules()
// → full architecture.json contents

// Get only package policies (Level 2 — Policy-based)
rulesService.getPackagePolicies()
// → full package-policies.json contents

// Get conflict mode for a specific category
rulesService.getConflictModeForCategory("stateManagement")
// → { conflictMode: 'strict', preferred: '@reduxjs/toolkit', notes: '...' }

// Unknown category → unknown package rule (follow user freely)
rulesService.getConflictModeForCategory("someUnknownLib")
// → null

// Get version numbers (used in startup log + /auto-context)
rulesService.getRuleVersions()
// → { architectureVersion: '0.1.0', packagePoliciesVersion: '0.1.0' }
```

**Error behavior:** If a rules file is missing or contains invalid JSON, `rulesService` throws a clear error at startup. The server will not start — broken rules = broken MCP.

The `services/` directory contains all **business logic and data loaders**.

Services are the brain of the MCP. They load rules, templates, and prompts from the filesystem, process them, and return structured data to routes or the context pipeline.

## Responsibility

- Load and parse rules JSON files (`rulesService`)
- Load and list code templates (`templatesService`)
- Load agent system prompts (`promptsService`)
- Read workspace metadata (Week 4: `workspaceService`)
- Detect framework type (Week 4: `frameworkDetector`)
- Resolve package conflicts (Week 5: `conflictResolver`)
- Run validation rules on context (Week 5: `validationEngine`)

## validationEngine.js (Week 5, Day 1)

Pluggable validation runner with two scopes:

- **Architecture validation** (always runs): validators for `rules/architecture.json` (Level 1).
- **Package validation** (policy-based): validators for `rules/package-policies.json` vs project deps.

**Interface:** Register validator functions `(workspacePath, context) => { errors, warnings }`; then call `run(workspacePath, context)` to get `{ architecture: { errors, warnings }, package: { errors, warnings } }`. Built-in validators ensure context has loaded rules and `_meta.version`; more validators (e.g. folder structure checks, package conflict detection) can be added in later days.

## conflictResolver.js (Week 5, Day 3)

Applies package-policies conflict modes. **resolve(category, detectedPackage, projectType, workspacePath)** returns `{ action: 'block'|'warn'|'adaptive'|'ask'|'followUserFreely'|'ok', ... }`. Implements all 4 modes (strict → block, warn → warn, adaptive → follow project, ask → askMessage). Unknown category → `followUserFreely` (silent pass-through). Forbidden packages (e.g. moment, tslint) → block with blockMessage.

## Rules

- ❌ No HTTP awareness — services don't know about req/res
- ❌ No hardcoded paths — always resolve paths via `config/`
- ✅ Services are pure functions or stateless modules
- ✅ All file reading is done here, never in routes

## Planned Files

```
services/
├── rulesService.js       → Loads rules/*.json files, merges them in priority order
├── templatesService.js   → Lists and fetches templates by type/id
├── promptsService.js     → Loads prompts/*.md files
├── workspaceService.js   → Reads package.json from workspace path (Week 4)
├── frameworkDetector.js  → Detects React / Next / Vite from workspace (Week 4)
├── conflictResolver.js   → Applies conflict modes from package-policies.json (Week 5)
└── validationEngine.js  → Pluggable runner: architecture + package validation scopes (Week 5 Day 1)
```

## Week

This folder skeleton is created in **Week 1, Day 2**. Services are implemented across **Week 1 Day 3** through **Week 5**.
