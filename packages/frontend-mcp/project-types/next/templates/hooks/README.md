# hooks/

Next.js custom hook templates live here.

Custom hooks in Next.js are **always client-side** — they use React's `useState`, `useEffect`, or other client hooks. They must only be called from Client Components.

Rules:
- Hook files go in `hooks/use<Name>.ts` at the project root
- File must NOT have `'use client'` (hooks themselves do not need it, their calling component does)
- Function name must start with `use` prefix (camelCase)
- Never import server-only modules (database clients, `fs`, etc.) in hooks
- If the hook calls an API, use RTK Query's `useQuery`/`useMutation` — not raw `fetch` in `useEffect`

Populated in **Week 3**.
