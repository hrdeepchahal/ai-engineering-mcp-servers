# Package Policies (Level 2)

Level 2 rules only apply to packages listed here. **If a package isn't listed, follow the user's choice with no warning or question.**

## Conflict modes

| Mode | What to do |
|---|---|
| `strict` | Don't use the non-standard package. Explain the reason (use the block message) and propose the standard instead. |
| `warn` | Use the standard package for new code. Mention the conflict once, in one line, and continue. |
| `adaptive` | Use whatever the project already has, without comment. |
| `ask` | **Stop before writing code.** Ask the ask-message and wait. Yes means use the standard; no means keep the project's package. |

If you're running non-interactively and can't wait for an answer to an `ask`, pick the project's existing package (the safe, non-disruptive choice) and state the question in your final report so the user can switch.

## Categories

| Category | Standard | Mode | Alternatives | Forbidden |
|---|---|---|---|---|
| State management | `@reduxjs/toolkit` | warn | zustand (simple apps) | mixing Zustand + Redux in one app |
| Data fetching | RTK Query | strict | n/a | mixing RTK Query + `@tanstack/react-query` |
| HTTP (REST) | `axios` (via `axiosBaseQuery`) | strict | n/a | n/a |
| HTTP (SSE) | native `fetch` stream / `EventSource` | strict | n/a | axios for SSE |
| HTTP (WebSocket) | native `WebSocket` | strict | n/a | n/a |
| CSS | `tailwindcss` | ask | sass/scss | `.module.css` |
| Forms | `formik` (`useFormik` hook, not `<Formik>`) | warn | `react-hook-form` (follow it if already installed) | n/a |
| Validation | `zod` (+ `zod-formik-adapter` or `@hookform/resolvers/zod`) | strict | n/a | `yup`, `joi` |
| Dates | `date-fns` | warn | `dayjs` | `moment` |
| Notifications | `sonner` | ask | `react-hot-toast` | n/a |
| Icons | `lucide-react` | warn | `react-icons` | n/a |
| Linting | eslint + prettier | warn | n/a | `tslint` |
| Routing | `react-router-dom` | adaptive | `@tanstack/react-router` | n/a |
| UI kit | custom | adaptive | MUI, antd, chakra, radix | n/a |
| Animation | `framer-motion` | adaptive | react-spring | n/a |
| Charts | `recharts` | adaptive | victory, chart.js, visx | n/a |
| Testing (Vite) | `vitest` + `@testing-library/react` | warn | n/a | `jest` in Vite projects |
| Build tool | `vite` | strict | n/a | `react-scripts`, `webpack`, CRA tooling |
| Env validation | zod (manual) | adaptive | `@t3-oss/env-core` | n/a |
| Package manager | npm | adaptive | pnpm, yarn | mixing managers (follow the lockfile) |

## Messages to use

- **moment:** "moment.js is deprecated (2020), ~300KB, not tree-shakeable and mutable, which causes subtle React state bugs. Using date-fns instead."
- **yup:** "Yup isn't allowed in new code. Zod is mandatory because `z.infer` keeps form and API types in sync. Existing Yup schemas should be migrated."
- **joi:** "Joi is a server-side library. Use Zod on the frontend."
- **axios for SSE:** "Axios buffers the whole response, so it can't stream. Using native fetch/EventSource."
- **Zustand + Redux:** "Mixing Zustand and Redux creates two state systems. Pick one: RTK (+ RTK Query) or Zustand (+ React Query)."
- **RTK Query + React Query:** "Don't mix the two. If the project uses RTK Query, every API call goes through RTK slices."
- **tslint:** "tslint is deprecated. Use eslint with @typescript-eslint."
- **jest in Vite:** "Jest needs extra Babel/transform setup with Vite. Vitest reuses vite.config.ts and supports ESM natively."
- **CSS ask:** "Your project uses a different CSS approach. The team standard is Tailwind CSS. Should I use Tailwind for this component? (yes/no)"
- **Toast ask:** "Your project uses a different toast library. The team standard is Sonner. Should I use Sonner instead? (yes/no)"

## State-management paths

```
Path A (preferred): Redux Toolkit → RTK Query (server state) + RTK slices (client state)
Path B (acceptable): Zustand (client state) → @tanstack/react-query (server state)
Mixing A and B = anti-pattern → block + explain
```

If the project is on Path B, generate React Query hooks in `src/services/` (still with axios, `apiUrls.ts` and Zod parsing) instead of RTK slices. The other rules still apply.

## Required packages by feature

- Any API work: `@reduxjs/toolkit react-redux axios zod`
- Forms: `zod` plus either `formik zod-formik-adapter` or `react-hook-form @hookform/resolvers`
- Toasts: `sonner` (render `<Toaster />` once at the root)
- Tailwind helpers: `clsx tailwind-merge`

Tell the user which of these are missing from `package.json`, with the exact install command for their package manager.
