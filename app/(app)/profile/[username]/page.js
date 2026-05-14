import { createClient } from '@/lib/supabase/server'
import { getRankColor, RANK_THRESHOLDS, BODY_GOAL_LABELS, FOCUS_LABELS } from '@/lib/utils/constants'
import { formatXP, formatDateLong, formatDuration, timeAgo, getInitials, avatarColor } from '@/lib/utils/formatters'
import { getRecentSessions } from '@/lib/repositories/social'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import FollowButton from '@/components/social/FollowButton'

export async function generateMetadata({ params }) {
  const { username } = await params
  return { title: `@${username} — IronQuest` }
}

// ── Rank badge pill ──────────────────────────────────────────────────────────
function RankBadge({ tier, sub }) {
  const color  = getRankColor(tier)
  const thresh = RANK_THRESHOLDS[tier] ?? {}
  return (
    <span style={{
      background: `${color}18`, color,
      border: `1px solid ${color}45`,
      padding: '4px 12px', borderRadius: 99,
      fontSize: 12, fontWeight: 800,
      textTransform: 'uppercase', letterSpacing: '0.06em',
      display: 'inline-flex', alignItems: 'center', gap: 5,
    }}>
      {thresh.emoji} {tier} {sub}
    </span>
  )
}

// ── Stat chip ────────────────────────────────────────────────────────────────
function StatChip({ icon, value, label, color }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.09)',
      borderRadius: 12, padding: '14px 10px',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', gap: 4,
    }}>
      <span style={{ fontSize: 18 }}>{icon}</span>
      <div style={{ fontSize: 22, fontWeight: 900, color: color ?? '#f3f4f6' }}>{value}</div>
      <div style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</div>
    </div>
  )
}

// ── Section card ─────────────────────────────────────────────────────────────
function SectionCard({ title, children, extra }) {
  return (
    <div style={{
      background: '#111827',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 16, overflow: 'hidden',
    }}>
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
          {title}
        </h2>
        {extra}
      </div>
      <div>{children}</div>
    </div>
  )
}

// ── XP reason display ────────────────────────────────────────────────────────
const XP_REASON_LABELS = {
  workout_complete:  { label: 'Completed a workout',   icon: '🏋️' },
  personal_record:   { label: 'Set a Personal Record', icon: '💥' },
  streak_7d:         { label: '7-Day Streak Bonus',    icon: '🔥' },
  streak_30d:        { label: '30-Day Streak Bonus',   icon: '🔥🔥' },
  challenge_complete:{ label: 'Completed a Challenge', icon: '🏆' },
  rank_up_bonus:     { label: 'Ranked Up!',            icon: '⬆️' },
  set_logged:        { label: 'Sets logged',            icon: '✅' },
}

export default async function ProfilePage({ params }) {
  const { username } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // ── Fetch target profile ──────────────────────────────────────────────────
  const { data: profile, error } = await supabase
    .from('profiles')
    .select(`
      id, username, rank_tier, rank_sub, total_xp, streak_days,
      body_goal, height_cm, weight_kg, bmi, created_at, is_public,
      profile_focuses ( focus ),
      user_badges (
        id, earned_at,
        badge_definitions ( slug, name )
      )
    `)
    .eq('username', username)
    .single()

  if (error || !profile) notFound()

  // ── Parallel data fetches ─────────────────────────────────────────────────
  const [
    { count: sessionCount },
    { data: prList },
    { count: followerCount },
    { count: followingCount },
    recentSessions,
  ] = await Promise.all([
    supabase.from('workout_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', profile.id)
      .not('completed_at', 'is', null),
    supabase.from('personal_records')
      .select('exercise_name, weight_kg, reps, achieved_at')
      .eq('user_id', profile.id)
      .order('achieved_at', { ascending: false })
      .limit(6),
    supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', profile.id),
    supabase.from('follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', profile.id),
    getRecentSessions(profile.id, 5).catch(() => []),
  ])

  // ── Follow state ──────────────────────────────────────────────────────────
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

  // ── Derived display values ────────────────────────────────────────────────
  const rankColor = getRankColor(profile.rank_tier)
  const thresh    = RANK_THRESHOLDS[profile.rank_tier] ?? { min: 0, max: 1000 }
  const xpInTier  = Math.max(0, (profile.total_xp ?? 0) - thresh.min)
  const pct       = Math.min(100, Math.round((xpInTier / Math.max(1, thresh.max - thresh.min)) * 100))
  const bg        = avatarColor(profile.username)
  const initials  = getInitials(profile.username)
  const focuses   = (profile.profile_focuses ?? []).map(f => f.focus)

  const BADGE_EMOJIS = {
    first_workout: '⚡', streak_7: '🔥', streak_30: '🔥🔥', first_pr: '💥', pr_10: '🏅',
    sessions_50: '⭐', sessions_100: '🌟', rank_silver: '🥈', rank_gold: '🥇',
    rank_platinum: '💎', rank_diamond: '🔷', rank_legend: '👑',
    challenge_first: '🎯', challenge_boss: '💀', volume_100k: '🏋️',
  }

  return (
    <div style={{ animation: 'fadeIn 0.4s ease', paddingBottom: 60 }}>
      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(6px) } to { opacity:1; transform:none } }`}</style>

      {/* ── Hero Card ──────────────────────────────────────────────────────── */}
      <div style={{
        background: `linear-gradient(135deg, #111827 0%, ${rankColor}18 100%)`,
        border: `1px solid ${rankColor}30`,
        borderRadius: 20, padding: '32px 28px',
        marginBottom: 24, position: 'relative', overflow: 'hidden',
      }}>
        {/* Glow */}
        <div style={{
          position: 'absolute', top: -60, right: -60, width: 200, height: 200,
          background: `radial-gradient(circle, ${rankColor}25 0%, transparent 70%)`,
          pointerEvents: 'none',
        }} />

        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          {/* Avatar */}
          <div style={{
            width: 96, height: 96, borderRadius: '50%',
            background: bg, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, fontWeight: 900, color: '#111',
            boxShadow: `0 0 0 4px ${rankColor}50, 0 0 24px ${rankColor}30`,
          }}>
            {initials}
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <h1 style={{ fontSize: 26, fontWeight: 900, color: '#f3f4f6', margin: 0 }}>
                @{profile.username}
              </h1>
              <RankBadge tier={profile.rank_tier} sub={profile.rank_sub} />
            </div>

            {/* Follower links */}
            <div style={{ display: 'flex', gap: 20, marginBottom: 16, flexWrap: 'wrap' }}>
              <Link href={`/profile/${username}/followers`} style={{
                color: '#9ca3af', fontWeight: 600, fontSize: 13,
                textDecoration: 'none', transition: 'color 0.15s',
              }}>
                <strong style={{ color: '#f3f4f6', fontSize: 15 }}>{followerCount ?? 0}</strong> followers
              </Link>
              <Link href={`/profile/${username}/following`} style={{
                color: '#9ca3af', fontWeight: 600, fontSize: 13,
                textDecoration: 'none', transition: 'color 0.15s',
              }}>
                <strong style={{ color: '#f3f4f6', fontSize: 15 }}>{followingCount ?? 0}</strong> following
              </Link>
              <span style={{ color: '#6b7280', fontSize: 13 }}>
                Joined {formatDateLong(profile.created_at)}
              </span>
            </div>

            {/* XP Progress bar */}
            <div style={{ maxWidth: 380 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  XP Progress
                </span>
                <span style={{ fontSize: 13, fontWeight: 900, color: '#f59e0b' }}>
                  {formatXP(profile.total_xp ?? 0)} XP
                </span>
              </div>
              <div style={{ height: 8, background: 'rgba(255,255,255,0.1)', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', width: `${pct}%`,
                  background: `linear-gradient(90deg, ${rankColor}, ${rankColor}aa)`,
                  borderRadius: 99, transition: 'width 1s ease',
                }} />
              </div>
            </div>
          </div>

          {/* Follow Button */}
          {user && (
            <div style={{ flexShrink: 0, paddingTop: 4 }}>
              <FollowButton targetUserId={profile.id} initialState={followState} />
            </div>
          )}
        </div>
      </div>

      {/* ── Quick Stats ──────────────────────────────────────────────────────── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 12, marginBottom: 24,
      }}>
        <StatChip icon="🏋️" value={sessionCount ?? 0} label="Workouts" />
        <StatChip icon="🔥" value={profile.streak_days ?? 0} label="Day Streak" color="#f97316" />
        <StatChip icon="💥" value={prList?.length ?? 0} label="PRs" color="#f59e0b" />
      </div>

      {/* ── Main Grid ────────────────────────────────────────────────────────── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 20,
      }}>

        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Recent Activity */}
          <SectionCard
            title="Recent Workouts"
            extra={recentSessions.length > 0 && (
              <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>
                Last {recentSessions.length} sessions
              </span>
            )}
          >
            {recentSessions.length === 0 ? (
              <div style={{ padding: '28px 20px', textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
                No completed workouts yet.
              </div>
            ) : (
              recentSessions.map((s, i) => (
                <div key={s.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '14px 20px',
                  borderBottom: i < recentSessions.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
                }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#f3f4f6' }}>
                      {s.workouts?.title ?? 'Open Workout'}
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                      {timeAgo(s.completed_at)}
                      {s.duration_sec ? ` · ${formatDuration(s.duration_sec)}` : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#f59e0b' }}>+{s.xp_earned ?? 0}</div>
                    <div style={{ fontSize: 10, color: '#6b7280', fontWeight: 700 }}>XP</div>
                  </div>
                </div>
              ))
            )}
          </SectionCard>

          {/* Body Metrics */}
          {(profile.height_cm || profile.weight_kg) && (
            <SectionCard title="Body Metrics">
              <div style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', gap: 24 }}>
                {profile.height_cm && (
                  <div>
                    <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>📏 Height</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#f3f4f6' }}>{profile.height_cm} cm</div>
                  </div>
                )}
                {profile.weight_kg && (
                  <div>
                    <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>⚖️ Weight</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#f3f4f6' }}>{profile.weight_kg} kg</div>
                  </div>
                )}
                {profile.bmi && (
                  <div>
                    <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>📊 BMI</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#f3f4f6' }}>{profile.bmi}</div>
                  </div>
                )}
                {profile.body_goal && (
                  <div>
                    <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>🎯 Goal</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#f59e0b' }}>
                      {BODY_GOAL_LABELS[profile.body_goal] ?? profile.body_goal}
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>
          )}

          {/* Training Focuses */}
          {focuses.length > 0 && (
            <SectionCard title="Training Focus">
              <div style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {focuses.map(f => (
                  <span key={f} style={{
                    background: 'rgba(99,102,241,0.12)',
                    border: '1px solid rgba(99,102,241,0.25)',
                    color: '#a5b4fc', padding: '5px 14px',
                    borderRadius: 99, fontSize: 12, fontWeight: 600,
                  }}>
                    {FOCUS_LABELS[f] ?? f}
                  </span>
                ))}
              </div>
            </SectionCard>
          )}
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Badges */}
          <SectionCard
            title={`Badges`}
            extra={
              <span style={{
                background: 'rgba(245,158,11,0.15)', color: '#f59e0b',
                border: '1px solid rgba(245,158,11,0.3)',
                padding: '1px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700,
              }}>
                {profile.user_badges?.length ?? 0}
              </span>
            }
          >
            {(!profile.user_badges || profile.user_badges.length === 0) ? (
              <div style={{ padding: '32px 20px', textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
                🏅 No badges yet — start training!
              </div>
            ) : (
              <div style={{
                padding: 16,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
                gap: 10,
              }}>
                {profile.user_badges.map(b => (
                  <div key={b.id} style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.09)',
                    borderRadius: 12, padding: '12px 8px',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', gap: 6,
                    transition: 'background 0.2s',
                    cursor: 'default',
                  }}>
                    <span style={{ fontSize: 26 }}>{BADGE_EMOJIS[b.badge_definitions?.slug] ?? '🏅'}</span>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#9ca3af', textAlign: 'center', lineHeight: 1.3 }}>
                      {b.badge_definitions?.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Personal Records */}
          <SectionCard title="Personal Records">
            {(!prList || prList.length === 0) ? (
              <div style={{ padding: '28px 20px', textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
                No PRs recorded yet.
              </div>
            ) : (
              prList.map((pr, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '13px 20px',
                  borderBottom: i < prList.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
                }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#f3f4f6' }}>{pr.exercise_name}</div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                      {pr.weight_kg} kg × {pr.reps} reps
                    </div>
                  </div>
                  <span style={{
                    background: 'rgba(245,158,11,0.12)',
                    border: '1px solid rgba(245,158,11,0.25)',
                    color: '#f59e0b', padding: '3px 10px',
                    borderRadius: 99, fontSize: 11, fontWeight: 800,
                  }}>
                    🏆 PR
                  </span>
                </div>
              ))
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
