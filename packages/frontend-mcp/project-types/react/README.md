# react/

## Purpose

The `react/` folder is the **React framework adapter** for the MCP platform.

It contains all React-specific overrides and extensions to the global rules, templates, and prompts. The MCP core loads this adapter when it detects that the target workspace is a React project.

## What Lives Here

```
react/
├── README.md
├── rules/
│   └── architecture.json     → React-specific folder structure rules (overrides global)
├── templates/
│   ├── components/           → React component templates
│   ├── forms/                → Formik + Zod form templates
│   └── hooks/                → Custom hook templates
└── prompts/
    └── extensions.md         → React-specific additions to the agent system prompt
```

## Detection

The MCP detects a React project by checking for any of:

- `react` in `package.json` dependencies
- `"jsx"` or `"tsx"` files in `src/`
- `vite.config.ts` with `@vitejs/plugin-react`

Detection is implemented in `services/frameworkDetector.js` (Week 4).

## Override Priority

This adapter's rules extend (not replace) the global rules in `rules/`.
Architecture rules (Level 1) from this adapter are authoritative for React projects.

## Week

Skeleton created in **Week 1, Day 2**. Content populated in **Week 3** (templates) and **Week 5** (rules).
