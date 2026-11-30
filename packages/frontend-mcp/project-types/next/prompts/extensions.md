# Next.js Agent Prompt Extensions

These rules extend the base `AGENT_SYSTEM_PROMPT.md` for Next.js projects. All base rules still apply. These rules add or override behavior specific to Next.js App Router.

---

## Server-First Default

**Always start with a Server Component.** Only add `'use client'` when the component needs:
- React hooks (`useState`, `useEffect`, `useRef`, etc.)
- Browser APIs (`window`, `document`, `localStorage`)
- Event handlers (`onClick`, `onChange`, `onSubmit`)
- Third-party libraries that depend on browser APIs

Push the `'use client'` boundary as deep into the component tree as possible.

## Component Creation Rules

When creating a component, ask: **does this component need interactivity?**
- **No** → Server Component (no directive, async/await allowed, no hooks)
- **Yes** → Client Component (add `'use client'` as the very first line, no async at component level)

**Server Component template pattern:**
```tsx
// No 'use client' → Server Component by default
import { getUserData } from '@/lib/data';

export default async function UserProfile({ userId }: { userId: string }) {
  const user = await getUserData(userId); // Direct async/await
  return <div>{user.name}</div>;
}
```

**Client Component template pattern:**
```tsx
'use client';

import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(c => c + 1)}>{count}</button>;
}
```

## Data Fetching

- **Server Components**: Use native `fetch()` with Next.js cache options:
  - `fetch(url, { cache: 'force-cache' })` — static data, cached forever
  - `fetch(url, { next: { revalidate: 60 } })` — ISR, revalidate every 60s
  - `fetch(url, { cache: 'no-store' })` — dynamic data, never cached
- **Client Components**: Use RTK Query or React Query — never raw `useEffect` + `fetch`
- Do NOT use axios in Server Components — Next.js only extends the native `fetch`

## Routing & Navigation

- Pages: `app/<route>/page.tsx` — export a default React component
- Layouts: `app/<route>/layout.tsx` — wrap children, preserve state between navigations
- Dynamic routes: `app/users/[id]/page.tsx` — access via `props.params.id`
- Route groups: `app/(auth)/login/page.tsx` — groups without URL effect
- Always use `<Link href="...">` from `next/link` — never plain `<a>` for internal links
- For programmatic navigation: use `useRouter()` from `next/navigation` (not `next/router`)

## Images

- Always use `<Image>` from `next/image` — never plain `<img>` for content images
- Always provide `width`, `height`, and `alt` props
- For images with unknown dimensions use `fill` prop with a positioned parent container

## Environment Variables

- **Server-only**: `process.env.MY_SECRET` — never exposed to the browser
- **Browser-safe**: `process.env.NEXT_PUBLIC_API_URL` — inlined at build time, publicly visible
- Never put sensitive values (API keys, DB URLs) in `NEXT_PUBLIC_*` variables

## Server Actions

- Mark files with `'use server'` at the top for action files
- Or mark individual async functions with `'use server'` inline
- Call from Client Components or `<form action={serverAction}>`
- Always validate input with Zod before processing

## API Route Handlers

- File: `app/api/<resource>/route.ts`
- Export named HTTP method functions: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`
- Return `NextResponse.json()` or `Response`
- Validate request bodies with Zod

## What NOT to Do

- Do NOT add `react-router-dom` — Next.js has built-in routing
- Do NOT use `pages/` directory — use `app/` (App Router only)
- Do NOT put `'use client'` on every component by default
- Do NOT use `useEffect` + `fetch` for data — use Server Components or RTK Query
- Do NOT use plain `<img>` or `<a>` for internal/optimized content
- Do NOT use `process.env.NEXT_PUBLIC_*` for secrets — they are public
- Do NOT use `next/router` — use `next/navigation` in App Router
