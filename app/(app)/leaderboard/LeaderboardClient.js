'use client'

import { useState, useEffect } from 'react'
import { getRankColor, RANK_THRESHOLDS } from '@/lib/utils/constants'
import { formatXP, getInitials, avatarColor } from '@/lib/utils/formatters'
import Link from 'next/link'

const PERIODS = ['weekly', 'monthly', 'alltime']
const SCOPES  = ['global', 'rank', 'friends']

const PERIOD_LABELS = { weekly: 'This Week', monthly: 'This Month', alltime: 'All Time' }
const SCOPE_LABELS  = { global: 'Global', rank: 'My Rank Tier', friends: 'Friends' }

function PodiumSlot({ entry, position }) {
  if (!entry) return null
  const rankColor = getRankColor(entry.rank_tier)
  const bg        = avatarColor(entry.username)
  const initials  = getInitials(entry.username)
  const heights   = { 1: 100, 2: 76, 3: 56 }
  const platH     = heights[position] ?? 56
  const crowns    = { 1: '👑', 2: '🥈', 3: '🥉' }

  return (
    <div className="iq-podium-block" style={{ order: position === 1 ? 0 : position === 2 ? -1 : 1, flex: 1 }}>
      {position === 1 && <span style={{ fontSize: 24, marginBottom: 4 }}>👑</span>}
      <div
        className="iq-podium-avatar"
        style={{ background: bg, color: '#0f172a', borderColor: rankColor, fontWeight: 800, fontSize: 18, boxShadow: `0 0 16px ${rankColor}60` }}
      >
        {initials}
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--iq-text-primary)' }}>@{entry.username}</div>
        <div style={{ fontSize: 12, color: rankColor, fontWeight: 600, textTransform: 'capitalize' }}>
          {crowns[position]} {entry.rank_tier} {entry.rank_sub}
        </div>
        <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--iq-gold)', marginTop: 2 }}>
          {formatXP(entry.xp_this_week ?? entry.xp_this_period ?? entry.total_xp ?? 0)} XP
        </div>
      </div>
      <div style={{
        height: platH, width: '80%',
        background: position === 1
          ? 'linear-gradient(180deg, #f59e0b, #b45309)'
          : 'linear-gradient(180deg, var(--iq-bg-hover), var(--iq-bg-card))',
        borderRadius: '8px 8px 0 0',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 20, fontWeight: 900, color: position === 1 ? '#0f172a' : 'var(--iq-text-muted)'
      }}>
        {position}
      </div>
    </div>
  )
}

function LeaderboardRow({ entry, position, isYou }) {
  const rankColor = getRankColor(entry.rank_tier)
  const bg        = avatarColor(entry.username)
  const initials  = getInitials(entry.username)
  const posLabel  = position === 1 ? '1st' : position === 2 ? '2nd' : position === 3 ? '3rd' : `#${position}`

  return (
    <div className={`iq-lb-row ${isYou ? 'iq-lb-row-you' : ''}`}>
      <div style={{ width: 36, textAlign: 'right', fontWeight: 700, fontSize: 14, color: position <= 3 ? 'var(--iq-gold)' : 'var(--iq-text-muted)', flexShrink: 0 }}>
        {posLabel}
      </div>
      <div className="iq-avatar iq-avatar-sm" style={{ background: bg, color: '#0f172a', fontWeight: 800, flexShrink: 0 }}>
        {initials}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--iq-text-primary)' }}>
          <Link href={`/profile/${entry.username}`} style={{ color: 'inherit' }}>
            @{entry.username}
          </Link>
          {isYou && <span style={{ marginLeft: 6, fontSize: 11, background: 'rgba(59,130,246,0.2)', color: '#93c5fd', padding: '1px 7px', borderRadius: 999, fontWeight: 700 }}>you</span>}
        </div>
        <div style={{ fontSize: 12, color: rankColor, fontWeight: 600, textTransform: 'capitalize' }}>
          {entry.rank_tier} {entry.rank_sub}
        </div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--iq-text-primary)' }}>
          {formatXP(entry.xp_this_week ?? entry.xp_this_period ?? entry.total_xp ?? 0)}
        </div>
        <div style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>XP</div>
      </div>
    </div>
  )
}

export default function LeaderboardClient({ initialData, currentUserId, userRank }) {
  const [period, setPeriod] = useState('weekly')
  const [scope,  setScope]  = useState('global')
  const [rows,   setRows]   = useState(initialData ?? [])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/leaderboard?period=${period}&scope=${scope}`)
      .then(r => r.json())
      .then(d => { setRows(d.rows ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [period, scope])

  const podium = rows.slice(0, 3)
  const list   = rows.slice(3)
  const youRow = rows.find(r => r.id === currentUserId || r.user_id === currentUserId)
  const youPos = youRow ? rows.indexOf(youRow) + 1 : null
  const aboveYou = youPos && youPos > 1 ? rows[youPos - 2] : null
  const xpGap = aboveYou ? ((aboveYou.xp_this_week ?? aboveYou.xp_this_period ?? aboveYou.total_xp ?? 0) - (youRow?.xp_this_week ?? youRow?.xp_this_period ?? youRow?.total_xp ?? 0)) : null

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">📈 Leaderboard</h1>
          <p className="iq-page-subtitle">Compete against the best. Prove your grind.</p>
        </div>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 28, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', background: 'var(--iq-bg-card)', borderRadius: 'var(--iq-radius)', padding: 4, gap: 4 }}>
          {PERIODS.map(p => (
            <button key={p} onClick={() => setPeriod(p)} className="iq-btn iq-btn-sm"
              style={{
                background: period === p ? 'var(--iq-gold)' : 'transparent',
                color: period === p ? '#0f172a' : 'var(--iq-text-secondary)',
                border: 'none', fontWeight: period === p ? 700 : 500
              }}
            >{PERIOD_LABELS[p]}</button>
          ))}
        </div>
        <div style={{ display: 'flex', background: 'var(--iq-bg-card)', borderRadius: 'var(--iq-radius)', padding: 4, gap: 4 }}>
          {SCOPES.map(s => (
            <button key={s} onClick={() => setScope(s)} className="iq-btn iq-btn-sm"
              style={{
                background: scope === s ? 'var(--iq-blue)' : 'transparent',
                color: scope === s ? '#fff' : 'var(--iq-text-secondary)',
                border: 'none', fontWeight: scope === s ? 700 : 500
              }}
            >{SCOPE_LABELS[s]}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--iq-text-muted)' }}>
          <div style={{ width: 32, height: 32, border: '3px solid var(--iq-border)', borderTopColor: 'var(--iq-gold)', borderRadius: '50%', animation: 'iq-spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          Loading leaderboard…
        </div>
      ) : rows.length === 0 ? (
        <div className="iq-empty">
          <div className="iq-empty-icon">📈</div>
          No data for this view yet.
        </div>
      ) : (
        <>
          {/* Podium */}
          {podium.length >= 3 && (
            <div className="iq-card" style={{ marginBottom: 24 }}>
              <h2 className="iq-section-title" style={{ marginBottom: 24 }}>🏅 Top Performers</h2>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 12 }}>
                <PodiumSlot entry={podium[1]} position={2} />
                <PodiumSlot entry={podium[0]} position={1} />
                <PodiumSlot entry={podium[2]} position={3} />
              </div>
            </div>
          )}

          {/* You banner */}
          {youRow && youPos && (
            <div className="iq-alert iq-alert-info" style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>
                🎯 You are <strong>#{youPos}</strong> on this leaderboard
                {xpGap && xpGap > 0 && <span style={{ color: 'var(--iq-text-secondary)' }}> — <strong>{formatXP(xpGap)} XP</strong> behind #{youPos - 1}</span>}
              </span>
              <span style={{ fontWeight: 700 }}>{formatXP(youRow.xp_this_week ?? youRow.xp_this_period ?? youRow.total_xp ?? 0)} XP</span>
            </div>
          )}

          {/* Ranked list */}
          <div className="iq-card" style={{ padding: 0, overflow: 'hidden' }}>
            {rows.map((row, i) => (
              <LeaderboardRow
                key={row.id || row.user_id}
                entry={row}
                position={i + 1}
                isYou={row.id === currentUserId || row.user_id === currentUserId}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
