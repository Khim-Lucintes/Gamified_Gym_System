'use server'

import { createClient } from '@/lib/supabase/server'
import { updateOnboarding } from '@/lib/repositories/user'
import { calculateBMI, calculateTDEE, getCalorieTarget, getMacros } from '@/lib/utils/constants'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function submitOnboardingAction(prevState, formData) {
  const supabase = await createClient()
  const { data: { user }, error: authErr } = await supabase.auth.getUser()

  if (authErr || !user) return { error: 'Not authenticated. Please log in again.' }

  // ── Extract fields ────────────────────────────────────────────────────────
  const username   = formData.get('username')?.trim()
  const bodyGoal   = formData.get('bodyGoal')
  const heightCm   = parseFloat(formData.get('heightCm') ?? '0')
  const weightKg   = parseFloat(formData.get('weightKg') ?? '0')
  const unitSystem = formData.get('unitSystem') ?? 'metric'
  const focusAreas = formData.getAll('focusAreas')

  // ── Validate ──────────────────────────────────────────────────────────────
  if (!username || username.length < 3) return { error: 'Username must be at least 3 characters.' }
  if (!/^\w+$/.test(username))          return { error: 'Username can only contain letters, numbers, and underscores.' }
  if (!bodyGoal)                         return { error: 'Please select a primary goal.' }
  if (!focusAreas || focusAreas.length === 0) return { error: 'Please select at least one focus area.' }

  // ── Check username uniqueness ─────────────────────────────────────────────
  const { count } = await supabase
    .from('profiles').select('id', { count: 'exact', head: true })
    .eq('username', username).neq('id', user.id)
  if (count && count > 0) return { error: 'That username is already taken. Please choose another.' }

  // ── Compute derived metrics ───────────────────────────────────────────────
  const bmi         = (heightCm > 0 && weightKg > 0) ? calculateBMI(weightKg, heightCm) : null
  const tdee        = (heightCm > 0 && weightKg > 0) ? calculateTDEE(weightKg, heightCm) : null
  const kcalTarget  = tdee ? getCalorieTarget(tdee, bodyGoal) : null
  const macros      = kcalTarget ? getMacros(kcalTarget) : null

  // ── Update profile ────────────────────────────────────────────────────────
  try {
    await updateOnboarding(user.id, {
      username,
      body_goal:       bodyGoal,
      onboarding_done: true,
      updated_at:      new Date().toISOString(),
    })

    // ── Upsert focus areas ──────────────────────────────────────────────────
    await supabase.from('profile_focuses').delete().eq('user_id', user.id)
    if (focusAreas.length > 0) {
      await supabase.from('profile_focuses').insert(
        focusAreas.map(f => ({ user_id: user.id, focus: f }))
      )
    }

    // ── Award first-login badge check is handled post-first workout ─────────
    revalidatePath('/', 'layout')
  } catch (err) {
    console.error('[submitOnboardingAction]', err.message)
    return { error: err.message }
  }

  redirect('/dashboard')
}
