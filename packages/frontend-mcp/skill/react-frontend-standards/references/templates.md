# Template Catalog

All templates are in `assets/templates/`. Each one is a real TypeScript file. Copy it, replace the placeholders, remove the example parts the feature doesn't need, and write it to the target path.

## Placeholders

| Token | Meaning | Example |
|---|---|---|
| `__Feature__` | PascalCase feature | `Product` |
| `__feature__` | camelCase feature | `product` |
| `__FEATURE__` | UPPER_SNAKE feature key in `API_URLS` | `PRODUCT` |
| `__Name__` | PascalCase component or hook name | `UserCard`, `Disclosure` |
| `__Form__` | PascalCase form component name | `CreateProductForm` |
| `__Page__` | PascalCase page name | `Products` |

Pluralize carefully. The templates append `s` (`getAll__Feature__s`), so fix irregular plurals by hand (for example, `getAllCategories`, not `getAllCategorys`).

## Shared infrastructure (create once per project, reuse after that)

| Template | Target | When |
|---|---|---|
| `services/apiUrls.ts` | `src/services/apiUrls.ts` | Missing. If it exists, **add** a feature key; don't overwrite it. |
| `services/axiosBaseQuery.ts` | `src/services/axiosBaseQuery.ts` | Missing. Gives typed `IApiError` with `userMessage` and status mapping. |
| `services/sseHandler.ts` | `src/services/sseHandler.ts` | Only for SSE endpoints. |
| `store/index.ts` | `src/store/index.ts` | Missing. If it exists, add the new slice's reducer and middleware lines only. Make sure `<Provider store={store}>` wraps the app in `src/main.tsx`. |
| `config/appConfig.ts` | `src/config/appConfig.ts` | Missing. Validates `VITE_*` env with Zod. Also add `VITE_API_URL=` to `.env.example`. |
| `constants/routes.constants.ts` | `src/constants/routes.constants.ts` | Missing (axiosBaseQuery imports `ROUTES.LOGIN`). |
| `utils/cn.ts` | `src/utils/cn.ts` | Tailwind projects, when missing. Needs `clsx tailwind-merge`. |
| `utils/getErrorMessage.ts` | `src/utils/getErrorMessage.ts` | Any component or slice that shows API errors. |
| `utils/logger.ts` | `src/utils/logger.ts` | Missing, and something needs to log. |
| `components/Button/` | `src/components/Button/` | Tailwind projects with no existing Button. Provides variants and sizes. |

## Feature layer

| Template | Target | Notes |
|---|---|---|
| `types/feature.schema.ts` | `src/types/<feature>.schema.ts` | Replace the example fields with the real contract. Skip it if `shared/generated/zod-schemas.ts` exists; import from there instead. |
| `services/featureApi.ts` | `src/services/<feature>Api.ts` | CRUD slice with Zod request and response parsing and toasts. Delete unused endpoints and their exported hooks. |
| `services/featureApi.sse-endpoint.ts` | snippet added inside the slice | Only when a stream endpoint exists. |

## UI layer

| Template | Target | Notes |
|---|---|---|
| `components/__Name__/__Name__.tsx` + `index.ts` | `src/components/<Name>/` | Tailwind presentational component. |
| `components/__Name__/__Name__.scss-variant.tsx` + `.module.scss` | `src/components/<Name>/<Name>.tsx` + `<Name>.module.scss` | Non-Tailwind projects. |
| `components/__Feature__List/` | `src/components/<Feature>List/` | Data list with skeleton, error and Retry, empty state, and data. Use this pattern for any component that fetches data. |
| `components/__Form__/__Form__.tsx` + `index.ts` | `src/components/<FormName>/` | Formik + Zod form with field errors, loading button and friendly submit error. Add one field block per schema field. |
| `components/__Form__/__Form__.rhf-variant.tsx` | `src/components/<FormName>/<FormName>.tsx` | When the project uses react-hook-form. |
| `pages/__Page__/__Page__.page.tsx` + `index.ts` | `src/pages/<Page>/` | Pages compose components. Register them lazily in the router. |
| `hooks/useCustomHook.ts` | `src/hooks/use<Name>.ts` | Typed reusable logic. |
| `hooks/useZodForm.ts` | `src/hooks/useZodForm.ts` | Optional Formik + Zod wrapper. |

## Tailwind semantic tokens

The templates use semantic classes (`bg-primary`, `text-error`, `bg-surface`, `text-foreground`, `text-muted`, `border-border`). If the project's Tailwind config doesn't define them, add them (v3 example below; for v4, use `@theme` CSS variables) and tell the user:

```js
// tailwind.config.js → theme.extend.colors
colors: {
  primary: { DEFAULT: '#2563eb', 700: '#1d4ed8', 800: '#1e40af' },
  secondary: '#64748b', accent: '#f59e0b',
  background: '#ffffff', surface: '#f8fafc', foreground: '#0f172a', muted: '#64748b', border: '#e2e8f0',
  error: '#dc2626', success: '#16a34a', warning: '#d97706', info: '#0284c7',
},
```

## Wiring checklist after generating a feature

1. The schema exists (or is imported from `shared/generated`).
2. The `API_URLS` key has been added.
3. The slice is created and registered in `src/store/index.ts`.
4. `<Provider store={store}>` and `<Toaster />` (sonner) are rendered once in `src/main.tsx` or `App.tsx`.
5. The page is added to the router (lazy).
6. Missing packages are listed for the user with the install command.
