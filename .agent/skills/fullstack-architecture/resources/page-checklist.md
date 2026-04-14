# New Page Checklist

Use this checklist every time you add a new page to the application.

---

## 1. Determine the Route Group

| Page Type | Route Group | Example Path |
|---|---|---|
| Public / unauthenticated | `(auth)` | `app/(auth)/login/page.js` |
| Authenticated user | `(app)` | `app/(app)/dashboard/page.js` |
| Admin only | `(admin)` | `app/(admin)/admin/page.js` |
| Superadmin only | `(admin)` | `app/(admin)/admin/management/page.js` |

Each route group has its own `layout.js` that handles the appropriate shell
and auth guard. **Never duplicate auth logic inside individual pages.**

---

## 2. File Structure for a New Page

```
app/(app)/my-feature/
├── page.js              ← Server Component (data fetching, auth guard)
├── MyFeatureClient.js   ← Client Component (interactivity, event handlers)
└── my-feature.module.css
```

If the page is read-only and has no interactivity, you don't need a
Client Component — use the Server Component directly.

---

## 3. Server Component (page.js) Checklist

- [ ] No `'use client'` directive
- [ ] First lines: create server client + `getUser()` → redirect if not authed
- [ ] Export `metadata` object (`title`, `description`)
- [ ] Fetch all data needed for first render using `Promise.allSettled()`
- [ ] Pass only **serializable** data to Client Components as props
- [ ] Use `<Suspense>` for any async sub-components
- [ ] Use semantic HTML: single `<h1>`, proper hierarchy

---

## 4. Client Component Checklist

- [ ] `'use client'` at the very top (line 1)
- [ ] Never imports from `@/lib/supabase/server`
- [ ] All data mutations go through API route handlers (`fetch('/api/...')`)
- [ ] Has explicit `loading`, `error`, and `empty` states
- [ ] Loading state: spinner or skeleton, not just blank
- [ ] Error state: shows message + dismiss/retry option
- [ ] All interactive elements have unique, descriptive `id` attributes
- [ ] No `console.log` left in

---

## 5. CSS Module Checklist

- [ ] File named `<feature>.module.css`
- [ ] Uses design tokens from `globals.css` (e.g., `var(--color-primary)`)
- [ ] Mobile-first responsive layout (`min-width` media queries)
- [ ] Hover/focus states defined for all interactive elements
- [ ] Transitions added for state changes (`transition: opacity 0.2s ease`)
- [ ] No magic numbers — use design token variables

---

## 6. API Route Handler (if needed)

- [ ] Created at `app/api/<feature>/route.js`
- [ ] Auth check at the top of every handler function
- [ ] Input validation before calling any service
- [ ] Calls a service function (not a repository directly)
- [ ] Returns proper HTTP status codes
- [ ] Has error logging with `[METHOD /path]` prefix

---

## 7. Pre-Launch Verification

- [ ] Page loads without errors in the browser
- [ ] Unauthenticated users are redirected to `/login`
- [ ] Page title and meta description appear correctly in browser tab
- [ ] Mobile viewport looks correct (test at 375px width)
- [ ] All buttons and interactive elements are keyboard-accessible
- [ ] No broken image links or missing assets
- [ ] `get_advisors` run and no new security issues introduced

---

## Quick Template: Minimal Protected Page

```js
// app/(app)/my-feature/page.js
import { redirect } from 'next/navigation';
import { createServerClient } from '@/lib/supabase/server';
import styles from './my-feature.module.css';

export const metadata = {
  title: 'My Feature | FitQuest',
  description: 'Description of this feature.',
};

export default async function MyFeaturePage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Fetch data...

  return (
    <main className={styles.container}>
      <h1>My Feature</h1>
      {/* content */}
    </main>
  );
}
```
