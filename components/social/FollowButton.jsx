'use client'

import { useState } from 'react'

/**
 * FollowButton — handles all 5 follow relationship states.
 *
 * States: 'self' | 'none' | 'following' | 'follower' | 'friends'
 *
 * Props:
 *   targetUserId  string  — profile.id of the user being viewed
 *   initialState  string  — one of the 5 states above
 */
export default function FollowButton({ targetUserId, initialState }) {
  const [state,   setState]   = useState(initialState)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  if (state === 'self') return null

  // ── Config per state ────────────────────────────────────────────────────────
  const CONFIG = {
    none:      { label: '+ Follow',    hoverLabel: '+ Follow',    action: 'follow',   bg: 'linear-gradient(135deg,#6366f1,#4f46e5)', color: '#fff'   },
    follower:  { label: 'Follow Back', hoverLabel: 'Follow Back', action: 'follow',   bg: 'linear-gradient(135deg,#f59e0b,#d97706)', color: '#111'   },
    following: { label: '✓ Following', hoverLabel: 'Unfollow',    action: 'unfollow', bg: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.4)' },
    friends:   { label: '♥ Friends',   hoverLabel: 'Unfollow',    action: 'unfollow', bg: 'rgba(236,72,153,0.15)', color: '#f472b6', border: '1px solid rgba(236,72,153,0.4)' },
  }

  const cfg = CONFIG[state] ?? CONFIG.none
  const [hovered, setHovered] = useState(false)

  const handleClick = async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/follow', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ targetUserId, action: cfg.action }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Something went wrong')
        return
      }

      // Optimistically flip state
      if (cfg.action === 'follow') {
        setState(prev => prev === 'follower' ? 'friends' : 'following')
      } else {
        setState(prev => prev === 'friends' ? 'follower' : 'none')
      }
    } catch {
      setError('Network error — try again')
    } finally {
      setLoading(false)
    }
  }

  const displayLabel = loading
    ? (cfg.action === 'follow' ? 'Following…' : 'Unfollowing…')
    : (hovered && (state === 'following' || state === 'friends'))
      ? cfg.hoverLabel
      : cfg.label

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <button
        onClick={handleClick}
        disabled={loading}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          background:     loading ? 'rgba(99,102,241,0.2)' : cfg.bg,
          color:          cfg.color ?? '#fff',
          border:         cfg.border ?? 'none',
          padding:        '10px 24px',
          borderRadius:   10,
          fontWeight:     700,
          fontSize:       14,
          cursor:         loading ? 'not-allowed' : 'pointer',
          opacity:        loading ? 0.75 : 1,
          transition:     'all 0.2s',
          minWidth:       130,
          letterSpacing:  '0.01em',
          transform:      (!loading && hovered) ? 'scale(1.03)' : 'scale(1)',
          whiteSpace:     'nowrap',
        }}
      >
        {displayLabel}
      </button>

      {error && (
        <div style={{ color: '#f87171', fontSize: 12, fontWeight: 600, textAlign: 'center' }}>
          {error}
        </div>
      )}
    </div>
  )
}
