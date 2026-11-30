# project-types/

## Purpose

The `project-types/` directory contains **framework-specific adapter folders**.

Each sub-folder is an adapter for one frontend technology (React, Next.js, Vite, etc.). Adapters contain framework-specific rules, templates, and prompt extensions that override or extend the global defaults defined in `rules/`, `templates/`, and `prompts/`.

## Design Philosophy

The core MCP platform is **framework-agnostic**. All framework-specific behavior lives here — the core never hardcodes React or any other framework. This makes adding a new framework as simple as:

1. Creating a new folder: `project-types/<type>/`
2. Registering it in `config/registry.js`
3. Adding detection logic in `services/frameworkDetector.js`

## Folder Structure

```
project-types/
├── README.md            → This file
├── react/               → React adapter
│   ├── README.md
│   ├── context.example.json
│   ├── templates/
│   │   ├── components/         → React component templates
│   │   ├── forms/              → Formik + Zod form templates
│   │   └── hooks/              → React custom hook templates
│   └── prompts/
│       └── extensions.md
├── vite/                → Vite adapter
│   ├── README.md
│   ├── context.example.json
│   ├── rules/
│   │   ├── architecture.json   → Vite-specific overrides (index.html at root, src/main.tsx, import.meta.env)
│   │   └── package-policies.json → vitest preferred, no jest/webpack
│   ├── templates/
│   │   ├── components/         → Vite+React component templates
│   │   ├── forms/              → Form templates
│   │   └── hooks/              → Custom hook templates
│   └── prompts/
│       └── extensions.md
└── next/                → Next.js adapter
    ├── README.md
    ├── context.example.json
    ├── rules/
    │   ├── architecture.json   → App Router rules (app/ directory, server/client components)
    │   └── package-policies.json → next-auth, next-intl, next/image, no react-router-dom
    ├── templates/
    │   ├── components/         → Server and Client component templates
    │   ├── pages/              → App Router page templates
    │   ├── api-routes/         → Route Handler templates
    │   ├── forms/              → Form templates
    │   └── hooks/              → Client-only hook templates
    └── prompts/
        └── extensions.md
```

## Adapter Lookup Order (Priority)

```
1. Global defaults     → rules/*.json, templates/, prompts/
2. Framework adapter   → project-types/<type>/rules/, templates/, prompts/
3. Project overrides   → .mcp/overrides.json (Week 6)

Higher number = higher priority (wins on conflict).
Exception: architecture.json (Level 1) cannot be overridden at any level.
```

## Currently Supported Frameworks

| Folder   | Framework | Detection Weight | Status  |
| -------- | --------- | ---------------- | ------- |
| `next/`  | Next.js   | 100 (highest)    | Active  |
| `vite/`  | Vite      | 75               | Active  |
| `react/` | React     | 50               | Active  |

## Week

This folder is created in **Week 1, Day 2**. The React adapter is populated in **Week 3–5**.
