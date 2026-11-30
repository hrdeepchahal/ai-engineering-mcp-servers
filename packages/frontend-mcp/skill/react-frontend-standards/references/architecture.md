# Architecture & File Placement (Level 1, always enforced)

These rules cannot be overridden by the user or by project config. If the user asks for a different location, use the correct one anyway and explain in one sentence. A consistent layout means anyone on the team can open any project and find things.

## Project root (Vite)

```
index.html            ← at root, never in public/
vite.config.ts        ← build config + resolve.alias ('@' → ./src)
.env / .env.example   ← VITE_* variables only
public/               ← static assets that bypass the bundler
src/
  main.tsx            ← entry point (never src/index.tsx)
  vite-env.d.ts
  components/  pages/  services/  store/  hooks/
  utils/  types/  constants/  styles/  assets/  config/
  (optional) contexts/  layouts/  guards/  lib/
```

Never place files directly in `src/` other than `main.tsx`, `App.tsx` and `vite-env.d.ts`. Build output is `dist/`, not `build/`.

## Where each file goes

| File type | Location | Example |
|---|---|---|
| Component | `src/components/<Name>/<Name>.tsx` | `src/components/UserCard/UserCard.tsx` |
| Page | `src/pages/<Name>/<Name>.page.tsx` | `src/pages/Dashboard/Dashboard.page.tsx` |
| Custom hook | `src/hooks/use<Name>.ts` | `src/hooks/useAuth.ts` |
| RTK API slice | `src/services/<feature>Api.ts` | `src/services/userApi.ts` |
| API URL registry | `src/services/apiUrls.ts` (single file) | |
| Base query / SSE | `src/services/axiosBaseQuery.ts`, `src/services/sseHandler.ts` | |
| Redux slice / store | `src/store/<name>Slice.ts`, `src/store/index.ts` | `src/store/authSlice.ts` |
| Utility | `src/utils/<name>.ts` | `src/utils/formatDate.ts` |
| Types | `src/types/<feature>.types.ts` | `src/types/user.types.ts` |
| Zod schema (feature) | `src/types/<feature>.schema.ts` | `src/types/user.schema.ts` |
| Zod schema (form-only) | `src/components/<Form>/<Form>.schema.ts` | `LoginForm.schema.ts` |
| Constants | `src/constants/<name>.constants.ts` | `routes.constants.ts` |
| App config (env) | `src/config/appConfig.ts` | |
| Global styles | `src/styles/` | `src/styles/globals.scss` |
| Component styles | same folder as component, `.module.scss` | `UserCard.module.scss` |
| Assets | `src/assets/<type>/` | `src/assets/icons/logo.svg` |

### Component folder

`src/components/<Name>/` may contain only: `<Name>.tsx`, `<Name>.module.scss`, `<Name>.test.tsx`, `<Name>.schema.ts`, `index.ts`. The `index.ts` re-exports the component. Pages follow the same pattern (`<Name>.page.tsx` + `index.ts`). Sub-parts that are real components (for example, `UserListSkeleton`) get their own folder under `src/components/`.

## Absolutely forbidden patterns

| ❌ Forbidden | ✅ Instead | Why |
|---|---|---|
| Component file directly in `src/` | `src/components/<Name>/<Name>.tsx` | discoverability |
| `fetch`/`axios` inside a component/page/hook-that-renders | RTK Query slice in `src/services/` | caching, auth, error mapping in one place |
| Hardcoded URL (`'https://api…'`, `'/api/users'` in a component) | `API_URLS.USER.GET_ALL` from `apiUrls.ts` | one place to change endpoints |
| `.css` / `.module.css` in new code | `.module.scss` or Tailwind | team standard (framework globals like Tailwind's `index.css` excepted) |
| Business logic / data transforms in JSX | custom hook or util | JSX describes UI only |
| Several components exported from one file | one component per file/folder | focused, testable files |
| axios for SSE | native `fetch` stream / `EventSource` (`sseHandler.ts`) | axios buffers the full body |
| Inline form validation (`validate:` fn, regex, if-chains) | Zod schema + `toFormikValidationSchema` / `zodResolver` | one source of truth |
| `builder.mutation<unknown, unknown>` / `any` params | Zod-inferred types (`TCreateUserValues`) | type safety |
| Same validation in the form and the API | one schema in `src/types/<feature>.schema.ts`, imported by both | prevents drift |
| `process.env.*` | `import.meta.env.VITE_*` via `appConfig` | Vite doesn't inject process.env |
| `public/index.html`, `src/index.tsx` | root `index.html`, `src/main.tsx` | Vite conventions |
| CRA tooling (react-scripts, craco, react-app-rewired), webpack | `vite.config.ts` | conflicting build setups |

## Styling priority

1. Tailwind CSS (check the major version in `package.json`: v3 uses `content` in `tailwind.config.js`; v4 uses CSS-first `@import "tailwindcss"`). If it isn't installed, ask before adding it.
2. Sass `.module.scss` if the user declines Tailwind or the project is SCSS-based.
3. styled-components / emotion only if the project already uses them.
4. `.module.css` is forbidden.

## Imports

Order: external libraries, then internal modules (`@/…`), then relative imports. Use the `@/` alias rather than `../../..` deeper than two levels.
