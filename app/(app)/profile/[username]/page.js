import { createClient } from '@/lib/supabase/server'
import { getRankColor, RANK_THRESHOLDS, BODY_GOAL_LABELS, FOCUS_LABELS } from '@/lib/utils/constants'
import { formatXP, formatVolume, formatDateLong, getInitials, avatarColor } from '@/lib/utils/formatters'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export async function generateMetadata({ params }) {
  return { title: `@${params.username} — IronQuest` }
}

export default async function ProfilePage({ params }) {
  const { username } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch target user
  const { data: profile, error } = await supabase
    .from('profiles')
    .select(`
      id, username, rank_tier, rank_sub, total_xp, streak_days,
      body_goal, height_cm, weight_kg, bmi, created_at,
      profile_focuses ( focus ),
      user_badges (
        id, earned_at,
        badge_definitions ( slug, name )
      )
    `)
    .eq('username', username)
    .single()

  if (error || !profile) notFound()

  // Session stats
  const { count: sessionCount } = await supabase
    .from('workout_sessions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', profile.id)
    .not('completed_at', 'is', null)

  const { data: prList } = await supabase
    .from('personal_records')
    .select('exercise_name, weight_kg, reps, achieved_at')
    .eq('user_id', profile.id)
    .order('achieved_at', { ascending: false })
    .limit(6)

  // Follow state
  let followState = 'self'
  if (user && user.id !== profile.id) {
    const [a2b, b2a] = await Promise.all([
      supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('follower_id', user.id).eq('following_id', profile.id),
      supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('follower_id', profile.id).eq('following_id', user.id),
    ])
    const isFollowing = (a2b.count ?? 0) > 0
    const isFollower  = (b2a.count ?? 0) > 0
    followState = isFollowing && isFollower ? 'friends' : isFollowing ? 'following' : isFollower ? 'follower' : 'none'
  }

  // Follower counts
  const [{ count: followerCount }, { count: followingCount }] = await Promise.all([
    supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', profile.id),
    supabase.from('follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', profile.id),
  ])

  const rankColor = getRankColor(profile.rank_tier)
  const thresh    = RANK_THRESHOLDS[profile.rank_tier]
  const xpInTier  = Math.max(0, (profile.total_xp ?? 0) - thresh.min)
  const pct       = Math.min(100, Math.round((xpInTier / (thresh.max - thresh.min)) * 100))
  const bg        = avatarColor(profile.username)
  const initials  = getInitials(profile.username)
  const focuses   = (profile.profile_focuses ?? []).map(f => f.focus)

  const FOLLOW_BTN = {
    self:      null,
    none:      { label: '+ Follow', style: 'iq-btn-primary', action: 'follow' },
    following: { label: '✓ Following', style: 'iq-btn-ghost', action: 'unfollow' },
    follower:  { label: '+ Follow Back', style: 'iq-btn-primary', action: 'follow' },
    friends:   { label: '❤️ Friends', style: 'iq-btn-ghost', action: 'unfollow' },
  }
  const followBtn = FOLLOW_BTN[followState]

  const BADGE_EMOJIS = {
    first_workout: '⚡', streak_7: '🔥', streak_30: '🔥🔥', first_pr: '💥', pr_10: '🏅',
    sessions_50: '⭐', sessions_100: '🌟', rank_silver: '🥈', rank_gold: '🥇',
    rank_platinum: '💎', rank_diamond: '🔷', rank_legend: '👑',
    challenge_first: '🎯', challenge_boss: '💀', volume_100k: '🏋️',
  }

  return (
    <div className="iq-page iq-animate-in">
      {/* ── Profile header ── */}
      <div className="iq-card" style={{ marginBottom: 24, background: `linear-gradient(135deg, var(--iq-bg-card2) 0%, var(--iq-bg-card) 100%)`, border: `1px solid ${rankColor}30` }}>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div className="iq-avatar iq-avatar-xl" style={{ background: bg, color: '#0f172a', fontWeight: 900, border: `4px solid ${rankColor}`, boxShadow: `0 0 24px ${rankColor}50` }}>
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
              <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--iq-text-primary)' }}>@{profile.username}</h1>
              <span className={`iq-badge iq-badge-${profile.rank_tier}`} style={{ textTransform: 'capitalize' }}>
                {thresh.emoji} {profile.rank_tier} {profile.rank_sub}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 24, marginBottom: 16, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 14, color: 'var(--iq-text-secondary)' }}>
                <strong style={{ color: 'var(--iq-text-primary)' }}>{followerCount ?? 0}</strong> followers
              </span>
              <span style={{ fontSize: 14, color: 'var(--iq-text-secondary)' }}>
                <strong style={{ color: 'var(--iq-text-primary)' }}>{followingCount ?? 0}</strong> following
              </span>
              <span style={{ fontSize: 14, color: 'var(--iq-text-secondary)' }}>
                Joined <strong style={{ color: 'var(--iq-text-primary)' }}>{formatDateLong(profile.created_at)}</strong>
              </span>
            </div>
            {/* XP bar */}
            <div style={{ maxWidth: 360 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                <span style={{ color: 'var(--iq-text-muted)' }}>XP Progress</span>
                <span style={{ color: 'var(--iq-gold)', fontWeight: 700 }}>{formatXP(profile.total_xp ?? 0)} XP</span>
              </div>
              <div className="iq-xp-bar-track">
                <div className="iq-xp-bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
          {/* Follow button */}
          {followBtn && (
            <form action={`/api/follow`} method="POST">
              <input type="hidden" name="targetUserId" value={profile.id} />
              <input type="hidden" name="action" value={followBtn.action} />
              <button type="submit" className={`iq-btn ${followBtn.style}`}>
                {followBtn.label}
              </button>
            </form>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 24 }}>
        {/* ── Stats ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <div className="iq-stat">
              <div className="iq-stat-label">Workouts</div>
              <div className="iq-stat-value">{sessionCount ?? 0}</div>
              <div className="iq-stat-sub">Completed</div>
            </div>
            <div className="iq-stat">
              <div className="iq-stat-label">Streak</div>
              <div className="iq-stat-value" style={{ color: 'var(--iq-orange)' }}>{profile.streak_days ?? 0} 🔥</div>
              <div className="iq-stat-sub">Day streak</div>
            </div>
            <div className="iq-stat">
              <div className="iq-stat-label">Total XP</div>
              <div className="iq-stat-value" style={{ color: 'var(--iq-gold)' }}>{formatXP(profile.total_xp ?? 0)}</div>
              <div className="iq-stat-sub">All-time</div>
            </div>
          </div>

          {/* Body metrics */}
          {(profile.height_cm || profile.weight_kg) && (
            <div className="iq-card iq-card-sm">
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--iq-text-secondary)' }}>📊 Body Metrics</h3>
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                {profile.height_cm && <div><div style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>Height</div><div style={{ fontWeight: 700 }}>{profile.height_cm} cm</div></div>}
                {profile.weight_kg && <div><div style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>Weight</div><div style={{ fontWeight: 700 }}>{profile.weight_kg} kg</div></div>}
                {profile.bmi && <div><div style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>BMI</div><div style={{ fontWeight: 700 }}>{profile.bmi}</div></div>}
                {profile.body_goal && <div><div style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>Goal</div><div style={{ fontWeight: 700, color: 'var(--iq-gold)' }}>{BODY_GOAL_LABELS[profile.body_goal] ?? profile.body_goal}</div></div>}
              </div>
            </div>
          )}

          {/* Focuses */}
          {focuses.length > 0 && (
            <div className="iq-card iq-card-sm">
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--iq-text-secondary)' }}>🎯 Training Focuses</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {focuses.map(f => (
                  <span key={f} style={{ padding: '4px 12px', background: 'var(--iq-bg-input)', color: 'var(--iq-text-secondary)', border: '1px solid var(--iq-border-subtle)', borderRadius: 999, fontSize: 13, fontWeight: 500 }}>
                    {FOCUS_LABELS[f] ?? f}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right: Badges + PRs ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Badges */}
          <div className="iq-card">
            <h3 className="iq-section-title">🏅 Badges ({profile.user_badges?.length ?? 0})</h3>
            {profile.user_badges?.length === 0 ? (
              <div className="iq-empty" style={{ padding: '20px 0' }}>No badges yet. Start training!</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: 12 }}>
                {(profile.user_badges ?? []).map(b => (
                  <div key={b.id} style={{ textAlign: 'center', padding: 10, background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius)', border: '1px solid var(--iq-border-subtle)' }}>
                    <div style={{ fontSize: 28, marginBottom: 4 }}>{BADGE_EMOJIS[b.badge_definitions?.slug] ?? '🏅'}</div>
                    <div style={{ fontSize: 11, color: 'var(--iq-text-secondary)', fontWeight: 500, lineHeight: 1.3 }}>{b.badge_definitions?.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Personal Records */}
          <div className="iq-card">
            <h3 className="iq-section-title">💥 Personal Records</h3>
            {!prList || prList.length === 0 ? (
              <div className="iq-empty" style={{ padding: '20px 0' }}>No PRs recorded yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {prList.map((pr, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius-sm)', border: '1px solid var(--iq-border-subtle)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--iq-text-primary)' }}>{pr.exercise_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--iq-text-muted)' }}>{pr.weight_kg} kg × {pr.reps} reps</div>
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--iq-gold)', fontWeight: 600 }}>🏆 PR</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
