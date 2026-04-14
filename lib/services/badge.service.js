// ─────────────────────────────────────────────────────────────────────────────
// IRONQUEST — Badge Service
// Evaluates all badge award conditions and issues new badges.
// Only call from the gamification pipeline (processSessionCompletion).
// ─────────────────────────────────────────────────────────────────────────────
import { createClient } from '@/lib/supabase/server'
import { BADGE_SLUGS } from '@/lib/utils/constants'

/**
 * Checks all badge conditions for a user and awards any newly earned badges.
 * Returns the list of badges earned in this check.
 *
 * @param {string}  userId
 * @param {Object}  profile       - Current profile row (rank_tier, streak_days, total_xp)
 * @param {number}  sessionCount  - Total completed sessions
 * @param {number}  prCount       - Total PR records
 * @returns {Promise<Array<{ slug: string, name: string }>>}
 */
export async function checkAndAwardBadges(userId, profile, sessionCount, prCount) {
  const supabase = await createClient()

  // Fetch already-earned badge slugs
  const { data: existing } = await supabase
    .from('user_badges')
    .select('badge_definitions(slug)')
    .eq('user_id', userId)
  const have = new Set((existing ?? []).map(b => b.badge_definitions?.slug).filter(Boolean))

  // Fetch the badge definition catalogue
  const { data: allBadges } = await supabase.from('badge_definitions').select('id, slug, name')
  const badgeMap = Object.fromEntries((allBadges ?? []).map(b => [b.slug, b]))

  const tier = profile?.rank_tier ?? 'bronze'
  const streak = profile?.streak_days ?? 0

  const candidates = [
    { slug: BADGE_SLUGS.FIRST_WORKOUT,  cond: sessionCount >= 1   },
    { slug: BADGE_SLUGS.SESSIONS_50,    cond: sessionCount >= 50  },
    { slug: BADGE_SLUGS.SESSIONS_100,   cond: sessionCount >= 100 },
    { slug: BADGE_SLUGS.FIRST_PR,       cond: prCount >= 1        },
    { slug: BADGE_SLUGS.PR_10,          cond: prCount >= 10       },
    { slug: BADGE_SLUGS.STREAK_7,       cond: streak >= 7         },
    { slug: BADGE_SLUGS.STREAK_30,      cond: streak >= 30        },
    { slug: BADGE_SLUGS.RANK_SILVER,    cond: ['silver','gold','platinum','diamond','legend'].includes(tier) },
    { slug: BADGE_SLUGS.RANK_GOLD,      cond: ['gold','platinum','diamond','legend'].includes(tier) },
    { slug: BADGE_SLUGS.RANK_PLATINUM,  cond: ['platinum','diamond','legend'].includes(tier) },
    { slug: BADGE_SLUGS.RANK_DIAMOND,   cond: ['diamond','legend'].includes(tier) },
    { slug: BADGE_SLUGS.RANK_LEGEND,    cond: tier === 'legend' },
  ]

  const earned = []

  for (const { slug, cond } of candidates) {
    if (!cond || have.has(slug) || !badgeMap[slug]) continue
    const { error } = await supabase.from('user_badges').insert({
      user_id:   userId,
      badge_id:  badgeMap[slug].id,
      earned_at: new Date().toISOString(),
    })
    if (!error) earned.push({ slug, name: badgeMap[slug].name })
  }

  return earned
}

/**
 * Returns all badge definitions with earned status for a given user.
 * Used to render the badge showcase on the profile page.
 *
 * @param {string} userId
 */
export async function getUserBadgesWithStatus(userId) {
  const supabase = await createClient()

  const [{ data: allBadges }, { data: earnedBadges }] = await Promise.all([
    supabase.from('badge_definitions').select('*').order('sort_order'),
    supabase.from('user_badges').select('badge_id, earned_at').eq('user_id', userId),
  ])

  const earnedMap = Object.fromEntries((earnedBadges ?? []).map(b => [b.badge_id, b.earned_at]))

  return (allBadges ?? []).map(b => ({
    ...b,
    earned:    !!earnedMap[b.id],
    earned_at: earnedMap[b.id] ?? null,
  }))
}
