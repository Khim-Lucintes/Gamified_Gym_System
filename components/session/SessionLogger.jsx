'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { logSetAction } from '@/app/actions/workout'

// MOCK ACTION wrapper for completeSessionAction since we need to create it later
import { completeSessionAction } from '@/app/actions/sessionComplete'

export default function SessionLogger({ session, exercises, initialSets }) {
  const router = useRouter()
  const [sets, setSets] = useState(() => {
    // Initial Hydration: group sets by exercise name
    const state = {}
    exercises.forEach(ex => {
      const exSets = initialSets.filter(s => s.exercise_name === ex.name)
      // Provide x empty rows equal to template sets, overlay with logged sets
      const rows = []
      const maxRows = Math.max(ex.sets || 3, exSets.length)
      for(let i=0; i<maxRows; i++) {
        if (exSets[i]) {
          rows.push({ ...exSets[i], isLogged: true })
        } else {
          rows.push({ weight_kg: '', reps: ex.reps || '', isLogged: false, set_number: i+1 })
        }
      }
      state[ex.name] = rows
    })
    return state
  })

  const [liveXP, setLiveXP] = useState(initialSets.length * 25)
  const [completing, setCompleting] = useState(false)
  const [completeResult, setCompleteResult] = useState(null)

  // Timer state
  const [elapsed, setElapsed] = useState(Math.floor((Date.now() - new Date(session.started_at).getTime()) / 1000))
  useEffect(() => {
    const int = setInterval(() => setElapsed(e => e + 1), 1000)
    return () => clearInterval(int)
  }, [])

  const fmtTime = (s) => `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`

  const handleUpdate = (exName, idx, field, val) => {
    setSets(prev => {
      const copy = { ...prev }
      copy[exName] = [...copy[exName]]
      copy[exName][idx] = { ...copy[exName][idx], [field]: val }
      return copy
    })
  }

  const handleLog = async (exName, idx) => {
    const row = sets[exName][idx]
    if (!row.weight_kg || !row.reps) return

    // Immediately mark logged visually
    handleUpdate(exName, idx, 'isLogged', true)

    const res = await logSetAction(session.id, exName, row.set_number, Number(row.weight_kg), Number(row.reps))
    
    if (res.error) {
      handleUpdate(exName, idx, 'isLogged', false) // revert
      alert(res.error)
    } else {
      setLiveXP(prev => prev + (res.xpAwarded || 25))
      if (res.isPR) {
        alert("🎉 NEW PERSONAL RECORD! +200 XP")
      }
    }
  }

  const handleFinish = async () => {
    if (!confirm("Are you sure you want to finish this session?")) return
    setCompleting(true)
    
    const res = await completeSessionAction(session.id, elapsed)
    if (res.error) {
      alert(res.error)
      setCompleting(false)
    } else {
      setCompleteResult(res.data)
    }
  }

  if (completeResult) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🏆</div>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: '#f3f4f6' }}>Workout Complete!</h2>
        <div style={{ fontSize: 32, fontWeight: 800, color: '#f59e0b', margin: '24px 0' }}>+{completeResult.xpBreakdown?.total ?? 0} XP</div>
        {completeResult.rankChanged && (
          <div style={{ color: '#10b981', fontWeight: 700, marginBottom: 24 }}>You Ranked Up! ⬆️</div>
        )}
        <button onClick={() => router.push('/dashboard')} style={{ padding: '12px 24px', background: '#f59e0b', color: '#111827', borderRadius: 8, fontWeight: 700, border: 'none', cursor: 'pointer' }}>
          Return to Dashboard
        </button>
      </div>
    )
  }

  return (
    <div style={{ paddingBottom: 100 }}>
      {/* Sticky Header */}
      <div style={{ position: 'sticky', top: 0, background: '#111827', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 50, borderBottom: '1px solid #374151', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.5)' }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#f3f4f6' }}>{session.workouts?.title}</div>
          <div style={{ color: '#10b981', fontSize: 13, fontWeight: 700 }}>{fmtTime(elapsed)}</div>
        </div>
        <button onClick={handleFinish} disabled={completing} style={{ padding: '8px 16px', background: completing ? '#374151' : '#f59e0b', color: '#111827', border: 'none', borderRadius: 8, fontWeight: 700 }}>
          {completing ? 'Finishing...' : 'Finish'}
        </button>
      </div>

      {/* Exercises List */}
      <div style={{ padding: 20 }}>
        {exercises.map((ex, exIndex) => (
          <div key={ex.id} style={{ background: '#111827', borderRadius: 16, padding: '16px', marginBottom: 24, border: '1px solid #374151' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f3f4f6', marginBottom: 4 }}>{exIndex + 1}. {ex.name}</h3>
            {ex.notes && <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>{ex.notes}</p>}

            <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 1fr 70px', gap: 8, marginBottom: 8, fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>
              <div style={{ textAlign: 'center' }}>Set</div>
              <div>kg</div>
              <div>Reps</div>
              <div style={{ textAlign: 'center' }}>Log</div>
            </div>

            {sets[ex.name]?.map((row, idx) => (
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '40px 1fr 1fr 70px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                <div style={{ textAlign: 'center', fontWeight: 700, color: '#d1d5db', fontSize: 14 }}>{idx + 1}</div>
                <input 
                  type="number" value={row.weight_kg} onChange={e => handleUpdate(ex.name, idx, 'weight_kg', e.target.value)} disabled={row.isLogged}
                  placeholder="0" style={{ background: row.isLogged ? '#374151' : '#1f2937', color: '#fff', border: '1px solid #4b5563', padding: '8px', borderRadius: 6, width: '100%', boxSizing: 'border-box', textAlign: 'center' }} 
                />
                <input 
                  type="text" value={row.reps} onChange={e => handleUpdate(ex.name, idx, 'reps', e.target.value)} disabled={row.isLogged}
                  placeholder="0" style={{ background: row.isLogged ? '#374151' : '#1f2937', color: '#fff', border: '1px solid #4b5563', padding: '8px', borderRadius: 6, width: '100%', boxSizing: 'border-box', textAlign: 'center' }} 
                />
                <button 
                  onClick={() => handleLog(ex.name, idx)} disabled={row.isLogged}
                  style={{ background: row.isLogged ? '#10b981' : '#3b82f6', color: '#fff', border: 'none', height: '100%', borderRadius: 6, fontWeight: 700, cursor: row.isLogged ? 'default': 'pointer' }}
                >
                  {row.isLogged ? '✓' : 'Log'}
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Sticky Bottom XP Bar */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#111827', borderTop: '1px solid #374151', padding: '12px 20px', display: 'flex', justifyContent: 'center', zIndex: 50 }}>
        <div style={{ color: '#f59e0b', fontWeight: 800, fontSize: 16 }}>⚡ Live XP: {liveXP} </div>
      </div>
    </div>
  )
}
