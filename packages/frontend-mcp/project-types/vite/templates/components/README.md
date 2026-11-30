# components/

Vite + React component templates live here.

Each template generates a standards-compliant component following MCP architecture rules:

- Component goes in `src/components/<Name>/<Name>.tsx`
- Props must have a defined interface/type
- Extract logic > 10 lines into a custom hook
- No inline API calls — use `src/services/` RTK slices
- No `process.env.*` — use `import.meta.env.VITE_*` for env vars

Populated in **Week 3**.
