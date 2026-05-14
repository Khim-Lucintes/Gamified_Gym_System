// ─────────────────────────────────────────────────────────────────────────────
// IRONQUEST — Gamification Service
// Orchestrates all XP awards, badge checks, rank updates, and streak updates
// for a completed session. This is the primary gamification pipeline.
// ─────────────────────────────────────────────────────────────────────────────
import { awardXP } from '@/lib/repositories/workout'
import { XP_AWARDS, BADGE_SLUGS, isGoldPlus, isWeekend, RANK_THRESHOLDS } from '@/lib/utils/constants'

/**
 * Main pipeline called after a workout session is completed.
 * @param {string}  userId
 * @param {string}  sessionId
 * @param {Object}  supabase   — Server Supabase client (passed in to avoid re-init)
 * @returns {Promise<Object>}  Summary for the session completion modal
 */
export async function processSessionCompletion(userId, sessionId, supabase) {
  // ── 1. Gather data ────────────────────────────────────────────────────────
  const [{ data: profile }, { data: sets }, { data: session }] = await Promise.all([
    supabase.from('profiles').select('total_xp, rank_tier, rank_sub, streak_days, last_active_date').eq('id', userId).single(),
    supabase.from('session_sets').select('*').eq('session_id', sessionId),
    supabase.from('workout_sessions').select('*, workouts(xp_reward)').eq('id', sessionId).single(),
  ])

  if (!profile || !session) throw new Error('Data not found for gamification pipeline')

  // ── 2. Load system config ─────────────────────────────────────────────────
  const { data: configRows } = await supabase.from('system_config').select('key, value')
  const config = Object.fromEntries((configRows ?? []).map(r => [r.key, r.value]))
  const multipliersActive = config.xp_multipliers_active !== 'false'

  // ── 3. Calculate XP multiplier ────────────────────────────────────────────
  let multiplier = 1.0
  if (multipliersActive) {
    if (isGoldPlus(profile.rank_tier) && config.gold_plus_multiplier !== 'false') {
      multiplier *= parseFloat(config.gold_plus_multiplier ?? '1.2')
    }
    if (isWeekend() && config.weekend_multiplier !== 'false') {
      multiplier *= parseFloat(config.weekend_multiplier ?? '1.1')
    }
    if (config.challenge_week_multiplier_active === 'true') {
      multiplier *= parseFloat(config.challenge_week_multiplier ?? '1.5')
    }
  }
  multiplier = Math.round(multiplier * 100) / 100

  // ── 4. Build XP breakdown ─────────────────────────────────────────────────
  const prSets = (sets ?? []).filter(s => s.is_pr)
  const xpBreakdown = {
    workout_complete:  session.workouts?.xp_reward ?? XP_AWARDS.WORKOUT_COMPLETE,
    personal_records:  prSets.length * XP_AWARDS.PERSONAL_RECORD,
    set_bonus:         (sets?.length ?? 0) * XP_AWARDS.SET_LOGGED,
  }
  const totalXP = Math.round(Object.values(xpBreakdown).reduce((a,b) => a+b, 0) * multiplier)

  // ── 5. Award XP (atomic RPC) ──────────────────────────────────────────────
  const oldTier = profile.rank_tier
  const { data: xpResult, error: xpErr } = await supabase.rpc('fn_award_xp', {
    p_user_id:    userId,
    p_amount:     totalXP,
    p_reason:     'workout_complete',
    p_multiplier: multiplier,
    p_session_id: sessionId,
  })
  if (xpErr) throw new Error(`XP award failed: ${xpErr.message}`)

  // ── 6. Refresh profile post-XP ───────────────────────────────────────────
  const { data: updatedProfile } = await supabase
    .from('profiles').select('total_xp, rank_tier, rank_sub, streak_days').eq('id', userId).single()

  const newTier    = updatedProfile?.rank_tier
  const rankChanged = newTier !== oldTier

  // ── 7. Update streak ─────────────────────────────────────────────────────
  const streakResult = await updateStreak(userId, profile, supabase)

  // ── 8. Handle streak XP bonuses ──────────────────────────────────────────
  if (streakResult.milestoneReached === 7) {
    await supabase.rpc('fn_award_xp', { p_user_id: userId, p_amount: XP_AWARDS.STREAK_7D,  p_reason: 'streak_7d',  p_multiplier: 1.0, p_session_id: null })
    xpBreakdown.streak_bonus = XP_AWARDS.STREAK_7D
  }
  if (streakResult.milestoneReached === 30) {
    await supabase.rpc('fn_award_xp', { p_user_id: userId, p_amount: XP_AWARDS.STREAK_30D, p_reason: 'streak_30d', p_multiplier: 1.0, p_session_id: null })
    xpBreakdown.streak_bonus = XP_AWARDS.STREAK_30D
  }

  // ── 9. Badge checks ──────────────────────────────────────────────────────
  const badgesEarned = await checkAndAwardBadges(userId, updatedProfile, sets, supabase)

  // ── 10. Update challenge progress ────────────────────────────────────────
  await updateChallengeProgress(userId, prSets, sets, supabase)

  // ── 11. Update social feed ────────────────────────────────────────────────
  await supabase.from('xp_events').update({ session_id: sessionId }).eq('session_id', sessionId)

  // ── 12. Send Notifications ────────────────────────────────────────────────
  try {
    const { notifyBadgeEarned, notifyLevelUp, notifyChallengeComplete } = await import('@/lib/services/notification.service')
    
    // Badge notifications
    for (const badge of badgesEarned) {
      await notifyBadgeEarned(userId, badge.name)
    }

    // Rank up notification
    if (rankChanged) {
      await notifyLevelUp(userId, `${newTier} ${updatedProfile?.rank_sub}`)
    }
  } catch (notifyErr) {
    console.warn('[Gamification] Notification check failed (likely table missing):', notifyErr.message)
  }

  // ── Return summary for modal ──────────────────────────────────────────────
  return {
    xpBreakdown,
    totalXP,
    multiplier,
    prsHit: prSets.map(s => ({ exercise: s.exercise_name, weightKg: s.weight_kg, reps: s.reps })),
    streakDays: updatedProfile?.streak_days ?? 0,
    rankChanged,
    oldRank: `${oldTier} ${profile.rank_sub}`,
    newRank: `${newTier} ${updatedProfile?.rank_sub}`,
    badgesEarned,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

async function updateStreak(userId, profile, supabase) {
  const today = new Date().toISOString().slice(0, 10)
  const lastActive = profile.last_active_date?.slice?.(0, 10)
  const isConsecutive = lastActive
    ? (new Date(today) - new Date(lastActive)) / 86400000 <= 1
    : false

  let newStreak = isConsecutive ? ((profile.streak_days ?? 0) + 1) : 1
  let milestoneReached = null

  if (newStreak === 7)  milestoneReached = 7
  if (newStreak === 30) milestoneReached = 30

  await supabase.from('profiles').update({
    streak_days: newStreak,
    last_active_date: today,
    updated_at: new Date().toISOString(),
  }).eq('id', userId)

  return { newStreak, milestoneReached }
}

async function checkAndAwardBadges(userId, profile, sets, supabase) {
  const earned = []
  const totalXP  = profile?.total_xp ?? 0
  const streakDays = profile?.streak_days ?? 0

  // Fetch existing badge slugs
  const { data: existingBadges } = await supabase
    .from('user_badges')
    .select('badge_definitions(slug)')
    .eq('user_id', userId)
  const have = new Set((existingBadges ?? []).map(b => b.badge_definitions?.slug))

  // Fetch badge_definitions IDs
  const { data: allBadges } = await supabase.from('badge_definitions').select('id, slug, name')
  const badgeMap = Object.fromEntries((allBadges ?? []).map(b => [b.slug, b]))

  // Session count
  const { count: sessionCount } = await supabase
    .from('workout_sessions').select('id', { count: 'exact', head: true })
    .eq('user_id', userId).not('completed_at', 'is', null)
  // PR count
  const { count: prCount } = await supabase
    .from('personal_records').select('id', { count: 'exact', head: true }).eq('user_id', userId)

  const candidates = [
    { slug: BADGE_SLUGS.FIRST_WORKOUT,  cond: sessionCount >= 1   },
    { slug: BADGE_SLUGS.SESSIONS_50,    cond: sessionCount >= 50  },
    { slug: BADGE_SLUGS.SESSIONS_100,   cond: sessionCount >= 100 },
    { slug: BADGE_SLUGS.FIRST_PR,       cond: prCount >= 1        },
    { slug: BADGE_SLUGS.PR_10,          cond: prCount >= 10       },
    { slug: BADGE_SLUGS.STREAK_7,       cond: streakDays >= 7     },
    { slug: BADGE_SLUGS.STREAK_30,      cond: streakDays >= 30    },
    { slug: BADGE_SLUGS.RANK_SILVER,    cond: ['silver','gold','platinum','diamond','legend'].includes(profile?.rank_tier) },
    { slug: BADGE_SLUGS.RANK_GOLD,      cond: ['gold','platinum','diamond','legend'].includes(profile?.rank_tier) },
    { slug: BADGE_SLUGS.RANK_PLATINUM,  cond: ['platinum','diamond','legend'].includes(profile?.rank_tier) },
    { slug: BADGE_SLUGS.RANK_DIAMOND,   cond: ['diamond','legend'].includes(profile?.rank_tier) },
    { slug: BADGE_SLUGS.RANK_LEGEND,    cond: profile?.rank_tier === 'legend' },
  ]

  for (const { slug, cond } of candidates) {
    if (cond && !have.has(slug) && badgeMap[slug]) {
      const { error } = await supabase.from('user_badges').insert({
        user_id: userId, badge_id: badgeMap[slug].id, earned_at: new Date().toISOString()
      })
      if (!error) earned.push({ slug, name: badgeMap[slug].name })
    }
  }

  return earned
}

async function updateChallengeProgress(userId, prSets, allSets, supabase) {
  // Fetch active (non-completed) challenge entries for this user.
  // goal_type + goal_value are now real columns on the challenges table.
  const { data: entries } = await supabase
    .from('challenge_entries')
    .select('id, challenge_id, progress, challenges(goal_type, goal_value, title, xp_reward)')
    .eq('user_id', userId)
    .eq('completed', false)

  if (!entries?.length) return

  for (const entry of entries) {
    const ch = entry.challenges
    if (!ch) continue

    // Calculate how much this session contributes toward the goal
    let progressValue = 0
    if (ch.goal_type === 'sessions') progressValue = 1
    if (ch.goal_type === 'prs')      progressValue = prSets.length
    if (ch.goal_type === 'volume')   progressValue = allSets.reduce((sum, s) => sum + ((s.weight_kg ?? 0) * (s.reps ?? 0)), 0)
    if (ch.goal_type === 'sets')     progressValue = allSets.length

    if (progressValue === 0 && ch.goal_type !== 'sessions') continue

    const current   = entry.progress?.value ?? 0
    const newValue  = current + progressValue
    const goal      = ch.goal_value ?? 1
    const pct       = Math.min(100, Math.round((newValue / goal) * 100))
    const completed = newValue >= goal

    await supabase.from('challenge_entries').update({
      progress:     { value: newValue, percent: pct },
      completed,
      completed_at: completed ? new Date().toISOString() : null,
      updated_at:   new Date().toISOString(),
    }).eq('id', entry.id)

    // Award XP + fire notification when the goal is first reached
    if (completed && ch.xp_reward) {
      await supabase.rpc('fn_award_xp', {
        p_user_id:    userId,
        p_amount:     ch.xp_reward,
        p_reason:     'challenge_complete',
        p_multiplier: 1.0,
        p_session_id: null,
      })
      try {
        const { notifyChallengeComplete } = await import('@/lib/services/notification.service')
        await notifyChallengeComplete(userId, ch.title ?? 'Challenge', ch.xp_reward)
      } catch {}
    }
  }
}
