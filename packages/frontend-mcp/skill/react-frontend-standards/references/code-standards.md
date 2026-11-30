# Code Standards

## Contents
1. TypeScript
2. Zod validation
3. Components
4. Production-ready UI (loading, empty, error)
5. Error handling
6. Data fetching
7. Naming conventions
8. Tailwind
9. Misc (comments, logging, constants)

---

## 1. TypeScript

- `tsconfig.json` has `strict: true` plus `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns` and `noFallthroughCasesInSwitch`. Never weaken these.
- No `any`. Use `unknown` and narrow it (`instanceof`, a type guard, or `Schema.safeParse`).
- No `// @ts-ignore`. `// @ts-expect-error` is allowed only in test files, with a comment.
- No `as unknown as X` double casts. They point to a design flaw in the types.
- Every function argument and every component's props are explicitly typed.
- Every API response has a type, normally `z.infer<typeof XResponseSchema>`.
- With the React 17+ JSX transform, don't `import React from 'react'` just for JSX, because `noUnusedLocals` flags it. Import only the hooks and types you use.

## 2. Zod validation

**One schema, two consumers:**
```
src/types/user.schema.ts   (or shared/generated/zod-schemas.ts if it exists)
      ↓                         ↓
form component             RTK API slice
(toFormikValidationSchema)  (Schema.parse on request + transformResponse)
```

- Every form uses a Zod schema. No `validate:` functions, regex checks or if/else validation in components.
- Every mutation runs `CreateXSchema.parse(data)` (or `UpdateXSchema` for PATCH) before sending.
- Queries run `XResponseSchema.parse(response)` in `transformResponse`.
- Types come only from `z.infer`. Never hand-write an interface that duplicates a schema.
- Every rule has a human-readable message:
  ```ts
  // ❌ z.string().min(1)            z.string().email()
  // ✅ z.string().min(1, 'Email is required')
  //    z.string().email('Please enter a valid email address')
  //    z.string().min(8, 'Password must be at least 8 characters')
  //    z.number().positive('Price must be greater than 0')
  ```
- **Check the installed Zod major version** in `package.json` before using type-error params. The string-message form above works in both versions; the params object does not:
  - v3: `z.number({ invalid_type_error: 'Price must be a number', required_error: 'Price is required' })`
  - v4: `z.number({ error: 'Price must be a number' })`. `required_error` and `invalid_type_error` were removed in v4 and won't compile.
  - Numeric form inputs arrive as strings, so use `z.coerce.number()` (with messages) for them.
- **Zod-Sync Bridge:** if `shared/generated/zod-schemas.ts` exists, it is generated from the NestJS backend Swagger. Import from it, never edit it, and never write a parallel local schema. Remind the user to run `npm run sync-schemas` after backend DTO changes.
- **Contract first:** if the user provides (or the repo contains) a Swagger/OpenAPI spec or backend DTO, the schema must mirror it exactly, including field names, nesting and messages. If there's no contract, infer sensible fields, and say in your report which fields you assumed.

## 3. Components

- Function components only. No classes.
- Props are an interface with an `I` prefix: `interface IUserCardProps { … }`.
- Extract logic over about 10 lines (and any data transformation) into a custom hook in `src/hooks/` or a util.
- Use early returns for loading, error and empty states instead of nested ternaries.
- Use `React.lazy` + `<Suspense>` for heavy, route-level pages.

## 4. Production-ready UI checklist

Every API-connected or interactive component needs all of these:

| State | Requirement |
|---|---|
| Initial load | Skeleton (`animate-pulse`, optionally staggered) shown until data is fully ready. No spinner-only page loads. |
| Action pending | The button shows a spinner (`animate-spin`) or text change ("Saving…") and is `disabled`. |
| Success / failure feedback | A toast via sonner. Failure uses `error.userMessage`. |
| Empty | Friendly empty-state UI ("No users yet"), never a blank area. |
| Error | Friendly message plus a **Retry** button wired to `refetch()`. |

## 5. Error handling

- All async code has try/catch or `.catch()`. **Never leave a catch block empty.** If an error is truly benign, add a comment explaining why and log it through the project logger.
- Form `onSubmit` catches errors and shows friendly text. Never show raw "Internal Server Error".
- Status mapping happens in `axiosBaseQuery`: 401 → session expired / redirect to login; 403 → no permission; 400 → show validation details; 404 → not found; 5xx → "temporarily unavailable, try again".
- Cross-cutting errors (401, network failure) are shown through the toast service.
- **Login and other credential endpoints are the exception to the global 401 redirect.** A 401 from `/auth/login` means "wrong credentials", not "session expired". If the interceptor redirects on it, the page reloads and the form never shows its error. The template's `CREDENTIAL_ENDPOINTS` list handles this. When you add a login or credential form to a project whose `axiosBaseQuery` lacks that guard, add it, and map the 401 to "Invalid email or password."
- Read RTK errors safely:
  ```ts
  import type { IApiError } from '@/services/axiosBaseQuery';
  const getErrorMessage = (err: unknown, fallback: string): string =>
    typeof err === 'object' && err !== null && 'userMessage' in err && typeof (err as IApiError).userMessage === 'string'
      ? (err as IApiError).userMessage
      : fallback;
  ```
  (`assets/templates/utils/getErrorMessage.ts` provides this.)

## 6. Data fetching

- Never call `fetch()` or `axios` directly in a component, page or UI hook.
- All REST calls go through RTK Query slices in `src/services/`, using `axiosBaseQuery`.
- All URLs are relative paths in `src/services/apiUrls.ts`, with feature keys in UPPER_SNAKE_CASE:
  ```ts
  USER: { GET_ALL: '/users', CREATE: '/users', UPDATE: '/users', DELETE: '/users' },
  ```
- Each new API slice must be registered in `src/store/index.ts` (both reducer and middleware).

## 7. Naming conventions

| What | Convention | Example |
|---|---|---|
| Component file / name | PascalCase | `UserCard.tsx`, `function UserCard()` |
| Page file | PascalCase + `.page` | `Dashboard.page.tsx` |
| Hook file / fn | `use` + PascalCase | `useAuth.ts`, `useAuth()` |
| API slice file | camelCase + `Api` | `userApi.ts` → `export const userApi` |
| Types file | camelCase + `.types` | `user.types.ts` |
| Schema file | camelCase + `.schema` | `user.schema.ts` |
| Constants file | camelCase + `.constants` | `routes.constants.ts` |
| Interface | `I` + PascalCase | `IUserCardProps` |
| Type alias | `T` + PascalCase | `TUserRole` |
| Zod schemas | `Create<F>Schema`, `Update<F>Schema`, `<F>ResponseSchema`, `<F>ListResponseSchema`, `<FormName>Schema` | `CreateUserSchema` |
| Zod-inferred types | `TCreate<F>Values`, `TUpdate<F>Values`, `T<F>Response`, `T<F>ListResponse` | `TCreateUserValues` |
| Variables / fns | camelCase | `userName`, `formatDate()` |
| Booleans | `is/has/should/can` prefix | `isLoading`, `hasAccess` |
| Constants / enum values | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT` |
| Enum | PascalCase | `enum UserRole` |
| SCSS module class | camelCase | `.cardWrapper` |

## 8. Tailwind

- Use semantic color tokens defined in `tailwind.config` (`primary`, `secondary`, `accent`, `background`, `surface`, `error`, `success`, `warning`, `info`) instead of raw palette colors like `text-blue-500` for core UI. If the tokens don't exist yet, add them to the config and tell the user.
- Every interactive element has hover, focus and active states plus a transition: `transition-colors duration-200 ease-in-out`.
- Use `animate-pulse` for skeletons and `animate-spin` for spinners. No custom keyframes for these.
- Buttons use a variant system (`primary | outline | ghost | danger`, sizes `sm | md | lg`), not a wall of inline classes repeated everywhere. Reuse an existing `Button` component if the project has one; otherwise create `src/components/Button/` from the template.
- Never use `@apply` for component styles (it's allowed only for base resets in globals).
- Build conditional classes with `cn()` = `twMerge(clsx(...))` (`src/utils/cn.ts`).
- Design mobile-first: unprefixed classes are for mobile, then `sm: md: lg: xl:`.

## 9. Misc

- No `console.log` in app code. Use the project's logger or nothing.
- No commented-out code.
- Add JSDoc on exported functions, hooks and complex logic.
- No magic numbers or strings. Put them in `src/constants/*.constants.ts`.
- Avoid deep nesting; prefer early returns.
