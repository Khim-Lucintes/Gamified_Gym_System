---
name: fullstack-architecture
description: >
  Enforces a clean, modular full-stack architecture for the Gamified Gym Workout
  System (Next.js 14 App Router + Supabase). Provides the canonical
  Repository → Service → Controller/Route-Handler layering, naming conventions,
  file placement rules, RLS policy checklist, and code templates so every new
  feature is built consistently, safely, and iteratively.
---

# Full-Stack Architecture Skill

## 0. Read This First

This skill is the **single source of truth** for how every feature is structured
in this repository. Before writing a single line of code you MUST:

1. Re-read this file in full.
2. Check `examples/` for a reference implementation of the pattern.
3. Check `resources/` for copy-paste templates.
4. If touching the database, read `resources/rls-checklist.md`.
5. If building a page, read `resources/page-checklist.md`.

---

## 1. Project Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, JS not TS) |
| Database / Auth | Supabase (Postgres + GoTrue) |
| Styling | Vanilla CSS modules (`*.module.css`) |
| State (client) | React Context + `useReducer` |
| HTTP (server→DB) | Supabase server client (`@supabase/ssr`) |
| HTTP (client→API) | Native `fetch` against Next.js Route Handlers |

---

## 2. Directory Layout (Canonical)

```
app/
├── (auth)/                    # Route group — unauthenticated pages
│   ├── login/page.js
│   └── register/page.js
├── (app)/                     # Route group — authenticated shell
│   ├── layout.js              # Shared shell: sidebar, nav
│   ├── dashboard/page.js
│   ├── quests/page.js
│   └── profile/page.js
├── (admin)/                   # Route group — admin-only shell
│   ├── layout.js              # Admin shell with role guard
│   ├── admin/page.js          # General admin dashboard
│   └── admin/management/page.js  # Superadmin-only
├── api/                       # Route Handlers (controllers)
│   ├── auth/
│   │   └── [...nextauth]/route.js
│   ├── workouts/
│   │   └── route.js           # GET list, POST create
│   ├── workouts/[id]/
│   │   └── route.js           # GET one, PATCH, DELETE
│   └── users/
│       └── [id]/route.js
└── layout.js                  # Root layout

lib/
├── supabase/
│   ├── client.js              # Browser Supabase client (singleton)
│   ├── server.js              # Server Supabase client (per-request)
│   └── middleware.js          # Session refresh helper
├── repositories/              # DATA LAYER — raw DB queries only
│   ├── userRepository.js
│   ├── workoutRepository.js
│   ├── exerciseRepository.js
│   └── achievementRepository.js
├── services/                  # BUSINESS LOGIC LAYER
│   ├── authService.js
│   ├── gamificationService.js
│   ├── workoutService.js
│   └── achievementService.js
├── hooks/                     # Client-side React hooks
│   ├── useUser.js
│   └── useWorkouts.js
├── context/                   # React Context providers
│   └── AuthContext.js
└── utils/
    ├── constants.js           # EXP tables, level thresholds, etc.
    ├── validators.js          # Input validation helpers
    └── formatters.js          # Date, number, EXP formatters

components/
├── ui/                        # Atomic, stateless UI primitives
│   ├── Button/
│   │   ├── Button.js
│   │   └── Button.module.css
│   ├── Card/
│   └── Badge/
├── features/                  # Feature-specific compound components
│   ├── WorkoutLogger/
│   ├── QuestCard/
│   └── LevelProgress/
└── layout/                    # Shell & navigation components
    ├── Sidebar.js
    └── Topbar.js
```

---

## 3. The Three-Layer Pattern

### Layer 1 — Repository (Data Access)

**Rules:**
- One file per domain entity.
- Receives a `supabase` client as its **first argument** — never imports it directly.
- Returns raw data or throws a typed error.
- NO business logic. NO EXP calculations. NO auth checks.
- Function names: `findById`, `findAll`, `findBy<Field>`, `create`, `update`, `remove`.

```js
// lib/repositories/workoutRepository.js
export async function findWorkoutsByUser(supabase, userId, { limit = 20, offset = 0 } = {}) {
  const { data, error } = await supabase
    .from('workout_logs')
    .select('*, exercises(name, category, exp_points)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`workoutRepository.findWorkoutsByUser: ${error.message}`);
  return data;
}

export async function createWorkoutLog(supabase, payload) {
  const { data, error } = await supabase
    .from('workout_logs')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(`workoutRepository.createWorkoutLog: ${error.message}`);
  return data;
}
```

### Layer 2 — Service (Business Logic)

**Rules:**
- One file per business domain (not per entity).
- Receives a `supabase` client as its **first argument**.
- Orchestrates one or more repositories.
- Owns ALL side-effects: EXP awarding, streak updates, achievement triggers.
- NEVER accesses `req`/`res` — that belongs in the controller.
- Returns a result object `{ data, error }` or throws.

```js
// lib/services/workoutService.js
import { createWorkoutLog, findWorkoutsByUser } from '@/lib/repositories/workoutRepository';
import { updateUserStats } from '@/lib/repositories/userRepository';
import { checkAndAwardAchievements } from '@/lib/services/achievementService';
import { calculateExpGain } from '@/lib/utils/constants';

export async function logWorkout(supabase, userId, exerciseId) {
  // 1. Fetch exercise data (validation/data)
  const { data: exercise, error: exErr } = await supabase
    .from('exercises')
    .select('exp_points, min_level')
    .eq('id', exerciseId)
    .single();
  if (exErr) throw new Error(exErr.message);

  // 2. Fetch current user stats
  const { data: user, error: uErr } = await supabase
    .from('users')
    .select('level, current_exp, total_exp, streak, last_workout_date, weekly_exp')
    .eq('id', userId)
    .single();
  if (uErr) throw new Error(uErr.message);

  // 3. Enforce level gate
  if (user.level < exercise.min_level) {
    throw new Error(`Level ${exercise.min_level} required to perform this exercise.`);
  }

  // 4. Calculate EXP & streak
  const { expGain, streakBonus, newStreak } = calculateExpGain(exercise, user);

  // 5. Persist workout log
  const log = await createWorkoutLog(supabase, {
    user_id: userId,
    exercise_id: exerciseId,
    exp_earned: expGain,
    streak_bonus: streakBonus,
  });

  // 6. Update user stats (level-up logic lives in updateUserStats)
  const updatedUser = await updateUserStats(supabase, userId, {
    expGain,
    newStreak,
    lastWorkoutDate: new Date().toISOString().split('T')[0],
  });

  // 7. Trigger achievement checks (non-blocking side-effect)
  await checkAndAwardAchievements(supabase, userId, updatedUser);

  return { log, user: updatedUser };
}
```

### Layer 3 — Route Handler / Controller

**Rules:**
- Lives in `app/api/***/route.js`.
- Creates the Supabase **server client** per request.
- Validates the session. Returns `401` if unauthenticated.
- Validates & sanitizes request body/params.
- Delegates ALL logic to a service function.
- Returns `NextResponse.json(...)` with proper HTTP status codes.
- NEVER contains business logic or direct DB queries.

```js
// app/api/workouts/route.js
import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { logWorkout } from '@/lib/services/workoutService';

export async function POST(request) {
  try {
    const supabase = await createServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { exerciseId } = body;

    if (!exerciseId) {
      return NextResponse.json({ error: 'exerciseId is required' }, { status: 400 });
    }

    const result = await logWorkout(supabase, user.id, exerciseId);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error('[POST /api/workouts]', err.message);
    const status = err.message.includes('required') ? 400
      : err.message.includes('Level') ? 403
      : 500;
    return NextResponse.json({ error: err.message }, { status });
  }
}
```

---

## 4. Supabase Clients — Which to Use When

| Context | Client to Use | Import From |
|---|---|---|
| React Server Component | `createServerClient()` | `@/lib/supabase/server` |
| Route Handler (API) | `createServerClient()` | `@/lib/supabase/server` |
| Client Component | `createBrowserClient()` | `@/lib/supabase/client` |
| Middleware | `createMiddlewareClient()` | `@supabase/ssr` |

**NEVER** import `createBrowserClient` in a Server Component or Route Handler.
**NEVER** import `createServerClient` in a Client Component.

---

## 5. Authentication & Session Pattern

- Session is managed by `middleware.js` which runs on every request.
- Pages that require auth use a Server Component session check at the top of `page.js`.
- Client components access the user via `useUser()` hook (reads from `AuthContext`).
- **Never** store JWT tokens in `localStorage`; rely on Supabase cookie-based sessions.

```js
// Minimal server-side auth guard pattern in a page
import { redirect } from 'next/navigation';
import { createServerClient } from '@/lib/supabase/server';

export default async function ProtectedPage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  // ...render
}
```

---

## 6. Role-Based Access Control (RBAC)

- Roles are stored in `public.roles`, linked via `public.user_roles`.
- Valid roles: `user`, `admin`, `superadmin`.
- Route group `(admin)` layout checks role on every render.
- `/admin/management` additionally checks for `superadmin` role.
- Helper: `lib/services/authService.js → getUserRole(supabase, userId)`.

```js
// RBAC guard pattern in admin layout
const role = await getUserRole(supabase, user.id);
if (!['admin', 'superadmin'].includes(role)) redirect('/dashboard');
```

---

## 7. Gamification Constants & Formulas

All EXP math must live in `lib/utils/constants.js`. Never hard-code numbers in
services or components.

```js
// lib/utils/constants.js
export const LEVEL_THRESHOLDS = [0, 100, 250, 500, 900, 1400, 2000]; // EXP to reach each level
export const STREAK_BONUS_MULTIPLIER = 1.25;
export const MAX_LEVEL = 50;

export function calculateExpGain(exercise, user) {
  const today = new Date().toISOString().split('T')[0];
  const isStreakDay = user.last_workout_date === getPreviousDay(today);
  const newStreak = isStreakDay ? user.streak + 1 : 1;
  const streakBonus = newStreak >= 3; // bonus kicks in at 3-day streak
  const expGain = streakBonus
    ? Math.floor(exercise.exp_points * STREAK_BONUS_MULTIPLIER)
    : exercise.exp_points;
  return { expGain, streakBonus, newStreak };
}

export function getLevelFromExp(totalExp) {
  let level = 1;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    if (totalExp >= LEVEL_THRESHOLDS[i]) level = i + 1;
    else break;
  }
  return Math.min(level, MAX_LEVEL);
}
```

---

## 8. Database Rules

### Naming Conventions
- Tables: `snake_case` plural (e.g., `workout_logs`, `user_roles`)
- Columns: `snake_case` (e.g., `exp_earned`, `logged_date`)
- PKs: always `id uuid DEFAULT gen_random_uuid()`
- FKs: `<table_singular>_id` (e.g., `user_id`, `exercise_id`)
- Timestamps: `created_at TIMESTAMPTZ DEFAULT now()`, `updated_at` if mutable

### RLS Policy Rules (Non-Negotiable)
Every table that stores user data **MUST** have RLS enabled and policies defined.
Run `get_advisors` (security) after every migration.

Standard policy pattern:
```sql
-- Enable RLS
ALTER TABLE public.workout_logs ENABLE ROW LEVEL SECURITY;

-- Users can only read their own rows
CREATE POLICY "Users read own workout_logs"
  ON public.workout_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only insert their own rows
CREATE POLICY "Users insert own workout_logs"
  ON public.workout_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Admins can read all (via role check)
CREATE POLICY "Admins read all workout_logs"
  ON public.workout_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      JOIN public.roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND r.role_name IN ('admin', 'superadmin')
    )
  );
```

---

## 9. Component Rules

### Atomic Design Hierarchy
```
ui/          → No state, no data fetching. Props only.
features/    → May use hooks, may fetch via SWR/fetch. Composed of ui/.
layout/      → Shell containers. Reads auth context.
```

### CSS Module Pattern
- Each component gets its own `*.module.css`.
- Global tokens in `app/globals.css` as CSS custom properties.
- **No inline styles** except for truly dynamic values (e.g., progress bar width).

```css
/* app/globals.css — design tokens */
:root {
  --color-primary: #6c47ff;
  --color-surface: #1a1a2e;
  --color-text: #e2e8f0;
  --radius-md: 0.75rem;
  --shadow-card: 0 4px 24px rgba(0,0,0,0.4);
}
```

---

## 10. Iterative Build Protocol

When implementing a new feature, follow these steps **in order**. Do NOT skip
ahead. Each step must be verified before proceeding.

```
Step 1 — Database Migration
  ├── Write SQL migration
  ├── Apply via apply_migration tool
  ├── Run get_advisors (security) → fix any RLS gaps
  └── Verify with execute_sql SELECT

Step 2 — Repository
  ├── Add query functions to the relevant repository file
  └── Keep functions pure: input = supabase + params, output = data

Step 3 — Service
  ├── Add business logic orchestrating repositories
  ├── Implement all side-effects (EXP, streaks, achievements)
  └── Unit-test mentally: trace the happy path + error cases

Step 4 — Route Handler (API)
  ├── Create/update route.js under app/api/
  ├── Auth check first → body validation → service call → response
  └── Return correct HTTP status codes

Step 5 — Server Component (Page)
  ├── Session check at top → redirect if unauth
  ├── Fetch initial data server-side for fast first render
  └── Pass data as props to Client Components

Step 6 — Client Components
  ├── Mark with 'use client'
  ├── Call API routes via fetch (not Supabase directly)
  └── Handle loading, error, and empty states

Step 7 — Polish
  ├── CSS module styling
  ├── Responsive layout
  ├── Micro-animations (transitions, hover effects)
  └── Accessibility (aria labels, keyboard nav)
```

---

## 11. Error Handling Standard

| Layer | Strategy |
|---|---|
| Repository | `throw new Error('repoName.fnName: ' + error.message)` |
| Service | Let repo errors propagate; wrap in domain error if needed |
| Route Handler | `try/catch` → map to HTTP status; log with `console.error('[METHOD /path]', err.message)` |
| Client Component | `useState` for `{ loading, error, data }`; show `<ErrorBanner>` on failure |

---

## 12. Checklist Before Marking a Feature Done

- [ ] All new tables have RLS enabled with correct policies
- [ ] `get_advisors` run and no critical security advisories
- [ ] Repository functions follow naming convention
- [ ] Service owns all business logic (no logic in repo or controller)
- [ ] Route handler validates session, body, and returns correct status codes
- [ ] Server components do session check and initial data fetch
- [ ] Client components handle loading + error states
- [ ] CSS module created (no inline styles)
- [ ] Constants in `lib/utils/constants.js` (no magic numbers)
- [ ] No `console.log` left in production paths
- [ ] Feature tested end-to-end in the browser

---

## 13. Current Database Schema (Reference)

| Table | Key Columns | RLS |
|---|---|---|
| `users` | `id, email, name, level, current_exp, total_exp, weekly_exp, streak, last_workout_date, character_class` | ❌ needs enabling |
| `roles` | `id, role_name, description` | ✅ |
| `user_roles` | `id, user_id, role_id, assigned_at` | ✅ |
| `exercises` | `id, name, category, difficulty, exp_points, description, min_level` | ❌ needs enabling |
| `workout_logs` | `id, user_id, exercise_id, exp_earned, logged_date, streak_bonus` | ❌ needs enabling |
| `achievement_definitions` | `id, code, name, description, icon, criteria_type, exp_requirement` | ❌ needs enabling |
| `achievements` | `id, user_id, badge_name, description, earned_at` | ❌ needs enabling |

> **ACTION REQUIRED:** On first use of this skill, run the migration in
> `resources/initial-rls-migration.sql` to enable RLS on all tables that are
> missing it.

---

## 14. File Templates

See the `examples/` and `resources/` directories for copy-paste starters:

| File | Purpose |
|---|---|
| `examples/repository-example.js` | Full repository with all CRUD patterns |
| `examples/service-example.js` | Full service with side-effects |
| `examples/route-handler-example.js` | Full route handler with auth + validation |
| `examples/server-page-example.js` | Server component page with auth guard |
| `examples/client-component-example.js` | Client component with fetch + state |
| `resources/rls-checklist.md` | Step-by-step RLS policy guide |
| `resources/page-checklist.md` | New page checklist |
| `resources/initial-rls-migration.sql` | Fixes missing RLS on current tables |
| `resources/naming-conventions.md` | All naming rules in one place |
