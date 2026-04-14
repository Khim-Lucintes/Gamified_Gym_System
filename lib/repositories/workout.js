import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------
// WORKOUT LIBRARY
// ---------------------------------------------------------

export async function getPublishedWorkouts(userRankTier = 'bronze') {
  const supabase = await createClient()
  
  // Simple mapped logic, we'd probably want better logic in DB but this works
  // Just fetching all for now, maybe client side filtering
  const { data, error } = await supabase
    .from('workouts')
    .select(`
      *,
      workout_exercises (*)
    `)
    .eq('is_published', true)
    
  if (error) throw error
  return data
}

export async function getWorkoutById(id) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('workouts')
    .select(`
      *,
      workout_exercises (*)
    `)
    .eq('id', id)
    .single()
    
  if (error) throw error
  return data
}

// ---------------------------------------------------------
// WORKOUT SESSIONS
// ---------------------------------------------------------

export async function startSession(userId, workoutId, notes = '') {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: userId,
      workout_id: workoutId,
      notes
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function logSet(sessionId, exerciseName, setNumber, weightKg, reps, isPr = false) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('session_sets')
    .insert({
      session_id: sessionId,
      exercise_name: exerciseName,
      set_number: setNumber,
      weight_kg: weightKg,
      reps,
      is_pr: isPr
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function completeSession(sessionId, durationSec, totalVolumeKg) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('workout_sessions')
    .update({
      completed_at: new Date().toISOString(),
      duration_sec: durationSec,
      total_volume_kg: totalVolumeKg
    })
    .eq('id', sessionId)
    .select('*')
    .single()

  if (error) throw error
  return data
}

// ---------------------------------------------------------
// XP AWARD TRIGGER (RPC)
// ---------------------------------------------------------

export async function awardXP(userId, amount, reason, multiplier = 1.0, sessionId = null) {
  const supabase = await createClient()
  
  const { data, error } = await supabase.rpc('fn_award_xp', {
    p_user_id: userId,
    p_amount: amount,
    p_reason: reason,
    p_multiplier: multiplier,
    p_session_id: sessionId
  })

  if (error) throw error
  return data
}
