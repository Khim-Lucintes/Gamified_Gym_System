import { createClient } from '@/lib/supabase/server'
import { grantXP as awardAdminGrantXP } from '@/lib/services/xp.service'

// ---------------------------------------------------------
// AUDIT LOGGING
// All admin mutations must be logged to audit_log.
// This helper is used internally within this service only.
// ---------------------------------------------------------

/**
 * Writes an immutable audit log entry.
 *
 * @param {string} actorId
 * @param {string} action
 * @param {string} targetType  - 'user' | 'challenge' | 'workout' | 'config'
 * @param {string} targetId
 * @param {Object} [payload]   - { before, after } diff or any relevant data
 */
async function writeAuditLog(actorId, action, targetType, targetId, payload = {}) {
  const supabase = await createClient()
  const { error } = await supabase.from('audit_log').insert({
    actor_id:    actorId,
    action,
    target_type: targetType,
    target_id:   targetId,
    payload,
    created_at:  new Date().toISOString(),
  })
  if (error) {
    // Audit log failure should NOT silently swallow — log it but don't block the operation
    console.error('[writeAuditLog] Failed to write audit entry:', error, { actorId, action })
  }
}

// ---------------------------------------------------------
// USER MANAGEMENT
// ---------------------------------------------------------

/**
 * Bans a user — sets profiles.status = 'banned'.
 *
 * @param {string} actorId
 * @param {string} targetUserId
 * @param {string} [reason]
 */
export async function banUser(actorId, targetUserId, reason = '') {
  const { createAdminClient } = await import('@/lib/supabase/server')
  const supabase = await createAdminClient()

  const { data: before } = await supabase
    .from('profiles')
    .select('status, username')
    .eq('id', targetUserId)
    .single()

  const { error } = await supabase
    .from('profiles')
    .update({ status: 'banned', updated_at: new Date().toISOString() })
    .eq('id', targetUserId)

  if (error) throw Object.assign(error, { context: 'banUser' })

  await writeAuditLog(actorId, 'ban_user', 'user', targetUserId, {
    before: { status: before?.status },
    after:  { status: 'banned' },
    reason,
  })
}

/**
 * Flags a user for review — sets profiles.status = 'flagged'.
 *
 * @param {string} actorId
 * @param {string} targetUserId
 * @param {string} [reason]
 */
export async function flagUser(actorId, targetUserId, reason = '') {
  const { createAdminClient } = await import('@/lib/supabase/server')
  const supabase = await createAdminClient()

  const { error } = await supabase
    .from('profiles')
    .update({ status: 'flagged', updated_at: new Date().toISOString() })
    .eq('id', targetUserId)

  if (error) throw Object.assign(error, { context: 'flagUser' })

  await writeAuditLog(actorId, 'flag_user', 'user', targetUserId, { reason })
}

/**
 * Restores a banned or flagged user to active status.
 *
 * @param {string} actorId
 * @param {string} targetUserId
 */
export async function restoreUser(actorId, targetUserId) {
  const { createAdminClient } = await import('@/lib/supabase/server')
  const supabase = await createAdminClient()

  const { data: before } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', targetUserId)
    .single()

  const { error } = await supabase
    .from('profiles')
    .update({ status: 'active', updated_at: new Date().toISOString() })
    .eq('id', targetUserId)

  if (error) throw Object.assign(error, { context: 'restoreUser' })

  await writeAuditLog(actorId, 'restore_user', 'user', targetUserId, {
    before: { status: before?.status },
    after:  { status: 'active' },
  })
}

/**
 * Manually grants XP to a user (admin grant).
 * No multipliers applied — flat award.
 *
 * @param {string} actorId
 * @param {string} targetUserId
 * @param {number} amount
 * @param {string} [note]
 */
export async function grantXP(actorId, targetUserId, amount, note = '') {
  const supabase = await createClient()

  const { data: before } = await supabase
    .from('profiles')
    .select('total_xp')
    .eq('id', targetUserId)
    .single()

  await awardAdminGrantXP(targetUserId, amount, note)

  const { data: after } = await supabase
    .from('profiles')
    .select('total_xp')
    .eq('id', targetUserId)
    .single()

  await writeAuditLog(actorId, 'grant_xp', 'user', targetUserId, {
    before: { total_xp: before?.total_xp },
    after:  { total_xp: after?.total_xp },
    amount,
    note,
  })
}

// ---------------------------------------------------------
// CHALLENGE MANAGEMENT
// ---------------------------------------------------------

/**
 * Creates a new challenge in 'draft' status.
 *
 * @param {string} actorId
 * @param {Object} challengeData
 * @returns {Promise<Object>} created challenge row
 */
export async function createChallenge(actorId, challengeData) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('challenges')
    .insert({
      ...challengeData,
      status:       'draft',
      is_published: false,
      created_by:   actorId,
      created_at:   new Date().toISOString(),
    })
    .select('*')
    .single()

  if (error) throw Object.assign(error, { context: 'createChallenge' })

  await writeAuditLog(actorId, 'create_challenge', 'challenge', data.id, {
    title: data.title,
    difficulty: data.difficulty,
  })

  return data
}

/**
 * Publishes a draft challenge (sets status = 'live').
 *
 * @param {string} actorId
 * @param {string} challengeId
 */
export async function publishChallenge(actorId, challengeId) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('challenges')
    .update({
      status:       'live',
      is_published: true,
      updated_at:   new Date().toISOString(),
    })
    .eq('id', challengeId)

  if (error) throw Object.assign(error, { context: 'publishChallenge' })

  await writeAuditLog(actorId, 'publish_challenge', 'challenge', challengeId, {
    status: 'live',
  })
}

/**
 * Archives a challenge (sets status = 'archived').
 *
 * @param {string} actorId
 * @param {string} challengeId
 */
export async function archiveChallenge(actorId, challengeId) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('challenges')
    .update({
      status:       'archived',
      is_published: false,
      updated_at:   new Date().toISOString(),
    })
    .eq('id', challengeId)

  if (error) throw Object.assign(error, { context: 'archiveChallenge' })

  await writeAuditLog(actorId, 'archive_challenge', 'challenge', challengeId, {
    status: 'archived',
  })
}

// ---------------------------------------------------------
// SYSTEM CONFIG (Superadmin only)
// ---------------------------------------------------------

/**
 * Updates a single system_config key-value.
 *
 * @param {string} actorId
 * @param {string} key
 * @param {string} value
 */
export async function updateSystemConfig(actorId, key, value) {
  const supabase = await createClient()

  const { data: before } = await supabase
    .from('system_config')
    .select('value')
    .eq('key', key)
    .single()

  const { error } = await supabase
    .from('system_config')
    .upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    )

  if (error) throw Object.assign(error, { context: 'updateSystemConfig' })

  await writeAuditLog(actorId, 'update_config', 'config', key, {
    before: { value: before?.value },
    after:  { value },
  })
}

// ---------------------------------------------------------
// ADMIN ROLE MANAGEMENT (Superadmin only)
// ---------------------------------------------------------

/**
 * Promotes a user to admin role.
 * NOTE: Promoting to 'superadmin' is intentionally not allowed via
 * this function — that must be done directly in Supabase.
 *
 * @param {string} actorId - Must be superadmin
 * @param {string} targetUserId
 */
export async function promoteToAdmin(actorId, targetUserId) {
  const supabase = await createClient()

  const { data: before } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', targetUserId)
    .single()

  if (before?.role === 'superadmin') {
    throw new Error('Cannot modify superadmin role via this interface.')
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role: 'admin', updated_at: new Date().toISOString() })
    .eq('id', targetUserId)

  if (error) throw Object.assign(error, { context: 'promoteToAdmin' })

  await writeAuditLog(actorId, 'promote_admin', 'user', targetUserId, {
    before: { role: before?.role },
    after:  { role: 'admin' },
  })
}

/**
 * Revokes admin role from a user (sets back to 'user').
 *
 * @param {string} actorId
 * @param {string} targetUserId
 */
export async function revokeAdmin(actorId, targetUserId) {
  const supabase = await createClient()

  const { data: before } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', targetUserId)
    .single()

  if (before?.role === 'superadmin') {
    throw new Error('Cannot revoke superadmin role via this interface.')
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role: 'user', updated_at: new Date().toISOString() })
    .eq('id', targetUserId)

  if (error) throw Object.assign(error, { context: 'revokeAdmin' })

  await writeAuditLog(actorId, 'revoke_admin', 'user', targetUserId, {
    before: { role: before?.role },
    after:  { role: 'user' },
  })
}
