# api-routes/

Next.js App Router Route Handler templates live here.

Route Handlers replace the old `pages/api/` files. They live at `app/api/<resource>/route.ts`.

Rules:
- File name is always `route.ts` — the folder name defines the URL segment
- Export named HTTP method functions: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`
- Return `NextResponse.json()` for JSON responses or a plain `Response`
- Always validate request body with Zod before processing
- Access dynamic params via `context.params.<param>`

Populated in **Week 3**.
