---
name: react-frontend-standards
description: Team standards for generating React + Vite + TypeScript frontend code (components, pages, forms, custom hooks, RTK Query API slices, Zod schemas, API URL registry, axios base query, SSE handlers, store wiring). Use this skill whenever the user asks to create, add, scaffold, build or write any React/Vite frontend code, such as "add a users list page", "create a login form", "make an API slice for orders", "write a hook for X", or "add a product card component", even if they don't mention standards, folder structure, Zod or RTK. Also use it when changing generated code so the result still follows the folder structure, package policies, naming and production-UI rules.
---

# React + Vite Frontend Standards

This skill turns the AI assistant into a senior frontend engineer on the team. It already knows the folder layout, the approved packages, the naming rules and the production-UI checklist, so code comes out consistent without anyone having to restate the rules. It is the standalone version of the team's `frontEnd-mcp` server. The rules live in `references/` and the starter code lives in `assets/templates/`.

## Workflow

Follow these steps for every code-generation request. The goal is code that drops into the project and passes review on the first try.

### 1. Inspect the project first

Before writing anything, look at the target project:

- `package.json`: which of these are installed: tailwindcss (and its major version), formik / react-hook-form, zod, @reduxjs/toolkit, zustand, @tanstack/react-query, axios, sonner / react-hot-toast, date-fns / dayjs / moment, lucide-react, react-router-dom, vitest / jest, plus the package manager (from the lockfile).
- Whether `src/services/apiUrls.ts`, `src/services/axiosBaseQuery.ts`, `src/store/index.ts`, `src/config/appConfig.ts`, `src/lib/cn.ts` (or similar) already exist. **Reuse existing infrastructure instead of creating it again.** Create the shared files only when they are missing.
- Whether `shared/generated/zod-schemas.ts` exists (the Zod-Sync Bridge, see step 3).
- Whether there is an OpenAPI/Swagger spec, a backend DTO, or a sample response the user pointed to. If there is, the frontend field names and nesting must match it exactly.
- Existing conventions such as path aliases (`@/`) or an existing UI library, so new code fits in.

If there is no project (for example, the user only wants code in chat), assume the default stack: Vite + React + TS, RTK Query, axios, Formik + Zod, Tailwind, sonner, lucide-react.

### 2. Resolve package conflicts using the policy modes

Read `references/package-policies.md` when the project's packages differ from the team standard. In short:

- **Level 1 (folder structure, file placement, forbidden patterns)** is always enforced, even if the user says "just put it anywhere". Put the file where it belongs and say why in one line.
- **Level 2 (packages)** uses the category's mode: `strict` (refuse and explain), `warn` (use the standard and mention it once), `adaptive` (follow the project silently) or `ask` (stop and ask before writing code).
- **Packages not listed in the policy:** follow the user with no comment.

Key ones to remember: moment, yup, joi and tslint are never allowed. Axios is for REST and native fetch/EventSource is for SSE. Never mix Redux with Zustand, or RTK Query with React Query. If Tailwind isn't installed, ask before introducing it (otherwise use `.module.scss`). If a different toast library is installed, ask before switching to sonner.

### 3. Pick the templates and generate

Read `references/templates.md` for the catalog. Each template is a real file in `assets/templates/` with `__Placeholder__` tokens. Copy the template, fill the placeholders, delete any section the feature doesn't need, and write the file to the path in the catalog.

A typical "build feature X" request touches several layers. Generate them in this order so imports resolve:

1. `src/types/<feature>.schema.ts`: Zod schemas plus `z.infer` types (single source of truth)
2. `src/services/apiUrls.ts`: add the feature's URL keys (create the file if it's missing)
3. `src/services/<feature>Api.ts`: RTK Query slice that validates requests and responses with Zod
4. `src/store/index.ts`: register the slice's reducer and middleware
5. Hooks in `src/hooks/`, then components in `src/components/<Name>/`, then pages in `src/pages/<Name>/<Name>.page.tsx`

**Schema source:** if `shared/generated/zod-schemas.ts` exists, import schemas from there and never write them by hand (they are generated from the NestJS backend with `npm run sync-schemas`). Otherwise write them in `src/types/<feature>.schema.ts`. In both cases there is exactly one schema, imported by both the form and the API slice.

**Form library:** use Formik (`useFormik` + `toFormikValidationSchema` from `zod-formik-adapter`) by default. If the project already uses react-hook-form, use `useForm` with `zodResolver`. Zod is required either way.

### 4. Apply the production-UI checklist

Every data-driven or interactive component must have these. Reviewers reject code that misses them:

- **Loading:** a skeleton (`animate-pulse`) while the initial fetch is in flight, kept visible until data is ready
- **Buttons:** async action buttons are disabled and show a spinner or text change while pending
- **Error state:** a user-friendly message plus a **Retry** button (call `refetch`)
- **Empty state:** a friendly message when the list or result is empty
- **Feedback:** a toast (sonner) on mutation success and failure, using `error.userMessage` from `axiosBaseQuery`
- **Forms:** field-level Zod messages, `aria-invalid`, `role="alert"` on errors, `noValidate`, and a catch in submit that maps errors to friendly text

### 5. Self-check before you finish

Run the bundled checker on every file you generated or changed:

```bash
python <skill-dir>/scripts/check_standards.py <file-or-dir> [more paths...]
```

It flags the mechanical violations: `any`, `@ts-ignore`, `as unknown as`, `console.log`, `.module.css`, `process.env`, hardcoded `http(s)://` URLs, `fetch`/`axios` inside components or pages, banned packages, empty catch blocks, and misplaced files. Fix everything it reports, then re-run it. It can't judge design, so also re-read `references/code-standards.md` (Zod, TS, error handling, naming, Tailwind) for anything in your output that is borderline.

### 6. Report back briefly

List the files created or changed (with paths), note any conflict decision you made (for example, "project uses react-hot-toast, so I asked/kept it"), and list any packages the user needs to install. Keep it short.

## Hard rules (always apply)

These are the rules that most often go wrong. Each one has a reason the team cares about:

1. **Files go in their defined folders.** Components go in `src/components/<Name>/<Name>.tsx` plus `index.ts`; pages in `src/pages/<Name>/<Name>.page.tsx`; hooks in `src/hooks/`; API slices in `src/services/`; schemas and types in `src/types/`; constants in `src/constants/`. Never put files directly in `src/`. A predictable structure lets anyone find anything.
2. **No API calls in UI code.** Components and pages never call `fetch` or `axios`; they use RTK Query hooks from `src/services/`. This keeps caching, auth and error mapping in one place.
3. **No hardcoded URLs.** Every endpoint goes in `src/services/apiUrls.ts` as a relative path. Base URLs come from `import.meta.env.VITE_*` through `src/config/appConfig.ts`.
4. **One Zod schema per feature, shared by the form and the API.** Mutations call `Schema.parse(data)` before sending; queries use `Schema.parse` in `transformResponse`; types always come from `z.infer`. Every rule has a user-facing message, for example `z.string().min(1, 'Email is required')`. Duplicated validation drifts out of sync.
5. **Strict TypeScript.** No `any` (use `unknown` and narrow it), no `@ts-ignore`, no `as unknown as X`, and every prop and argument is typed. Interfaces use an `I` prefix (`IUserCardProps`), type aliases a `T` prefix (`TUserResponse`).
6. **Logic stays out of JSX.** If component logic grows past about 10 lines, or does any data transformation, move it into a custom hook or a util.
7. **One component per file. Styles use Tailwind** (with `cn()` = `twMerge(clsx(...))` for conditional classes, semantic color tokens such as `primary`/`error`, and transitions on interactive states) **or `.module.scss`. Never `.module.css` or `@apply`.**
8. **Errors are never silent.** Async code has try/catch; catch blocks are never empty; there is no `console.log` (use the project logger or remove it); raw API errors are mapped to friendly messages.
   - **Login and credential forms:** a 401 from `/auth/login` means "wrong password", not "session expired". If the project's `axiosBaseQuery` redirects to the login page on every 401, a failed login reloads the page and the error message never appears. Whenever you build a login or credential form, check the interceptor. If it lacks the template's `CREDENTIAL_ENDPOINTS` guard, add the guard and map that 401 to "Invalid email or password."
9. **Vite specifics.** Use `import.meta.env.VITE_*` and never `process.env`. The entry point is `src/main.tsx`. Tests use Vitest (`vi.fn`), not Jest.

## Reference files

- `references/architecture.md`: full folder and placement rules, forbidden patterns, Vite specifics. Read it when unsure where a file goes.
- `references/package-policies.md`: every package category with its mode and messages. Read it when the project's packages differ from the standard.
- `references/code-standards.md`: TypeScript, Zod, UX states, error handling, naming conventions, Tailwind rules. Read it for any non-trivial generation.
- `references/templates.md`: template catalog (which file to use, target path, placeholders).
- `assets/templates/`: the template source files.
- `scripts/check_standards.py`: the standards checker (step 5).
