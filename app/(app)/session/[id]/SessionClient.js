'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { formatTimer, formatElapsed } from '@/lib/utils/formatters'

/**
 * Active session logger — client component.
 * Props: { workout, session, initialSets, userRank }
 */
export default function SessionClient({ workout, session, initialSets = [], userRank }) {
  const [sets, setSets]         = useState(initialSets)
  const [liveXP, setLiveXP]     = useState(0)
  const [elapsed, setElapsed]   = useState(0)
  const [restTimer, setRestTimer]     = useState(null) // { seconds, max }
  const [restRunning, setRestRunning] = useState(false)
  const [prToast, setPRToast]   = useState(null)
  const [summary, setSummary]   = useState(null)
  const [completing, setCompleting]   = useState(false)
  const [error, setError]       = useState(null)

  const syncQueue = useRef([])
  const isSyncing = useRef(false)

  // ─── Elapsed timer ────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => setElapsed(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [])

  // ─── Rest countdown ────────────────────────────────────────────────
  useEffect(() => {
    if (!restRunning || !restTimer) return
    if (restTimer.seconds <= 0) { setRestRunning(false); return }
    const id = setTimeout(() => setRestTimer(t => ({ ...t, seconds: t.seconds - 1 })), 1000)
    return () => clearTimeout(id)
  }, [restRunning, restTimer])

  // ─── Debounced sync flush ──────────────────────────────────────────
  const flush = useCallback(async () => {
    if (isSyncing.current || syncQueue.current.length === 0) return
    isSyncing.current = true
    const batch = [...syncQueue.current]
    syncQueue.current = []
    for (const payload of batch) {
      await fetch(`/api/session/${session.id}/set`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(() => syncQueue.current.push(payload))
    }
    isSyncing.current = false
  }, [session.id])

  useEffect(() => {
    const id = setInterval(flush, 10_000)
    return () => clearInterval(id)
  }, [flush])

  // ─── Log a set ────────────────────────────────────────────────────
  const logSet = useCallback(async (exerciseName, setNumber, weightKg, reps, restSec) => {
    const key = `${exerciseName}-${setNumber}`
    if (sets.some(s => s._key === key)) return // already logged

    const isPR = await checkPR(exerciseName, weightKg, reps)
    const setData = { exerciseName, setNumber, weightKg, reps, isPR, _key: key }

    setSets(prev => [...prev, setData])
    setLiveXP(x => x + 25 + (isPR ? 200 : 0))

    syncQueue.current.push({ exerciseName, setNumber, weightKg: parseFloat(weightKg), reps: parseInt(reps), isPR })

    if (isPR) {
      setPRToast({ exercise: exerciseName, weightKg, reps })
      setTimeout(() => setPRToast(null), 4000)
    }

    if (restSec) {
      setRestTimer({ seconds: restSec, max: restSec })
      setRestRunning(true)
    }
  }, [sets])

  async function checkPR(exerciseName, weightKg, reps) {
    try {
      const r = await fetch(`/api/session/${session.id}/set?exercise=${encodeURIComponent(exerciseName)}`)
      if (!r.ok) return false
      const { pr } = await r.json()
      if (!pr) return true
      return parseFloat(weightKg) > (pr.weight_kg ?? 0)
    } catch { return false }
  }

  // ─── End session ──────────────────────────────────────────────────
  const complete = async () => {
    if (completing) return
    setCompleting(true)
    await flush()

    const res = await fetch(`/api/session/${session.id}/complete`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ durationSec: elapsed })
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setCompleting(false); return }
    setSummary(data)
  }

  const exercises = workout?.workout_exercises ?? []

  return (
    <div style={{ minHeight: '100vh', background: 'var(--iq-bg-base)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Sticky header ── */}
      <div className="iq-session-header">
        <div>
          <div style={{ fontWeight: 800, fontSize: 17, color: 'var(--iq-text-primary)' }}>{workout?.title}</div>
          <div style={{ fontSize: 13, color: 'var(--iq-text-muted)' }}>
            <span style={{ textTransform: 'capitalize', color: 'var(--iq-gold)', fontWeight: 600 }}>{userRank}</span> · {formatElapsed(elapsed)}
          </div>
        </div>
        <button
          onClick={complete} disabled={completing}
          className="iq-btn iq-btn-danger"
        >
          {completing ? 'Finishing…' : 'End Session'}
        </button>
      </div>

      {/* ── Rest timer bar ── */}
      {restRunning && restTimer && (
        <div style={{ background: 'var(--iq-bg-card)', borderBottom: '1px solid var(--iq-border-subtle)', padding: '12px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--iq-text-secondary)' }}>🔴 Rest:</span>
          <span className="iq-timer">{formatTimer(restTimer.seconds)}</span>
          <div style={{ flex: 1, background: 'var(--iq-bg-deep)', borderRadius: 999, height: 6, overflow: 'hidden' }}>
            <div style={{ height: '100%', background: 'var(--iq-gold)', borderRadius: 999, width: `${((restTimer.max - restTimer.seconds) / restTimer.max) * 100}%`, transition: 'width 1s linear' }} />
          </div>
          <button onClick={() => setRestTimer(t => ({ ...t, seconds: t.seconds + 30 }))} className="iq-btn iq-btn-sm iq-btn-ghost">+30s</button>
          <button onClick={() => { setRestRunning(false); setRestTimer(null) }} className="iq-btn iq-btn-sm iq-btn-ghost">Skip</button>
        </div>
      )}

      {/* ── PR Toast ── */}
      {prToast && (
        <div style={{
          position: 'fixed', top: 80, right: 24, zIndex: 999,
          background: 'linear-gradient(135deg, #f59e0b, #b45309)', color: '#0f172a',
          padding: '14px 20px', borderRadius: 'var(--iq-radius-lg)', fontWeight: 700, fontSize: 15,
          boxShadow: '0 8px 32px rgba(245,158,11,0.5)', animation: 'iq-fadeIn 0.3s ease'
        }}>
          🔥 New PR! {prToast.exercise} — {prToast.weightKg}kg × {prToast.reps} reps!
        </div>
      )}

      {/* ── Exercise blocks ── */}
      <div style={{ flex: 1, padding: '24px', maxWidth: 800, margin: '0 auto', width: '100%' }}>
        {error && <div className="iq-alert iq-alert-error" style={{ marginBottom: 16 }}>{error}</div>}

        {exercises.map((ex, exIdx) => {
          const exSets = sets.filter(s => s.exerciseName === ex.name)
          const defaultSets = ex.sets ?? 3

          return (
            <div key={ex.id ?? exIdx} className="iq-card" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--iq-text-primary)' }}>{ex.name}</h3>
                  <div style={{ fontSize: 13, color: 'var(--iq-text-muted)', marginTop: 2 }}>
                    Target: {ex.sets ?? '—'} × {ex.reps ?? '—'} · Rest: {ex.rest_sec ?? 90}s
                  </div>
                </div>
                <span style={{ fontSize: 22 }}>{exIdx + 1}/{exercises.length}</span>
              </div>

              {/* Set rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {/* Header */}
                <div className="iq-set-row" style={{ padding: '4px 0', borderBottom: '1px solid var(--iq-border)' }}>
                  <span style={{ fontSize: 12, color: 'var(--iq-text-muted)', fontWeight: 600 }}>SET</span>
                  <span style={{ fontSize: 12, color: 'var(--iq-text-muted)', fontWeight: 600 }}>KG</span>
                  <span style={{ fontSize: 12, color: 'var(--iq-text-muted)', fontWeight: 600 }}>REPS</span>
                  <span />
                </div>

                {Array.from({ length: defaultSets }).map((_, setIdx) => {
                  const setNum = setIdx + 1
                  const logged = exSets.find(s => s.setNumber === setNum)
                  return (
                    <SetRow
                      key={setNum}
                      setNumber={setNum}
                      logged={logged}
                      restSec={ex.rest_sec ?? 90}
                      onLog={(w, r) => logSet(ex.name, setNum, w, r, ex.rest_sec ?? 90)}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Sticky footer: Live XP ── */}
      <div className="iq-session-footer">
        <div style={{ fontSize: 14, color: 'var(--iq-text-secondary)' }}>
          {sets.length} sets logged
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 22 }}>⚡</span>
          <span style={{ fontSize: 22, fontWeight: 900, color: 'var(--iq-gold)' }}>+{liveXP}</span>
          <span style={{ fontSize: 14, color: 'var(--iq-text-muted)' }}>XP so far</span>
        </div>
      </div>

      {/* ── Session Summary Modal ── */}
      {summary && <SummaryModal summary={summary} workout={workout} elapsed={elapsed} />}
    </div>
  )
}

// ─── Set Row (inline form) ──────────────────────────────────────────────────
function SetRow({ setNumber, logged, restSec, onLog }) {
  const [kg, setKg]   = useState('')
  const [reps, setReps] = useState('')

  if (logged) {
    return (
      <div className="iq-set-row" style={{ background: logged.isPR ? 'rgba(245,158,11,0.08)' : 'rgba(34,197,94,0.05)', borderRadius: 'var(--iq-radius-sm)' }}>
        <span style={{ fontWeight: 700, color: 'var(--iq-text-muted)' }}>#{setNumber}</span>
        <span style={{ fontWeight: 700 }}>{logged.weightKg} kg</span>
        <span style={{ fontWeight: 700 }}>{logged.reps}</span>
        <span style={{ fontSize: 16 }}>{logged.isPR ? '🔥 PR' : '✅'}</span>
      </div>
    )
  }

  return (
    <div className="iq-set-row">
      <span style={{ fontWeight: 700, color: 'var(--iq-text-muted)', fontSize: 14 }}>#{setNumber}</span>
      <input
        type="number" value={kg} onChange={e => setKg(e.target.value)}
        placeholder="0" step="0.5" min="0"
        className="iq-input" style={{ padding: '8px 10px', fontSize: 14 }}
      />
      <input
        type="number" value={reps} onChange={e => setReps(e.target.value)}
        placeholder="0" min="1"
        className="iq-input" style={{ padding: '8px 10px', fontSize: 14 }}
      />
      <button
        onClick={() => { if (kg && reps) onLog(kg, reps) }}
        disabled={!kg || !reps}
        className="iq-btn iq-btn-primary iq-btn-sm"
      >
        Log ✓
      </button>
    </div>
  )
}

// ─── Summary Modal ──────────────────────────────────────────────────────────
function SummaryModal({ summary, workout, elapsed }) {
  const { xpBreakdown = {}, prsHit = [], badgesEarned = [], rankChanged, newRank } = summary

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,6,23,0.9)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div className="iq-card iq-animate-in" style={{ maxWidth: 480, width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: 60, marginBottom: 12 }}>🏆</div>
        <h2 style={{ fontSize: 26, fontWeight: 900, marginBottom: 4, color: 'var(--iq-text-primary)' }}>Workout Complete!</h2>
        <p style={{ color: 'var(--iq-text-secondary)', marginBottom: 24 }}>{workout?.title}</p>

        {/* XP breakdown */}
        <div style={{ background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius)', padding: 20, marginBottom: 20, textAlign: 'left' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--iq-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>XP Earned</div>
          {Object.entries(xpBreakdown).map(([k, v]) => v > 0 && (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 14 }}>
              <span style={{ color: 'var(--iq-text-secondary)', textTransform: 'capitalize' }}>{k.replace(/_/g,' ')}</span>
              <span style={{ fontWeight: 700, color: 'var(--iq-gold)' }}>+{v} XP</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--iq-border-subtle)', marginTop: 8 }}>
            <span style={{ fontWeight: 800 }}>Total</span>
            <span style={{ fontWeight: 900, fontSize: 20, color: 'var(--iq-gold)' }}>
              +{Object.values(xpBreakdown).reduce((a,b) => a+b, 0)} XP
            </span>
          </div>
        </div>

        {/* PRs */}
        {prsHit.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--iq-text-secondary)', marginBottom: 8 }}>🔥 Personal Records</div>
            {prsHit.map((pr, i) => (
              <div key={i} style={{ fontSize: 14, color: 'var(--iq-gold)', fontWeight: 700 }}>
                {pr.exercise} — {pr.weightKg}kg × {pr.reps}
              </div>
            ))}
          </div>
        )}

        {/* Rank up */}
        {rankChanged && (
          <div style={{ background: 'var(--iq-gold-glow)', border: '1px solid var(--iq-gold)', borderRadius: 'var(--iq-radius)', padding: 14, marginBottom: 16 }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>⬆️</div>
            <div style={{ fontWeight: 800, color: 'var(--iq-gold)' }}>Rank Up! → {newRank}</div>
          </div>
        )}

        {/* Badges */}
        {badgesEarned.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--iq-text-secondary)', marginBottom: 8 }}>🏅 Badges Earned</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              {badgesEarned.map((b,i) => (
                <span key={i} style={{ padding: '4px 12px', background: 'var(--iq-gold-glow)', color: 'var(--iq-gold)', border: '1px solid var(--iq-gold)', borderRadius: 999, fontSize: 13, fontWeight: 700 }}>
                  {b.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <a href="/workouts" className="iq-btn iq-btn-primary iq-btn-full" style={{ marginBottom: 10, display: 'flex', justifyContent: 'center' }}>
          Back to Workouts
        </a>
        <a href="/dashboard" className="iq-btn iq-btn-ghost iq-btn-full" style={{ display: 'flex', justifyContent: 'center' }}>
          View Dashboard
        </a>
      </div>
    </div>
  )
}
