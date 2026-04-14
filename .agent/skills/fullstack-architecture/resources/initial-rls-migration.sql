-- =============================================================================
-- INITIAL RLS MIGRATION
-- Enables RLS and creates baseline policies for all tables that are
-- currently missing them: users, exercises, workout_logs,
-- achievement_definitions, achievements.
--
-- Run via: mcp_supabase-mcp-server_apply_migration
-- Name: enable_rls_all_tables
-- =============================================================================

-- ─── HELPER: Admin role check function ────────────────────────────────────────
-- We create a stable function so the policy subquery is evaluated once per
-- statement rather than per row, improving performance.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = auth.uid()
      AND r.role_name IN ('admin', 'superadmin')
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = auth.uid()
      AND r.role_name = 'superadmin'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- =============================================================================
-- TABLE: public.users (Pattern C — profile data)
-- =============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_select_all_authenticated"
  ON public.users FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "users_update_own"
  ON public.users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "users_admin_all"
  ON public.users FOR ALL
  USING (public.is_admin());

-- =============================================================================
-- TABLE: public.exercises (Pattern B — reference data)
-- =============================================================================
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "exercises_select_authenticated"
  ON public.exercises FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "exercises_superadmin_write"
  ON public.exercises FOR ALL
  USING (public.is_superadmin());

-- =============================================================================
-- TABLE: public.workout_logs (Pattern A — user-owned data)
-- =============================================================================
ALTER TABLE public.workout_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workout_logs_select_own"
  ON public.workout_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "workout_logs_insert_own"
  ON public.workout_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "workout_logs_update_own"
  ON public.workout_logs FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "workout_logs_delete_own"
  ON public.workout_logs FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "workout_logs_admin_select_all"
  ON public.workout_logs FOR SELECT
  USING (public.is_admin());

-- =============================================================================
-- TABLE: public.achievement_definitions (Pattern B — reference data)
-- =============================================================================
ALTER TABLE public.achievement_definitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "achievement_definitions_select_authenticated"
  ON public.achievement_definitions FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "achievement_definitions_superadmin_write"
  ON public.achievement_definitions FOR ALL
  USING (public.is_superadmin());

-- =============================================================================
-- TABLE: public.achievements (Pattern A — user-owned data)
-- =============================================================================
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "achievements_select_own"
  ON public.achievements FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "achievements_insert_own"
  ON public.achievements FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Achievements are not updatable by users (immutable once earned)
-- Admins can read all
CREATE POLICY "achievements_admin_select_all"
  ON public.achievements FOR SELECT
  USING (public.is_admin());
