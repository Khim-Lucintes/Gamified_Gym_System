import { createClient } from '@/lib/supabase/server'

export async function getUserProfile(userId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) throw error
  return data
}

/**
 * Full onboarding update — writes all profile fields + focuses.
 * Called from the onboarding server action after field validation.
 *
 * @param {string} userId
 * @param {Object} payload - All profile fields to update
 */
export async function updateOnboarding(userId, payload) {
  const supabase = await createClient()

  // Destructure focuses out — handled separately
  const { focuses, ...profileFields } = payload

  const { error: profileError } = await supabase
    .from('profiles')
    .update(profileFields)
    .eq('id', userId)

  if (profileError) throw profileError
  return true
}

/**
 * Legacy alias kept for backward compatibility.
 * @deprecated Use updateOnboarding instead
 */
export async function updateOnboardingData(userId, payload) {
  return updateOnboarding(userId, payload)
}

/**
 * Returns dashboard summary data from the v_user_summary view.
 * @param {string} userId
 */
export async function getDashboardSummary(userId) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('v_user_summary')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) throw error
  return data
}

/**
 * Updates just the profile avatar/bio fields (future use).
 * @param {string} userId
 * @param {Object} fields
 */
export async function updateProfileFields(userId, fields) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('profiles')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('*')
    .single()

  if (error) throw error
  return data
}

/**
 * Upserts body metrics fields (weight, height, BMI, targets).
 * @param {string} userId
 * @param {{ height_cm, weight_kg, bmi, kcal_target, protein_target, carbs_target, fat_target }} metrics
 */
export async function updateBodyMetrics(userId, metrics) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('profiles')
    .update({ ...metrics, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('id, height_cm, weight_kg, bmi, kcal_target')
    .single()

  if (error) throw error
  return data
}

/**
 * Returns minimal profile info needed for sidebar (username, rank, role, xp).
 * @param {string} userId
 */
export async function getSidebarProfile(userId) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, rank_tier, rank_sub, role, total_xp')
    .eq('id', userId)
    .single()

  if (error) throw error
  return data
}
