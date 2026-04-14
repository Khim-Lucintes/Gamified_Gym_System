import { createClient } from '@/lib/supabase/server'
import { getDashboardSummary } from '@/lib/repositories/user'
import { getFriendFeed } from '@/lib/repositories/social'
import { getRankColor, RANK_THRESHOLDS, BODY_GOAL_LABELS } from '@/lib/utils/constants'
import { formatXP, formatVolume, timeAgo, getInitials, avatarColor } from '@/lib/utils/formatters'
import Link from 'next/link'

export const metadata = { title: 'Dashboard — IronQuest' }

// ─── Sub-components ────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, accent }) {
  return (
    <div className="iq-stat">
      <div className="iq-stat-label">{label}</div>
      <div className="iq-stat-value" style={accent ? { color: accent } : {}}>{value}</div>
      {sub && <div className="iq-stat-sub">{sub}</div>}
    </div>
  )
}

function StreakDots({ days = 0 }) {
  const dots = Array.from({ length: 7 }).map((_, i) => i < days)
  return (
    <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
      {dots.map((active, i) => (
        <div key={i} className={`iq-streak-dot ${active ? 'iq-streak-dot-active' : 'iq-streak-dot-inactive'}`} />
      ))}
    </div>
  )
}

const FEED_META = {
  workout_complete:  { icon: '💪', verb: (x) => `completed a workout (+${x} XP)` },
  personal_record:   { icon: '🔥', verb: () => 'hit a new personal record!' },
  streak_7d:         { icon: '🔥', verb: () => 'hit a 7-day streak!' },
  streak_30d:        { icon: '🔥', verb: () => 'hit a 30-day streak!' },
  challenge_complete:{ icon: '🏆', verb: (x) => `crushed a challenge (+${x} XP)` },
  badge_earned:      { icon: '🏅', verb: (_, b) => `earned the "${b}" badge` },
  rank_up_bonus:     { icon: '⬆️', verb: () => 'leveled up their rank!' },
}

function FeedItem({ item }) {
  const meta = FEED_META[item.type] || { icon: '⚡', verb: () => 'earned XP' }
  const bg = avatarColor(item.username)
  const initials = getInitials(item.username)
  return (
    <div style={{ display: 'flex', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--iq-border-subtle)', alignItems: 'flex-start' }}>
      <div className="iq-avatar iq-avatar-sm" style={{ background: bg, color: '#0f172a', fontWeight: 800, flexShrink: 0, marginTop: 2 }}>
        {initials}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: 14 }}>
          <Link href={`/profile/${item.username}`} style={{ fontWeight: 700, color: 'var(--iq-text-primary)' }}>
            @{item.username}
          </Link>{' '}
          <span style={{ color: 'var(--iq-text-secondary)' }}>
            {meta.verb(item.xpAmount, item.badgeName)}
          </span>
        </span>
        <div style={{ fontSize: 11, color: 'var(--iq-text-muted)', marginTop: 3 }}>
          {timeAgo(item.createdAt)}
        </div>
      </div>
      <span style={{ fontSize: 18, flexShrink: 0 }}>{meta.icon}</span>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [summary, feed, { data: liveChallenges }] = await Promise.all([
    getDashboardSummary(user.id).catch(() => null),
    getFriendFeed(user.id, 12).catch(() => []),
    supabase.from('challenges').select('id,title,xp_reward,difficulty,expires_at').eq('status', 'live').limit(3),
  ])

  if (!summary) return (
    <div className="iq-page">
      <div className="iq-alert iq-alert-warning">Could not load your dashboard data. Please refresh.</div>
    </div>
  )

  const rankTier  = summary.rank_tier ?? 'bronze'
  const totalXP   = summary.total_xp  ?? 0
  const thresh    = RANK_THRESHOLDS[rankTier]
  const xpInTier  = Math.max(0, totalXP - thresh.min)
  const tierRange = thresh.max - thresh.min
  const pct       = tierRange > 0 ? Math.min(100, Math.round((xpInTier / tierRange) * 100)) : 100
  const rankColor = getRankColor(rankTier)
  const streak    = summary.streak_days ?? 0

  const diffColors = { easy: '#22c55e', medium: '#f59e0b', hard: '#ef4444', boss: '#a855f7' }

  return (
    <div className="iq-page iq-animate-in">
      {/* ── Page header ── */}
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">
            Welcome back, <span style={{ color: rankColor }}>@{summary.username}</span> 👋
          </h1>
          <p className="iq-page-subtitle">
            {summary.body_goal ? `Goal: ${BODY_GOAL_LABELS[summary.body_goal] ?? summary.body_goal}` : 'Ready to earn some XP?'}
          </p>
        </div>
        <Link href="/workouts" className="iq-btn iq-btn-primary iq-btn-lg">
          ⚡ Start Workout
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 24, alignItems: 'start' }}>

        {/* ── Left column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* Rank & XP hero card */}
          <div className="iq-rank-hero" style={{ '--iq-rank-color': rankColor }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--iq-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                  Current Rank
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: rankColor, textTransform: 'capitalize', letterSpacing: '-0.01em' }}>
                  {thresh.emoji} {summary.rank_tier} {summary.rank_sub}
                </div>
                <div style={{ fontSize: 13, color: 'var(--iq-text-secondary)', marginTop: 4 }}>
                  {pct}% through this tier
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 36, fontWeight: 900, color: 'var(--iq-text-primary)', letterSpacing: '-0.02em' }}>
                  {formatXP(totalXP)}
                </div>
                <div style={{ fontSize: 13, color: 'var(--iq-gold)', fontWeight: 700 }}>XP total</div>
              </div>
            </div>

            {/* XP bar */}
            <div className="iq-xp-bar-track">
              <div className="iq-xp-bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, color: 'var(--iq-text-muted)' }}>
              <span>{thresh.min.toLocaleString()} XP</span>
              <span>{thresh.max === 300000 ? 'MAX' : thresh.max.toLocaleString() + ' XP'}</span>
            </div>

            {/* Streak dots */}
            <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--iq-border-subtle)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 20 }}>🔥</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--iq-text-primary)' }}>
                  {streak}-day streak
                </div>
                <StreakDots days={Math.min(streak, 7)} />
              </div>
              {streak >= 7 && (
                <div style={{ marginLeft: 'auto', background: 'rgba(249,115,22,0.15)', color: '#f97316', border: '1px solid rgba(249,115,22,0.3)', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
                  🔥 On fire!
                </div>
              )}
            </div>
          </div>

          {/* Stats grid */}
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <StatCard label="Workouts" value={summary.total_sessions ?? 0} sub="All-time sessions" />
            <StatCard label="Total Volume" value={formatVolume(summary.total_volume_kg)} sub="Moved all-time" />
            <StatCard label="Personal Records" value={summary.total_prs ?? 0} sub="PRs set" accent="var(--iq-gold)" />
          </div>

          {/* Live challenges teaser */}
          {liveChallenges && liveChallenges.length > 0 && (
            <div className="iq-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 className="iq-section-title" style={{ margin: 0 }}>🏆 Active Challenges</h2>
                <Link href="/challenges" style={{ color: 'var(--iq-gold)', fontSize: 13, fontWeight: 600 }}>
                  View All →
                </Link>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {liveChallenges.map(c => (
                  <Link key={c.id} href="/challenges" style={{ textDecoration: 'none' }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px', background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius)',
                      border: '1px solid var(--iq-border-subtle)', transition: 'var(--iq-transition)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className={`iq-badge iq-badge-${c.difficulty ?? 'easy'}`}>{c.difficulty}</span>
                        <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--iq-text-primary)' }}>{c.title}</span>
                      </div>
                      <span style={{ color: 'var(--iq-gold)', fontWeight: 700, fontSize: 14 }}>+{c.xp_reward} XP</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right column: Friend feed ── */}
        <div className="iq-card" style={{ position: 'sticky', top: 24 }}>
          <h2 className="iq-section-title">🌐 Friend Activity</h2>
          {feed.length === 0 ? (
            <div className="iq-empty">
              <div className="iq-empty-icon">👥</div>
              No recent activity from friends.<br />
              <Link href="/leaderboard" style={{ color: 'var(--iq-gold)', marginTop: 8, display: 'inline-block' }}>
                Find players on the Leaderboard →
              </Link>
            </div>
          ) : (
            <div>{feed.map(item => <FeedItem key={item.id} item={item} />)}</div>
          )}
        </div>

      </div>
    </div>
  )
}
