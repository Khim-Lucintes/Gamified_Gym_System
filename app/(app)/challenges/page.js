import { createClient } from '@/lib/supabase/server'
import { getLiveChallenges, getUserChallengeEntries } from '@/lib/repositories/challenge'
import ChallengeCard from '@/components/challenge/ChallengeCard'
import { redirect } from 'next/navigation'
import { Trophy, Target, Zap } from 'lucide-react'

export const metadata = { title: 'Challenges — IronQuest' }

const DIFF_COLORS = {
  easy:   '#10b981',
  medium: '#f59e0b',
  hard:   '#ef4444',
  boss:   '#8b5cf6',
}
const DIFF_ICONS = { easy: '🟢', medium: '🟡', hard: '🔴', boss: '💀' }
const DIFF_XP    = { easy: 150, medium: 300, hard: 450, boss: 600 }

export default async function ChallengesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [challenges, entries] = await Promise.all([
    getLiveChallenges().catch(() => []),
    getUserChallengeEntries(user.id).catch(() => []),
  ])

  const entryMap  = Object.fromEntries(entries.map(e => [e.challenge_id, e]))
  const joined    = challenges.filter(c =>  entryMap[c.id])
  const available = challenges.filter(c => !entryMap[c.id])
  const completed = joined.filter(c => entryMap[c.id]?.completed)

  return (
    <div style={{ animation: 'fadeIn 0.4s ease', paddingBottom: 60 }}>
      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:none } }`}</style>

      {/* ── Page Header ─────────────────────────────────────── */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 4,
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        paddingBottom: 24, marginBottom: 36,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Target size={32} color="#f59e0b" strokeWidth={2.5} />
          <h1 style={{ fontSize: 30, fontWeight: 900, color: '#f3f4f6', margin: 0 }}>
            Challenges
          </h1>
        </div>
        <p style={{ color: '#6b7280', margin: 0, fontSize: 14, fontWeight: 500 }}>
          {challenges.length} active · {joined.length} joined · {completed.length} completed
        </p>

        {/* Difficulty legend */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {Object.entries(DIFF_ICONS).map(([d, icon]) => (
            <span key={d} style={{
              background: `${DIFF_COLORS[d]}18`,
              border: `1px solid ${DIFF_COLORS[d]}40`,
              color: DIFF_COLORS[d],
              padding: '4px 12px', borderRadius: 20,
              fontSize: 12, fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 5,
            }}>
              {icon} {d} <span style={{ opacity: 0.65 }}>· +{DIFF_XP[d]} XP</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── Empty state ─────────────────────────────────────── */}
      {challenges.length === 0 && (
        <div style={{
          border: '1px dashed rgba(255,255,255,0.12)',
          borderRadius: 16, padding: '64px 32px',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 12, textAlign: 'center',
        }}>
          <Trophy size={52} color="rgba(255,255,255,0.15)" />
          <p style={{ color: '#f3f4f6', fontWeight: 700, fontSize: 18, margin: 0 }}>No active challenges right now</p>
          <p style={{ color: '#6b7280', margin: 0 }}>Check back soon — new objectives are posted regularly!</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>

        {/* ── Your Active Challenges ───────────────────────── */}
        {joined.length > 0 && (
          <section>
            <h2 style={{
              fontSize: 18, fontWeight: 800, color: '#f3f4f6',
              marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8,
            }}>
              ⚔️ Your Active Challenges
              <span style={{
                background: 'rgba(245,158,11,0.15)', color: '#f59e0b',
                border: '1px solid rgba(245,158,11,0.3)',
                padding: '1px 10px', borderRadius: 99, fontSize: 13, fontWeight: 700,
              }}>
                {joined.length}
              </span>
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: 20,
            }}>
              {joined.map(c => (
                <ChallengeCard key={c.id} challenge={c} entry={entryMap[c.id]} />
              ))}
            </div>
          </section>
        )}

        {/* ── Available Challenges ─────────────────────────── */}
        {available.length > 0 && (
          <section>
            <h2 style={{
              fontSize: 18, fontWeight: 800, color: '#f3f4f6',
              marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8,
            }}>
              🎯 Available Challenges
              <span style={{
                background: 'rgba(99,102,241,0.15)', color: '#818cf8',
                border: '1px solid rgba(99,102,241,0.3)',
                padding: '1px 10px', borderRadius: 99, fontSize: 13, fontWeight: 700,
              }}>
                {available.length}
              </span>
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: 20,
            }}>
              {available.map(c => (
                <ChallengeCard key={c.id} challenge={c} entry={null} />
              ))}
            </div>
          </section>
        )}

        {/* ── XP note ─────────────────────────────────────── */}
        {challenges.length > 0 && (
          <div style={{
            background: 'rgba(245,158,11,0.07)',
            border: '1px solid rgba(245,158,11,0.2)',
            borderRadius: 12, padding: '14px 20px',
            display: 'flex', alignItems: 'flex-start', gap: 12,
          }}>
            <Zap size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <p style={{ color: '#fcd34d', fontWeight: 700, fontSize: 13, margin: '0 0 2px' }}>
                Auto-tracked challenges
              </p>
              <p style={{ color: '#9ca3af', fontSize: 12, margin: 0 }}>
                Session-based, set-count, PR, and volume challenges update automatically
                when you complete a workout. Hit the goal and they'll complete themselves!
                For other challenge types, use the "Mark Complete" button.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
