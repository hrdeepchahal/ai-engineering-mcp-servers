# hooks/

Vite + React custom hook templates live here.

Each template generates a hook following MCP standards:

- File goes in `src/hooks/use<Name>.ts`
- Function name must start with `use` prefix (camelCase)
- Hooks are extracted when component logic exceeds 10 lines
- No `process.env` — use `import.meta.env.VITE_*`
- Hooks must be pure client-side (no Node.js APIs)

Populated in **Week 3**.
