/**
 * REPOSITORY EXAMPLE — lib/repositories/workoutRepository.js
 *
 * RULES:
 *   - Always receive `supabase` client as the first argument
 *   - Never import supabase directly
 *   - No business logic, no calculations, no auth checks
 *   - Throw with prefixed message on error
 *   - Return raw data on success
 */

// ─── READ ────────────────────────────────────────────────────────────────────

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

export async function findWorkoutById(supabase, id) {
  const { data, error } = await supabase
    .from('workout_logs')
    .select('*, exercises(name, category, exp_points)')
    .eq('id', id)
    .single();

  if (error) throw new Error(`workoutRepository.findWorkoutById: ${error.message}`);
  return data;
}

export async function findWorkoutsByDateRange(supabase, userId, startDate, endDate) {
  const { data, error } = await supabase
    .from('workout_logs')
    .select('*, exercises(name, category, exp_points)')
    .eq('user_id', userId)
    .gte('logged_date', startDate)
    .lte('logged_date', endDate)
    .order('logged_date', { ascending: false });

  if (error) throw new Error(`workoutRepository.findWorkoutsByDateRange: ${error.message}`);
  return data;
}

// ─── CREATE ──────────────────────────────────────────────────────────────────

export async function createWorkoutLog(supabase, payload) {
  // payload shape: { user_id, exercise_id, exp_earned, streak_bonus, logged_date? }
  const { data, error } = await supabase
    .from('workout_logs')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(`workoutRepository.createWorkoutLog: ${error.message}`);
  return data;
}

// ─── UPDATE ──────────────────────────────────────────────────────────────────

export async function updateWorkoutLog(supabase, id, updates) {
  const { data, error } = await supabase
    .from('workout_logs')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`workoutRepository.updateWorkoutLog: ${error.message}`);
  return data;
}

// ─── DELETE ──────────────────────────────────────────────────────────────────

export async function removeWorkoutLog(supabase, id) {
  const { error } = await supabase
    .from('workout_logs')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`workoutRepository.removeWorkoutLog: ${error.message}`);
  return { success: true };
}

// ─── AGGREGATE (still raw DB, no business calc) ───────────────────────────────

export async function countWorkoutsByUser(supabase, userId) {
  const { count, error } = await supabase
    .from('workout_logs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (error) throw new Error(`workoutRepository.countWorkoutsByUser: ${error.message}`);
  return count;
}
