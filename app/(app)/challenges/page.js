import { createClient } from '@/lib/supabase/server'
import { getLiveChallenges, getUserChallengeEntries } from '@/lib/repositories/challenge'
import { formatCountdown } from '@/lib/utils/formatters'
import Link from 'next/link'

export const metadata = { title: 'Challenges — IronQuest' }

const DIFF_ICONS = { easy: '🟢', medium: '🟡', hard: '🔴', boss: '💀' }
const DIFF_XP    = { easy: 150, medium: 300, hard: 450, boss: 600 }

function ChallengeCard({ challenge, entry }) {
  const joined    = !!entry
  const completed = entry?.completed ?? false
  const progress  = entry?.progress ?? {}
  const pct       = typeof progress.percent === 'number' ? progress.percent : (completed ? 100 : 0)
  const expires   = formatCountdown(challenge.expires_at)
  const isExpired = challenge.expires_at && new Date(challenge.expires_at) < new Date()

  return (
    <div className="iq-challenge-card">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 20 }}>{DIFF_ICONS[challenge.difficulty] ?? '🟢'}</span>
            <span className={`iq-badge iq-badge-${challenge.difficulty}`}>{challenge.difficulty}</span>
            {completed && <span style={{ fontSize: 11, background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)', padding: '2px 8px', borderRadius: 999, fontWeight: 700 }}>✓ Done</span>}
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--iq-text-primary)', lineHeight: 1.3 }}>
            {challenge.title}
          </h3>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--iq-gold)' }}>+{challenge.xp_reward}</div>
          <div style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>XP reward</div>
        </div>
      </div>

      {/* Description */}
      {challenge.description && (
        <p style={{ fontSize: 13, color: 'var(--iq-text-secondary)', lineHeight: 1.6 }}>
          {challenge.description}
        </p>
      )}

      {/* Progress bar (if joined) */}
      {joined && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--iq-text-muted)', marginBottom: 6 }}>
            <span>Progress</span>
            <span>{pct}%</span>
          </div>
          <div className="iq-progress-track">
            <div className="iq-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
        <div style={{ fontSize: 13, color: isExpired ? 'var(--iq-red)' : 'var(--iq-text-muted)' }}>
          ⏰ {expires}
        </div>
        {!completed && !isExpired && (
          <form action={`/api/challenges/${challenge.id}/join`} method="POST">
            <button
              type="submit"
              className={`iq-btn iq-btn-sm ${joined ? 'iq-btn-ghost' : 'iq-btn-primary'}`}
              disabled={joined}
            >
              {joined ? '✓ Joined' : 'Join Challenge'}
            </button>
          </form>
        )}
        {completed && (
          <span style={{ fontSize: 13, fontWeight: 700, color: '#22c55e' }}>✅ Completed!</span>
        )}
      </div>
    </div>
  )
}

export default async function ChallengesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [challenges, entries] = await Promise.all([
    getLiveChallenges().catch(() => []),
    getUserChallengeEntries(user.id).catch(() => []),
  ])

  const entryMap = Object.fromEntries(entries.map(e => [e.challenge_id, e]))
  const joined    = challenges.filter(c => entryMap[c.id])
  const available = challenges.filter(c => !entryMap[c.id])

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">🏆 Challenges</h1>
          <p className="iq-page-subtitle">
            {challenges.length} active challenges · {joined.length} joined
          </p>
        </div>
        {/* Difficulty legend */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {Object.entries(DIFF_ICONS).map(([d, icon]) => (
            <span key={d} className={`iq-badge iq-badge-${d}`}>{icon} {d} · +{DIFF_XP[d]} XP</span>
          ))}
        </div>
      </div>

      {challenges.length === 0 ? (
        <div className="iq-empty">
          <div className="iq-empty-icon">🏆</div>
          No active challenges right now.<br />Check back soon!
        </div>
      ) : (
        <>
          {/* Joined/Active challenges */}
          {joined.length > 0 && (
            <div className="iq-section">
              <h2 className="iq-section-title">⚔️ Your Active Challenges</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
                {joined.map(c => <ChallengeCard key={c.id} challenge={c} entry={entryMap[c.id]} />)}
              </div>
            </div>
          )}

          {/* Available to join */}
          {available.length > 0 && (
            <div className="iq-section">
              <h2 className="iq-section-title">🎯 Available Challenges</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
                {available.map(c => <ChallengeCard key={c.id} challenge={c} entry={null} />)}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
