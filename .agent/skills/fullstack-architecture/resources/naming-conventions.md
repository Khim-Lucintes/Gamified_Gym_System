# Naming Conventions

A single reference for all naming decisions in the codebase.
When in doubt, check here first.

---

## Files & Directories

| Thing | Convention | Example |
|---|---|---|
| Directories | `kebab-case` | `workout-logger/`, `level-progress/` |
| React page files | `page.js` | `app/(app)/dashboard/page.js` |
| React component files | `PascalCase.js` | `QuestCard.js`, `LevelProgress.js` |
| CSS modules | `camelCase.module.css` matching component | `questCard.module.css` |
| Repository files | `camelCase` + `Repository` suffix | `workoutRepository.js` |
| Service files | `camelCase` + `Service` suffix | `gamificationService.js` |
| Hook files | `camelCase` prefixed with `use` | `useUser.js`, `useWorkouts.js` |
| Context files | `PascalCase` + `Context` suffix | `AuthContext.js` |
| Utility files | `camelCase` descriptive noun | `constants.js`, `validators.js` |
| API route files | always `route.js` | `app/api/workouts/route.js` |

---

## JavaScript / React

| Thing | Convention | Example |
|---|---|---|
| Variables & functions | `camelCase` | `expGain`, `calculateExpGain()` |
| React components | `PascalCase` | `QuestCard`, `LevelProgress` |
| Constants (true constants) | `SCREAMING_SNAKE_CASE` | `MAX_LEVEL`, `STREAK_BONUS_MULTIPLIER` |
| Configuration objects | `camelCase` | `supabaseConfig` |
| Boolean variables | `is` / `has` / `can` prefix | `isLoading`, `hasError`, `canSubmit` |
| Event handlers | `handle` prefix | `handleSubmit`, `handleLogWorkout` |
| Async functions | descriptive verb | `fetchUser()`, `logWorkout()` |

---

## Database

| Thing | Convention | Example |
|---|---|---|
| Table names | `snake_case` **plural** | `workout_logs`, `user_roles` |
| Column names | `snake_case` | `exp_earned`, `logged_date` |
| Primary key | always `id` | `id uuid DEFAULT gen_random_uuid()` |
| Foreign keys | `<singular_table>_id` | `user_id`, `exercise_id`, `role_id` |
| Boolean columns | descriptive adjective | `streak_bonus` (not `is_streak_bonus`) |
| Timestamp created | `created_at` | `created_at TIMESTAMPTZ DEFAULT now()` |
| Timestamp updated | `updated_at` | `updated_at TIMESTAMPTZ` |
| Date-only columns | `<noun>_date` | `logged_date DATE`, `last_workout_date DATE` |
| Junction tables | `<tableA_singular>_<tableB_singular>s` | `user_roles` |
| DB functions | `snake_case` verb | `is_admin()`, `get_user_level()` |
| RLS policies | `"<table>_<subject>_<action>"` | `"workout_logs_users_select_own"` |
| Migrations | `snake_case` descriptive | `enable_rls_all_tables`, `add_min_level_to_exercises` |

---

## API Routes

| Thing | Convention | Example |
|---|---|---|
| Resource collections | `kebab-case` plural | `/api/workout-logs` |
| Single resource | `[id]` dynamic segment | `/api/workouts/[id]/route.js` |
| Nested resources | `/api/<parent>/[id]/<child>` | `/api/users/[id]/achievements` |
| HTTP method → action | `GET` = read, `POST` = create, `PATCH` = partial update, `DELETE` = remove | — |

---

## Repository Functions

Always use these prefixes for consistency:

| Prefix | Meaning | Example |
|---|---|---|
| `find` | Read one or many | `findById`, `findByUserId`, `findAll` |
| `create` | Insert new row | `createWorkoutLog`, `createUser` |
| `update` | Modify existing row | `updateUserStats`, `updateWorkoutLog` |
| `remove` | Delete row | `removeWorkoutLog`, `removeAchievement` |
| `count` | Return count only | `countWorkoutsByUser` |
| `exists` | Return boolean | `existsByEmail` |

---

## CSS Classes (in CSS Modules)

| Thing | Convention | Example |
|---|---|---|
| Component root | `.root` or `.container` | `.container { }` |
| Modifier classes | `.<base>--<modifier>` | `.button--primary`, `.card--locked` |
| State classes | `.<state>` | `.loading`, `.error`, `.active` |
| Layout helpers | descriptive noun | `.grid`, `.header`, `.actions` |

---

## Error Messages

Format: `"<repository/service>.<functionName>: <original error message>"`

```js
// ✅ Correct
throw new Error(`workoutRepository.findWorkoutsByUser: ${error.message}`);

// ❌ Wrong — too vague
throw new Error('Database error');
throw error; // loses context
```
