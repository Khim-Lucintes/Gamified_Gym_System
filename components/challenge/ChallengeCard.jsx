'use client'

import { useState } from 'react'
import { joinChallengeAction, completeChallengeAction } from '@/app/actions/challenge'

// ─── helpers ────────────────────────────────────────────────────────────────

const DIFF_COLORS = {
  easy:   { bg: 'rgba(16,185,129,0.15)', text: '#10b981', border: 'rgba(16,185,129,0.35)' },
  medium: { bg: 'rgba(245,158,11,0.15)', text: '#f59e0b', border: 'rgba(245,158,11,0.35)' },
  hard:   { bg: 'rgba(239,68,68,0.15)',  text: '#ef4444', border: 'rgba(239,68,68,0.35)'  },
  boss:   { bg: 'rgba(139,92,246,0.15)', text: '#8b5cf6', border: 'rgba(139,92,246,0.35)' },
}
const DIFF_ICONS = { easy: '🟢', medium: '🟡', hard: '🔴', boss: '💀' }
const GOAL_LABELS = { sessions: 'sessions', prs: 'PRs', volume: 'kg lifted', sets: 'sets' }

function getDiffStyle(diff) {
  return DIFF_COLORS[diff] ?? { bg: 'rgba(99,102,241,0.15)', text: '#6366f1', border: 'rgba(99,102,241,0.35)' }
}

function formatCountdown(expiresAt) {
  if (!expiresAt) return 'No deadline'
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (ms <= 0) return 'Expired'
  const days = Math.floor(ms / 86400000)
  const hrs  = Math.floor((ms % 86400000) / 3600000)
  if (days > 1) return `${days}d left`
  if (days === 1) return `1d ${hrs}h left`
  return `${hrs}h left`
}

// ─── Success overlay shown after completing ──────────────────────────────────
function SuccessBanner({ title, xp, onClose }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 20,
      background: 'rgba(16,185,129,0.13)',
      backdropFilter: 'blur(4px)',
      borderRadius: 16,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 12, padding: 24, textAlign: 'center',
    }}>
      <div style={{ fontSize: 48 }}>🏆</div>
      <div style={{ color: '#10b981', fontWeight: 800, fontSize: 20 }}>Challenge Complete!</div>
      <div style={{ color: '#d1fae5', fontSize: 14, fontWeight: 600 }}>{title}</div>
      <div style={{
        background: 'rgba(245,158,11,0.2)', border: '1px solid rgba(245,158,11,0.4)',
        borderRadius: 8, padding: '6px 16px',
        color: '#f59e0b', fontWeight: 800, fontSize: 18,
      }}>
        +{xp} XP
      </div>
      <button
        onClick={onClose}
        style={{
          marginTop: 8, background: '#10b981', border: 'none',
          color: '#fff', fontWeight: 700, padding: '8px 24px',
          borderRadius: 8, cursor: 'pointer', fontSize: 14,
        }}
      >
        Awesome! ✓
      </button>
    </div>
  )
}

// ─── Confirm dialog before completing ───────────────────────────────────────
function ConfirmComplete({ onConfirm, onCancel, loading }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 20,
      background: 'rgba(17,24,39,0.92)',
      backdropFilter: 'blur(4px)',
      borderRadius: 16,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 16, padding: 28, textAlign: 'center',
    }}>
      <div style={{ fontSize: 40 }}>🎯</div>
      <div style={{ color: '#f3f4f6', fontWeight: 700, fontSize: 16 }}>
        Mark this challenge as complete?
      </div>
      <div style={{ color: '#9ca3af', fontSize: 13 }}>
        Only confirm if you've genuinely finished it. XP will be awarded immediately.
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
        <button
          onClick={onCancel}
          disabled={loading}
          style={{
            background: '#374151', border: 'none', color: '#d1d5db',
            padding: '9px 20px', borderRadius: 8, fontWeight: 600,
            cursor: 'pointer', fontSize: 14,
          }}
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          style={{
            background: loading ? '#065f46' : '#10b981', border: 'none', color: '#fff',
            padding: '9px 20px', borderRadius: 8, fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer', fontSize: 14,
            minWidth: 120, transition: 'background 0.2s',
          }}
        >
          {loading ? 'Completing…' : '✓ Yes, Complete'}
        </button>
      </div>
    </div>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function ChallengeCard({ challenge, entry: initialEntry }) {
  const [entry,       setEntry]       = useState(initialEntry)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [successData, setSuccessData] = useState(null)

  const isJoined    = !!entry
  const isCompleted = !!entry?.completed
  const isExpired   = challenge.expires_at && new Date(challenge.expires_at) < new Date()

  // Progress
  const progress  = entry?.progress ?? {}
  const pct       = typeof progress.percent === 'number'
    ? progress.percent
    : isCompleted ? 100 : 0
  const goalLabel = GOAL_LABELS[challenge.goal_type] ?? 'tasks'
  const goalValue = challenge.goal_value ?? 1
  const curValue  = progress.value ?? 0

  // Styling
  const diff  = getDiffStyle(challenge.difficulty)
  const cardBorder = isCompleted
    ? '1px solid rgba(16,185,129,0.45)'
    : isJoined
      ? `1px solid ${diff.border}`
      : '1px solid #374151'

  const expires = formatCountdown(challenge.expires_at)

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleJoin = async () => {
    setLoading(true)
    setError(null)
    const res = await joinChallengeAction(challenge.id)
    if (res?.error) {
      setError(res.error)
    } else if (res?.entry) {
      setEntry(res.entry)
    }
    setLoading(false)
  }

  const handleComplete = async () => {
    setLoading(true)
    setError(null)
    const res = await completeChallengeAction(entry.id)
    setShowConfirm(false)
    if (res?.error) {
      setError(res.error)
    } else {
      setEntry(prev => ({
        ...prev,
        completed: true,
        completed_at: new Date().toISOString(),
        progress: { value: goalValue, percent: 100 },
      }))
      setSuccessData({ title: res.title ?? challenge.title, xp: res.xp ?? challenge.xp_reward })
      setShowSuccess(true)
    }
    setLoading(false)
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1f2937 0%, #111827 100%)',
      borderRadius: 16,
      border: cardBorder,
      padding: 0,
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
      transition: 'border-color 0.25s, box-shadow 0.25s',
      boxShadow: isJoined
        ? `0 4px 24px rgba(0,0,0,0.3), inset 0 0 0 1px ${diff.border}`
        : '0 2px 12px rgba(0,0,0,0.2)',
    }}>
      {/* Accent stripe */}
      <div style={{
        height: 4,
        background: isCompleted
          ? 'linear-gradient(90deg, #10b981, #34d399)'
          : `linear-gradient(90deg, ${diff.text}, ${diff.border})`,
        transition: 'background 0.4s',
      }} />

      {/* Overlays */}
      {showSuccess && successData && (
        <SuccessBanner
          title={successData.title}
          xp={successData.xp}
          onClose={() => setShowSuccess(false)}
        />
      )}
      {showConfirm && !showSuccess && (
        <ConfirmComplete
          onConfirm={handleComplete}
          onCancel={() => setShowConfirm(false)}
          loading={loading}
        />
      )}

      {/* Body */}
      <div style={{ padding: '20px 22px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Header row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Difficulty badge */}
            <span style={{
              background: diff.bg, color: diff.text,
              border: `1px solid ${diff.border}`,
              padding: '3px 10px', borderRadius: 20,
              fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.05em', display: 'inline-flex', alignItems: 'center', gap: 5,
              marginBottom: 10,
            }}>
              {DIFF_ICONS[challenge.difficulty] ?? '⚡'} {challenge.difficulty}
            </span>
            <h3 style={{
              fontSize: 17, fontWeight: 800, color: '#f3f4f6',
              lineHeight: 1.3, margin: 0,
              overflow: 'hidden', display: '-webkit-box',
              WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            }}>
              {challenge.title}
            </h3>
          </div>

          {/* XP */}
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ color: '#f59e0b', fontWeight: 900, fontSize: 22, lineHeight: 1 }}>
              +{challenge.xp_reward}
            </div>
            <div style={{ color: '#6b7280', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>
              XP Reward
            </div>
          </div>
        </div>

        {/* Description */}
        {challenge.description && (
          <p style={{
            color: '#9ca3af', fontSize: 13, lineHeight: 1.6, margin: 0,
            overflow: 'hidden', display: '-webkit-box',
            WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
          }}>
            {challenge.description}
          </p>
        )}

        {/* Goal info */}
        {challenge.goal_type && (
          <div style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 8, padding: '8px 12px',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 14 }}>🎯</span>
            <span style={{ color: '#d1d5db', fontSize: 13, fontWeight: 600 }}>
              Goal:{' '}
              <span style={{ color: diff.text }}>
                {goalValue} {goalLabel}
              </span>
            </span>
          </div>
        )}

        {/* Progress bar — shown when joined */}
        {isJoined && (
          <div style={{ marginTop: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ color: '#9ca3af', fontSize: 12, fontWeight: 600 }}>Progress</span>
              <span style={{ color: isCompleted ? '#10b981' : diff.text, fontSize: 12, fontWeight: 700 }}>
                {isCompleted ? '100%' : `${curValue} / ${goalValue} ${goalLabel} (${pct}%)`}
              </span>
            </div>
            <div style={{
              height: 8, background: '#374151', borderRadius: 99, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                width: `${pct}%`,
                background: isCompleted
                  ? 'linear-gradient(90deg, #10b981, #34d399)'
                  : `linear-gradient(90deg, ${diff.text}, ${diff.border})`,
                borderRadius: 99,
                transition: 'width 0.6s ease, background 0.4s',
              }} />
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 8, padding: '8px 12px', color: '#f87171', fontSize: 13,
          }}>
            {error}
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{
        borderTop: '1px solid rgba(255,255,255,0.07)',
        padding: '12px 22px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        {/* Timer */}
        <div style={{
          color: isExpired ? '#ef4444' : '#6b7280',
          fontSize: 12, fontWeight: 600,
          display: 'flex', alignItems: 'center', gap: 5,
        }}>
          <span style={{ fontSize: 13 }}>⏱</span> {expires}
        </div>

        {/* CTA */}
        {isCompleted ? (
          <span style={{ color: '#10b981', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            ✅ Completed!
          </span>
        ) : isExpired ? (
          <span style={{ color: '#6b7280', fontSize: 13, fontWeight: 600 }}>Expired</span>
        ) : isJoined ? (
          <button
            onClick={() => setShowConfirm(true)}
            disabled={loading}
            style={{
              background: 'linear-gradient(135deg, #10b981, #059669)',
              border: 'none', color: '#fff',
              padding: '9px 20px', borderRadius: 9,
              fontWeight: 700, fontSize: 14,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              transition: 'opacity 0.2s, transform 0.1s',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
            onMouseEnter={e => { if (!loading) e.target.style.transform = 'scale(1.03)' }}
            onMouseLeave={e => { e.target.style.transform = 'scale(1)' }}
          >
            🏁 Mark Complete
          </button>
        ) : (
          <button
            onClick={handleJoin}
            disabled={loading}
            style={{
              background: loading ? '#92400e' : 'linear-gradient(135deg, #f59e0b, #d97706)',
              border: 'none', color: '#111827',
              padding: '9px 20px', borderRadius: 9,
              fontWeight: 700, fontSize: 14,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'opacity 0.2s, transform 0.1s',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
            onMouseEnter={e => { if (!loading) e.target.style.transform = 'scale(1.03)' }}
            onMouseLeave={e => { e.target.style.transform = 'scale(1)' }}
          >
            {loading ? '⏳ Joining…' : '⚔️ Accept Challenge'}
          </button>
        )}
      </div>
    </div>
  )
}
