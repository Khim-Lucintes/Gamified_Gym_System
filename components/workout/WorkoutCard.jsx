'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { startWorkoutAction } from '@/app/actions/workout'

// Simple rank value mapping for gating
const RANK_VALUES = {
  bronze: 0,
  silver: 1,
  gold: 2,
  platinum: 3,
  diamond: 4,
  legend: 5
}

export default function WorkoutCard({ workout, currentLevel }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const router = useRouter()

  const reqRank = workout.rank_required || 'bronze'
  const isLocked = RANK_VALUES[currentLevel] < RANK_VALUES[reqRank]

  const handleStart = async () => {
    if (isLocked) return
    setLoading(true)
    setError(null)

    const res = await startWorkoutAction(workout.id)
    if (res.error) {
      setError(res.error)
      setLoading(false)
    } else if (res.session) {
      // Navigate to active session
      router.push(`/session/${res.session.id}`)
    }
  }

  const color = {
    easy: '#10b981',
    medium: '#f59e0b',
    hard: '#ef4444',
    boss: '#8b5cf6'
  }[workout.difficulty] || '#3b82f6'

  return (
    <div style={{ 
      background: '#1f2937', borderRadius: 16, padding: 20, 
      display: 'flex', flexDirection: 'column', position: 'relative',
      overflow: 'hidden', border: `1px solid ${isLocked ? '#374151' : color}40`
    }}>
      {/* Locked Overlay */}
      {isLocked && (
        <div style={{ 
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(17,24,39,0.85)', backdropFilter: 'blur(2px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', zIndex: 10
        }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🔒</div>
          <div style={{ fontWeight: 700, color: '#f3f4f6' }}>Requires {reqRank} rank</div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#f3f4f6' }}>{workout.title}</h3>
        <span style={{ 
          background: `${color}20`, color, padding: '2px 8px', borderRadius: 12, 
          fontSize: 11, fontWeight: 700, textTransform: 'capitalize' 
        }}>
          {workout.difficulty}
        </span>
      </div>

      <p style={{ color: '#9ca3af', fontSize: 13, marginBottom: 16, flex: 1 }}>
        {workout.description || 'No description provided.'}
      </p>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, fontSize: 13, color: '#d1d5db' }}>
        <div>⏱️ {workout.duration_min || 45} min</div>
        <div>💪 {(workout.workout_exercises || []).length} exercises</div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ color: '#f59e0b', fontWeight: 700, fontSize: 14 }}>
          +{workout.xp_reward || 100} XP
        </div>
        
        {error && <div style={{ color: '#ef4444', fontSize: 12 }}>{error}</div>}

        <button 
          onClick={handleStart} 
          disabled={loading || isLocked}
          style={{
            background: isLocked ? '#374151' : color, 
            color: isLocked ? '#9ca3af' : '#fff',
            border: 'none', padding: '8px 16px', borderRadius: 8,
            fontWeight: 700, cursor: isLocked || loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1
          }}
        >
          {loading ? 'Starting...' : 'Start Quest'}
        </button>
      </div>
    </div>
  )
}
