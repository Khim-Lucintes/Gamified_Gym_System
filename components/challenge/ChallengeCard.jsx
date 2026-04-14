'use client'

import { useState } from 'react'
import { joinChallengeAction } from '@/app/actions/challenge'

export default function ChallengeCard({ challenge, entry }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const isJoined = !!entry
  const isCompleted = entry?.completed

  const handleJoin = async () => {
    setLoading(true)
    setError(null)
    const res = await joinChallengeAction(challenge.id)
    if (res.error) {
      setError(res.error)
    }
    setLoading(false)
  }

  const daysLeft = challenge.expires_at 
    ? Math.max(0, Math.ceil((new Date(challenge.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null

  const difficultyColors = {
    easy: '#10b981',
    medium: '#f59e0b',
    hard: '#ef4444',
    boss: '#8b5cf6'
  }
  const color = difficultyColors[challenge.difficulty] || '#3b82f6'

  return (
    <div style={{ 
      background: '#1f2937', borderRadius: 16, padding: 24, 
      display: 'flex', flexDirection: 'column', position: 'relative',
      border: `1px solid ${isJoined ? color : '#374151'}`
    }}>
      {/* Expiry Badge */}
      {daysLeft !== null && (
        <div style={{ position: 'absolute', top: 16, right: 16, background: '#374151', color: '#d1d5db', fontSize: 11, padding: '4px 8px', borderRadius: 8, fontWeight: 600 }}>
          {daysLeft} days left
        </div>
      )}

      <div>
        <span style={{ 
          background: `${color}20`, color, padding: '4px 10px', borderRadius: 12, 
          fontSize: 12, fontWeight: 700, textTransform: 'capitalize', display: 'inline-block', marginBottom: 12
        }}>
          {challenge.difficulty}
        </span>
        <h3 style={{ fontSize: 20, fontWeight: 800, color: '#f3f4f6', marginBottom: 8 }}>{challenge.title}</h3>
        <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 20, flex: 1 }}>
          {challenge.description || 'No description provided.'}
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ color: '#f59e0b', fontWeight: 800, fontSize: 16 }}>
          +{challenge.xp_reward || 0} XP
        </div>

        {error && <div style={{ color: '#ef4444', fontSize: 12 }}>{error}</div>}

        {isCompleted ? (
          <span style={{ color: '#10b981', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>✅</span> Completed
          </span>
        ) : isJoined ? (
          <span style={{ background: '#374151', color: '#d1d5db', padding: '8px 16px', borderRadius: 8, fontSize: 14, fontWeight: 600 }}>
            In Progress
          </span>
        ) : (
          <button 
            onClick={handleJoin} 
            disabled={loading}
            style={{
              background: '#f59e0b', color: '#111827',
              border: 'none', padding: '8px 20px', borderRadius: 8,
              fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1, transition: 'background 0.2s'
            }}
          >
            {loading ? 'Joining...' : 'Accept Challenge'}
          </button>
        )}
      </div>
    </div>
  )
}
