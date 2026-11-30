# Vite Agent Prompt Extensions

These rules extend the base `AGENT_SYSTEM_PROMPT.md` for Vite projects. All base rules still apply. These rules add or override behavior specific to Vite.

---

## Environment Variables

- **Always** use `import.meta.env.VITE_*` — never `process.env.*`
- Custom env vars **must** be prefixed with `VITE_` to be exposed to the browser
- `import.meta.env.MODE` → `"development"` | `"production"` | `"test"`
- `import.meta.env.DEV` → `true` in development
- `import.meta.env.PROD` → `true` in production
- Validate all env vars with Zod at app startup in `src/main.tsx`

## Project Entry & Config

- Entry point: `src/main.tsx` (not `src/index.tsx`)
- HTML entry: `index.html` at project root (not `public/index.html`)
- All build configuration goes in `vite.config.ts` — never add webpack or CRA tooling
- Path aliases (e.g. `@/`) must be defined in `vite.config.ts` under `resolve.alias`

## Testing

- Use **Vitest** for all unit and integration tests — not Jest
- Vitest reuses `vite.config.ts` automatically — no separate babel config needed
- Test files: `*.test.ts`, `*.test.tsx`, `*.spec.ts`, `*.spec.tsx`
- Use `vi.fn()`, `vi.mock()`, `vi.spyOn()` — not `jest.fn()`, `jest.mock()`

## Build Output

- Build output directory is `dist/` — not `build/`
- Never hardcode `build/` in CI scripts, Dockerfiles, or deploy configs

## Component Rules (same as React base + Vite specifics)

- Components go in `src/components/<Name>/<Name>.tsx` (Level 1 — absolute)
- No inline API calls in components
- No `process.env` anywhere in src/
- Lazy-load heavy components with `React.lazy()` + `<Suspense>` to keep the initial bundle small
- Use Vite's `import.meta.glob` for dynamic imports of multiple modules (e.g. icons, locales)

## What NOT to Do

- Do NOT add `react-scripts`, `craco`, `react-app-rewired`, or any CRA tooling
- Do NOT place `index.html` inside `public/`
- Do NOT use `process.env` — it does not work in Vite browser builds
- Do NOT configure Jest alongside Vitest
