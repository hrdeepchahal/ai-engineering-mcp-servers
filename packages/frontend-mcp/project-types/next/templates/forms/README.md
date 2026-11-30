# forms/

Next.js form templates live here.

Two approaches exist for forms in Next.js:

1. **Client Component forms** — use Formik (`useFormik` hook) + Zod, inside a `'use client'` component
2. **Server Action forms** — use `<form action={serverAction}>` with Zod validation on the server

Rules:
- Form components go in `components/<FormName>/<FormName>.tsx`
- Always validate with Zod regardless of approach
- For Server Actions: mark the action file with `'use server'`, validate with Zod before processing
- For Client forms: use `useFormik` hook pattern (not the `<Formik>` wrapper component)

Populated in **Week 3**.
