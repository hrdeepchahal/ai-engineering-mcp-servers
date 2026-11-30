# pages/

Next.js App Router page templates live here.

Pages in Next.js App Router are defined by the file `app/<route>/page.tsx`.

Rules:
- Default export is a React component (Server Component by default)
- May include `generateMetadata` for SEO
- May include `generateStaticParams` for static generation of dynamic routes
- The file name is always `page.tsx` — the folder name defines the URL segment
- Access dynamic params via `props.params.<param>`

Populated in **Week 3**.
