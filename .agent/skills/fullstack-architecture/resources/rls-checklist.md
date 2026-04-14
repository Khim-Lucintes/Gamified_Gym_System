# RLS (Row-Level Security) Checklist

Every table that stores user-specific or sensitive data **MUST** have RLS
enabled with correct policies before the feature is considered complete.

---

## Step-by-Step Guide

### 1. Enable RLS on the Table

```sql
ALTER TABLE public.<table_name> ENABLE ROW LEVEL SECURITY;
```

Always do this in the same migration that creates the table. **Never** create a
table and leave RLS as a follow-up task.

---

### 2. Choose the Correct Policy Set

Use the templates below based on the table's access requirements.

#### A — User-Owned Data (e.g., workout_logs, achievements)

Users can only see and modify their own rows. Admins can read all.

```sql
-- SELECT: own rows only
CREATE POLICY "<Table> users read own"
  ON public.<table_name> FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT: own rows only
CREATE POLICY "<Table> users insert own"
  ON public.<table_name> FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: own rows only
CREATE POLICY "<Table> users update own"
  ON public.<table_name> FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE: own rows only
CREATE POLICY "<Table> users delete own"
  ON public.<table_name> FOR DELETE
  USING (auth.uid() = user_id);

-- SELECT: admins can read all
CREATE POLICY "<Table> admins read all"
  ON public.<table_name> FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      JOIN public.roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND r.role_name IN ('admin', 'superadmin')
    )
  );
```

#### B — Reference / Lookup Data (e.g., exercises, achievement_definitions)

All authenticated users can read. Only admins/superadmins can write.

```sql
-- SELECT: any authenticated user
CREATE POLICY "<Table> authenticated read"
  ON public.<table_name> FOR SELECT
  USING (auth.role() = 'authenticated');

-- INSERT/UPDATE/DELETE: superadmin only
CREATE POLICY "<Table> superadmin write"
  ON public.<table_name> FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      JOIN public.roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND r.role_name = 'superadmin'
    )
  );
```

#### C — Profile Data (e.g., users table)

Users can read any profile (for leaderboards) but only update their own.

```sql
CREATE POLICY "Users can read all profiles"
  ON public.users FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users update own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins manage all profiles"
  ON public.users FOR ALL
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

### 3. Run the Security Advisor

After every migration that touches table definitions or policies, run:

```
mcp_supabase-mcp-server_get_advisors(project_id, type="security")
```

Fix every item marked `ERROR` or `WARN` before proceeding.

---

### 4. Verify Policies with a Test Query

Run as an authenticated user (replace UUIDs appropriately):

```sql
-- Should return only that user's rows
SELECT * FROM public.workout_logs WHERE user_id = '<test-user-uuid>';

-- Should return 0 rows (cross-user attempt)
SELECT * FROM public.workout_logs WHERE user_id = '<other-user-uuid>';
```

---

## Current Table RLS Status

| Table | RLS Enabled | Policies Defined | Action Needed |
|---|---|---|---|
| `users` | ❌ | ❌ | Apply Pattern C |
| `roles` | ✅ | ⚠️ Check | Verify admin write |
| `user_roles` | ✅ | ⚠️ Check | Verify admin write |
| `exercises` | ❌ | ❌ | Apply Pattern B |
| `workout_logs` | ❌ | ❌ | Apply Pattern A |
| `achievement_definitions` | ❌ | ❌ | Apply Pattern B |
| `achievements` | ❌ | ❌ | Apply Pattern A |

> Run `resources/initial-rls-migration.sql` to fix all of the above at once.

---

## Common Mistakes

| Mistake | Fix |
|---|---|
| Using `auth.uid()` in a column called `author` instead of `user_id` | Match the column name exactly |
| Forgetting WITH CHECK on INSERT policies | Always add WITH CHECK for INSERT and UPDATE |
| Enabling RLS without any policies (blocks ALL access) | Define at least a SELECT policy before testing |
| Policies referencing roles without joining `user_roles` and `roles` | Use the subquery pattern shown above |
