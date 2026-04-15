'use server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (!['admin','superadmin'].includes(profile?.role)) throw new Error('Forbidden')
  return { supabase, user, profile }
}

async function requireSuperadmin() {
  const { supabase, user, profile } = await requireAdmin()
  if (profile.role !== 'superadmin') throw new Error('Superadmin required')
  return { supabase, user, profile }
}

async function writeAuditLog(supabaseClient, actorId, action, targetType, targetId, payload = {}) {
  await supabaseClient.from('audit_log').insert({ actor_id: actorId, action, target_type: targetType, target_id: targetId, payload })
}

// ─── User Actions ─────────────────────────────────────────────────────────────
export async function banUserAction(formData) {
  try {
    const { supabase, user } = await requireAdmin()
    const adminClient = await createAdminClient()
    const userId = formData.get('userId')
    
    const { error } = await adminClient.from('profiles').update({ status: 'banned', updated_at: new Date().toISOString() }).eq('id', userId)
    if (error) throw new Error(error.message)
    
    await writeAuditLog(supabase, user.id, 'ban_user', 'user', userId)
    revalidatePath('/admin/users')
  } catch (e) {
    return { error: e.message }
  }
}

export async function restoreUserAction(formData) {
  try {
    const { supabase, user } = await requireAdmin()
    const adminClient = await createAdminClient()
    const userId = formData.get('userId')
    
    const { error } = await adminClient.from('profiles').update({ status: 'active', updated_at: new Date().toISOString() }).eq('id', userId)
    if (error) throw new Error(error.message)
    
    await writeAuditLog(supabase, user.id, 'restore_user', 'user', userId)
    revalidatePath('/admin/users')
  } catch (e) {
    return { error: e.message }
  }
}

// ─── Challenge Actions ────────────────────────────────────────────────────────
export async function createChallengeAction(formData) {
  try {
    const { supabase, user } = await requireAdmin()
    const { data, error } = await supabase.from('challenges').insert({
      title:       formData.get('title'),
      description: formData.get('description'),
      difficulty:  formData.get('difficulty') ?? 'easy',
      xp_reward:   parseInt(formData.get('xpReward') ?? '150', 10),
      expires_at:  formData.get('expiresAt') || null,
      status:      'draft',
    }).select('id').single()
    if (error) return { error: error.message }
    await writeAuditLog(supabase, user.id, 'create_challenge', 'challenge', data.id)
    revalidatePath('/admin/challenges')
  } catch (e) {
    return { error: e.message }
  }
}

export async function publishChallengeAction(formData) {
  try {
    const { supabase, user } = await requireAdmin()
    const challengeId = formData.get('challengeId')
    await supabase.from('challenges').update({ status: 'live', updated_at: new Date().toISOString() }).eq('id', challengeId)
    await writeAuditLog(supabase, user.id, 'publish_challenge', 'challenge', challengeId)
    revalidatePath('/admin/challenges')
  } catch (e) {
    return { error: e.message }
  }
}

export async function archiveChallengeAction(formData) {
  try {
    const { supabase, user } = await requireAdmin()
    const challengeId = formData.get('challengeId')
    await supabase.from('challenges').update({ status: 'archived', updated_at: new Date().toISOString() }).eq('id', challengeId)
    await writeAuditLog(supabase, user.id, 'archive_challenge', 'challenge', challengeId)
    revalidatePath('/admin/challenges')
  } catch (e) {
    return { error: e.message }
  }
}

// ─── Superadmin Actions ───────────────────────────────────────────────────────
export async function updateConfigAction(formData) {
  try {
    const { supabase, user } = await requireSuperadmin()
    const key   = formData.get('key')
    const value = formData.get('value')
    await supabase.from('system_config').upsert({ key, value }, { onConflict: 'key' })
    await writeAuditLog(supabase, user.id, 'update_xp_config', 'system', null, { key, value })
    revalidatePath('/superadmin/config')
  } catch (e) {
    return { error: e.message }
  }
}

export async function revokeAdminAction(formData) {
  try {
    const { supabase, user } = await requireSuperadmin()
    const targetId = formData.get('userId')
    await supabase.from('profiles').update({ role: 'user', updated_at: new Date().toISOString() }).eq('id', targetId)
    await writeAuditLog(supabase, user.id, 'revoke_admin', 'user', targetId)
    revalidatePath('/superadmin/admins')
  } catch (e) {
    return { error: e.message }
  }
}

export async function resolveReportAction(formData) {
  try {
    const { supabase, user } = await requireAdmin()
    const reportId = formData.get('reportId')
    const status   = formData.get('status') ?? 'resolved'
    await supabase.from('reports').update({ status, reviewed_by: user.id, reviewed_at: new Date().toISOString() }).eq('id', reportId)
    await writeAuditLog(supabase, user.id, 'resolve_report', 'report', reportId, { status })
    revalidatePath('/superadmin/reports')
  } catch (e) {
    return { error: e.message }
  }
}

export async function grantXPAction(formData) {
  try {
    const { supabase, user } = await requireAdmin()
    const targetId = formData.get('userId')
    const amount   = parseInt(formData.get('amount') ?? '0', 10)
    const reason   = formData.get('reason') ?? 'admin_grant'
    if (amount <= 0) return { error: 'Amount must be positive' }
    const { error } = await supabase.rpc('fn_award_xp', {
      p_user_id: targetId, p_amount: amount, p_reason: reason, p_multiplier: 1.0, p_session_id: null
    })
    if (error) return { error: error.message }
    await writeAuditLog(supabase, user.id, 'admin_grant', 'user', targetId, { amount, reason })
    revalidatePath('/admin/users')
  } catch (e) {
    return { error: e.message }
  }
}
