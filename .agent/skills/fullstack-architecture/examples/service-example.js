/**
 * SERVICE EXAMPLE — lib/services/workoutService.js
 *
 * RULES:
 *   - Receives `supabase` as the first argument
 *   - Orchestrates repositories — never queries the DB directly
 *   - Owns ALL business logic: EXP calc, streak, level-ups, achievement triggers
 *   - Never touches req/res — that belongs in the Route Handler
 *   - Throws descriptive errors; status mapping happens in the controller
 */

import {
  createWorkoutLog,
  findWorkoutsByUser,
  countWorkoutsByUser,
} from '@/lib/repositories/workoutRepository';
import {
  findUserById,
  updateUserStats,
} from '@/lib/repositories/userRepository';
import { checkAndAwardAchievements } from '@/lib/services/achievementService';
import {
  calculateExpGain,
  getLevelFromExp,
  LEVEL_THRESHOLDS,
} from '@/lib/utils/constants';

// ─── LOG A WORKOUT ────────────────────────────────────────────────────────────
/**
 * Core gameplay action. Validates level gate, calculates EXP,
 * persists the log, updates user stats, triggers achievements.
 *
 * @param {object} supabase  - Server Supabase client
 * @param {string} userId    - Authenticated user's UUID
 * @param {string} exerciseId - Exercise UUID to log
 * @returns {{ log, user, leveledUp, newAchievements }}
 */
export async function logWorkout(supabase, userId, exerciseId) {
  // 1. Fetch exercise details
  const { data: exercise, error: exErr } = await supabase
    .from('exercises')
    .select('id, name, exp_points, min_level')
    .eq('id', exerciseId)
    .single();
  if (exErr || !exercise) throw new Error('Exercise not found.');

  // 2. Fetch user's current state
  const user = await findUserById(supabase, userId);
  if (!user) throw new Error('User not found.');

  // 3. Enforce level gate
  if (user.level < exercise.min_level) {
    throw new Error(
      `Level ${exercise.min_level} required. You are level ${user.level}.`
    );
  }

  // 4. Calculate EXP gain and streak state
  const { expGain, streakBonus, newStreak } = calculateExpGain(exercise, user);

  // 5. Persist the workout log
  const log = await createWorkoutLog(supabase, {
    user_id:    userId,
    exercise_id: exerciseId,
    exp_earned: expGain,
    streak_bonus: streakBonus,
    logged_date: new Date().toISOString().split('T')[0],
  });

  // 6. Compute new totals and potential level-up
  const newTotalExp    = user.total_exp + expGain;
  const newCurrentExp  = user.current_exp + expGain;
  const newLevel       = getLevelFromExp(newTotalExp);
  const leveledUp      = newLevel > user.level;

  // 7. Persist updated user stats
  const updatedUser = await updateUserStats(supabase, userId, {
    current_exp:       newCurrentExp,
    total_exp:         newTotalExp,
    weekly_exp:        user.weekly_exp + expGain,
    level:             newLevel,
    streak:            newStreak,
    last_workout_date: new Date().toISOString().split('T')[0],
  });

  // 8. Trigger achievement evaluation (non-blocking; swallow errors)
  let newAchievements = [];
  try {
    newAchievements = await checkAndAwardAchievements(supabase, userId, updatedUser);
  } catch (achErr) {
    console.error('[workoutService.logWorkout] achievement check failed:', achErr.message);
  }

  return { log, user: updatedUser, leveledUp, newAchievements };
}

// ─── GET USER WORKOUT HISTORY ─────────────────────────────────────────────────
/**
 * Returns paginated workout history enriched with exercise metadata.
 */
export async function getWorkoutHistory(supabase, userId, pagination = {}) {
  const logs = await findWorkoutsByUser(supabase, userId, pagination);
  const total = await countWorkoutsByUser(supabase, userId);
  return { logs, total };
}

// ─── GET WEEKLY SUMMARY ───────────────────────────────────────────────────────
/**
 * Returns EXP earned this week and a day-by-day breakdown.
 * Business rule: week starts on Monday.
 */
export async function getWeeklySummary(supabase, userId) {
  const today    = new Date();
  const dayOfWeek = (today.getDay() + 6) % 7; // Monday = 0
  const monday   = new Date(today);
  monday.setDate(today.getDate() - dayOfWeek);

  const startDate = monday.toISOString().split('T')[0];
  const endDate   = today.toISOString().split('T')[0];

  const { data: logs, error } = await supabase
    .from('workout_logs')
    .select('exp_earned, logged_date, streak_bonus, exercises(name)')
    .eq('user_id', userId)
    .gte('logged_date', startDate)
    .lte('logged_date', endDate)
    .order('logged_date', { ascending: true });

  if (error) throw new Error(`workoutService.getWeeklySummary: ${error.message}`);

  // Build day-by-day map
  const byDay = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    byDay[d.toISOString().split('T')[0]] = { exp: 0, workouts: [] };
  }
  for (const log of logs) {
    if (byDay[log.logged_date]) {
      byDay[log.logged_date].exp += log.exp_earned;
      byDay[log.logged_date].workouts.push(log);
    }
  }

  const weeklyExp = logs.reduce((sum, l) => sum + l.exp_earned, 0);
  return { weeklyExp, byDay, startDate, endDate };
}
