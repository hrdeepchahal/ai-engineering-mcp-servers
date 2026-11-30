# vite/

## Purpose

The `vite/` folder is the **Vite framework adapter** for the MCP platform.

It contains all Vite-specific overrides and extensions to the global rules, templates, and prompts. The MCP core loads this adapter when it detects that the target workspace is a Vite project (i.e. `vite` present in `devDependencies`).

## What Lives Here

```
vite/
├── README.md
├── context.example.json
├── rules/
│   ├── architecture.json     → Vite-specific folder structure overrides (root config files, entry point)
│   └── package-policies.json → Vite-specific package overrides (vitest over jest)
├── templates/
│   ├── components/           → Vite+React component templates
│   ├── forms/                → Form templates (Formik + Zod)
│   └── hooks/                → Custom hook templates
└── prompts/
    └── extensions.md         → Vite-specific additions to the agent system prompt
```

## Detection

The MCP detects a Vite project by checking for `vite` in `devDependencies` or `dependencies`.
Detection weight: **75** — higher than React (50) so Vite+React projects classify as `vite`, not `react`.

Implemented in `services/detectors/viteDetector.js`.

## Key Differences from Plain React

| Concern            | Plain React (CRA)          | Vite                                |
| ------------------ | -------------------------- | ----------------------------------- |
| Entry HTML         | `public/index.html`        | `index.html` at project root        |
| Entry script       | `src/index.tsx`            | `src/main.tsx`                      |
| Config file        | N/A                        | `vite.config.ts` at project root    |
| Env vars           | `process.env.REACT_APP_*`  | `import.meta.env.VITE_*`            |
| Testing            | Jest (CRA default)         | Vitest (native Vite test runner)    |
| Build output       | `build/`                   | `dist/`                             |
| Path aliases       | N/A                        | Defined in `vite.config.ts`         |

## Override Priority

This adapter's rules extend (not replace) the global rules in `rules/`.
Architecture rules (Level 1) from this adapter are authoritative for Vite projects.

## Week

Skeleton created in **Week 1** planning. Content populated in **Week 3** (templates) and **Week 5** (rules).
