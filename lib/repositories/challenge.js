import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------
// CHALLENGE LIBRARY
// ---------------------------------------------------------

export async function getLiveChallenges() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('challenges')
    .select('*')
    .eq('status', 'live')
    .order('expires_at', { ascending: true })

  if (error) throw Object.assign(error, { context: 'getLiveChallenges' })
  return data
}

export async function getChallengeById(challengeId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('challenges')
    .select('*')
    .eq('id', challengeId)
    .single()

  if (error) throw Object.assign(error, { context: 'getChallengeById' })
  return data
}

/**
 * Returns all challenges (any status) for the admin panel.
 */
export async function getAllChallengesForAdmin() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('challenges')
    .select(`
      *,
      challenge_entries ( id )
    `)
    .order('created_at', { ascending: false })

  if (error) throw Object.assign(error, { context: 'getAllChallengesForAdmin' })

  // Inject entry count
  return (data ?? []).map(c => ({
    ...c,
    entry_count: c.challenge_entries?.length ?? 0,
    challenge_entries: undefined,
  }))
}

// ---------------------------------------------------------
// CHALLENGE ENTRIES (User progress)
// ---------------------------------------------------------

/**
 * Returns all challenge entries for a user, with challenge data attached.
 */
export async function getUserChallengeEntries(userId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('challenge_entries')
    .select(`
      *,
      challenges (*)
    `)
    .eq('user_id', userId)

  if (error) throw Object.assign(error, { context: 'getUserChallengeEntries' })
  return data
}

/**
 * Returns a single entry for a specific challenge + user combo.
 * Returns null if the user has not joined the challenge.
 */
export async function getChallengeEntry(userId, challengeId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('challenge_entries')
    .select('*')
    .eq('user_id', userId)
    .eq('challenge_id', challengeId)
    .single()

  if (error?.code === 'PGRST116') return null // Not found is OK
  if (error) throw Object.assign(error, { context: 'getChallengeEntry' })
  return data
}

/**
 * Enrolls a user in a challenge. Throws on duplicate entry (already joined).
 */
export async function joinChallenge(userId, challengeId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('challenge_entries')
    .insert({
      user_id:      userId,
      challenge_id: challengeId,
      progress:     {},
      completed:    false,
    })
    .select('*')
    .single()

  if (error) throw Object.assign(error, { context: 'joinChallenge' })
  return data
}

/**
 * Updates the JSONB progress blob for a challenge entry.
 */
export async function updateChallengeProgress(entryId, progress) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('challenge_entries')
    .update({ progress, updated_at: new Date().toISOString() })
    .eq('id', entryId)
    .select('*')
    .single()

  if (error) throw Object.assign(error, { context: 'updateChallengeProgress' })
  return data
}

/**
 * Marks a challenge entry as completed.
 */
export async function completeChallenge(entryId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('challenge_entries')
    .update({ 
      completed: true, 
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString() 
    })
    .eq('id', entryId)
    .select('*, challenges(*)')
    .single()

  if (error) throw Object.assign(error, { context: 'completeChallenge' })
  return data
}

// ---------------------------------------------------------
// EXPIRY (called by Vercel Cron)
// ---------------------------------------------------------

/**
 * Marks all challenges whose expires_at has passed as 'expired'.
 * Called hourly by Vercel Cron.
 *
 * @returns {Promise<{ expired: number }>}
 */
export async function expireOverdueChallenges() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('challenges')
    .update({ status: 'expired', updated_at: new Date().toISOString() })
    .eq('status', 'live')
    .lt('expires_at', new Date().toISOString())
    .select('id')

  if (error) throw Object.assign(error, { context: 'expireOverdueChallenges' })

  return { expired: data?.length ?? 0 }
}
