'use server'

import { createClient } from '@/lib/supabase/server'
import { updateSystemConfig, promoteToAdmin, revokeAdmin } from '@/lib/services/admin.service'
import { updateReportStatus } from '@/lib/repositories/admin'
import { revalidatePath } from 'next/cache'

// ---------------------------------------------------------
// AUTH HELPER
// ---------------------------------------------------------

async function getSuperadminActor() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'superadmin') throw new Error('Forbidden')

  return user
}

// ---------------------------------------------------------
// SYSTEM CONFIG ACTIONS
// ---------------------------------------------------------

export async function updateConfigAction(formData) {
  try {
    const actor = await getSuperadminActor()
    const key   = formData.get('key')
    const value = formData.get('value')
    if (!key) return { error: 'key is required' }
    await updateSystemConfig(actor.id, key, String(value))
    revalidatePath('/superadmin/config')
    return { success: true, key, value }
  } catch (err) {
    return { error: err.message }
  }
}

// ---------------------------------------------------------
// ADMIN ROSTER ACTIONS
// ---------------------------------------------------------

export async function promoteToAdminAction(formData) {
  try {
    const actor  = await getSuperadminActor()
    const userId = formData.get('userId')
    await promoteToAdmin(actor.id, userId)
    revalidatePath('/superadmin/admins')
    return { success: true }
  } catch (err) {
    return { error: err.message }
  }
}

export async function revokeAdminAction(formData) {
  try {
    const actor  = await getSuperadminActor()
    const userId = formData.get('userId')
    await revokeAdmin(actor.id, userId)
    revalidatePath('/superadmin/admins')
    return { success: true }
  } catch (err) {
    return { error: err.message }
  }
}

// ---------------------------------------------------------
// REPORTS ACTIONS
// ---------------------------------------------------------

export async function resolveReportAction(formData) {
  try {
    const actor    = await getSuperadminActor()
    const reportId = formData.get('reportId')
    const action   = formData.get('action') // 'resolved' | 'dismissed'
    await updateReportStatus(reportId, action, actor.id)
    revalidatePath('/superadmin/reports')
    return { success: true }
  } catch (err) {
    return { error: err.message }
  }
}
