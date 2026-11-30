# components/

Next.js component templates live here.

Two template types exist because Next.js has two component models:

1. **Server Components** (default) — async, no hooks, no browser APIs, rendered on server
2. **Client Components** — marked with `'use client'`, can use hooks and browser APIs

Rules:
- Server Components go in `components/<Name>/<Name>.tsx` (no directive)
- Client Components go in `components/<Name>/<Name>.tsx` (first line: `'use client'`)
- Both follow the MCP component folder structure: one component per folder, co-located styles
- Default to Server Component — only use Client Component when interactivity is needed

Populated in **Week 3**.
