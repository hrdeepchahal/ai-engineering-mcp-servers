# next/

## Purpose

The `next/` folder is the **Next.js framework adapter** for the MCP platform.

It contains all Next.js-specific rules, templates, and prompt extensions. The MCP core loads this adapter when it detects a Next.js project (`next` in dependencies).

## What Lives Here

```
next/
├── README.md
├── context.example.json
├── rules/
│   ├── architecture.json     → Next.js App Router folder structure rules (overrides global)
│   └── package-policies.json → Next.js-specific package overrides
├── templates/
│   ├── components/           → Server and Client component templates
│   ├── pages/                → App Router page templates
│   ├── api-routes/           → Route Handler templates (app/api/)
│   ├── forms/                → Form templates
│   └── hooks/                → Client-only custom hook templates
└── prompts/
    └── extensions.md         → Next.js-specific additions to the agent system prompt
```

## Detection

The MCP detects a Next.js project by checking for `next` in `dependencies` or `devDependencies`.
Detection weight: **100** — highest priority, runs before Vite (75) and React (50).

Implemented in `services/detectors/nextJsDetector.js`.

## Key Differences from React / Vite

| Concern            | React / Vite                  | Next.js (App Router)                         |
| ------------------ | ----------------------------- | -------------------------------------------- |
| Routing            | Client-side (React Router)    | File-based (`app/` directory)                |
| Default component  | Client component              | **Server component** (no hooks by default)   |
| Client components  | All components                | Opt-in with `'use client'` directive         |
| Pages              | `src/pages/<Name>.tsx`        | `app/<route>/page.tsx`                       |
| Layouts            | Manual wrapper components     | `app/<route>/layout.tsx` (nested)            |
| API routes         | Separate backend needed       | `app/api/<resource>/route.ts`                |
| Data fetching      | RTK Query / React Query       | `async/await` in Server Components + `fetch` |
| Images             | `<img>` tag                   | `<Image>` from `next/image`                  |
| Links              | `<a>` or React Router Link    | `<Link>` from `next/link`                    |
| Env vars (server)  | N/A                           | `process.env.*` (server-side only)           |
| Env vars (browser) | `REACT_APP_*` / `VITE_*`      | `NEXT_PUBLIC_*`                              |

## Override Priority

This adapter's rules **replace** the global architecture rules for Next.js projects.
The App Router structure is fundamentally different from the generic `src/` layout.

## Week

Skeleton created in **Week 1** planning. Content populated in **Week 3** (templates) and **Week 5** (rules).
