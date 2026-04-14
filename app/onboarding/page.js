'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { submitOnboardingAction } from '@/app/actions/onboarding'
import {
  calculateBMI, getBMIClass, getIdealWeightRange,
  calculateTDEE, getCalorieTarget, getMacros,
  ftInToCm, lbsToKg, BODY_GOAL_LABELS, CALORIE_OFFSETS
} from '@/lib/utils/constants'

// ─── Step data ────────────────────────────────────────────────────────────────
const GOALS = [
  { value: 'lean_cut',      emoji: '🔥', label: 'Lean Cut',        desc: 'Burn fat, reveal definition', offset: '-500 kcal' },
  { value: 'athletic_lean', emoji: '⚡', label: 'Athletic Lean',    desc: 'Balanced muscle + low fat',   offset: '-200 kcal' },
  { value: 'body_recomp',   emoji: '⚖️', label: 'Body Recomp',    desc: 'Lose fat & build muscle',      offset: 'Maintenance' },
  { value: 'lean_bulk',     emoji: '💪', label: 'Lean Bulk',        desc: 'Gain muscle, minimal fat',    offset: '+250 kcal' },
  { value: 'mass_bulk',     emoji: '🏗️', label: 'Mass Bulk',       desc: 'Maximum muscle & weight',     offset: '+500 kcal' },
  { value: 'maintain',      emoji: '🎯', label: 'Maintain & Tone', desc: 'Keep weight, improve shape',   offset: 'Maintenance' },
]

const FOCUSES = [
  { value: 'build_muscle', label: 'Build Muscle',   emoji: '💪' },
  { value: 'strength',     label: 'Strength',        emoji: '🏋️' },
  { value: 'endurance',    label: 'Endurance',       emoji: '🏃' },
  { value: 'lose_weight',  label: 'Lose Weight',     emoji: '🔥' },
  { value: 'cardio',       label: 'Cardio Health',   emoji: '❤️' },
  { value: 'core',         label: 'Core Stability',  emoji: '🎯' },
  { value: 'flexibility',  label: 'Flexibility',     emoji: '🧘' },
  { value: 'posture',      label: 'Posture',          emoji: '🦴' },
  { value: 'gain_weight',  label: 'Gain Weight',     emoji: '📈' },
]

const TOTAL_STEPS = 4

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [error, setError] = useState(null)
  const [isPending, setIsPending] = useState(false)

  // Step 1 — Identity
  const [username, setUsername] = useState('')

  // Step 2 — Goal
  const [goal, setGoal] = useState('')

  // Step 3 — Focuses
  const [focuses, setFocuses] = useState([])

  // Step 4 — Metrics
  const [unit, setUnit] = useState('metric')
  const [heightCm, setHeightCm] = useState('')
  const [heightFt, setHeightFt] = useState('')
  const [heightIn, setHeightIn] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [weightLbs, setWeightLbs] = useState('')

  // Live BMI
  const [bmi, setBmi] = useState(null)
  const [bmiClass, setBmiClass] = useState(null)

  useEffect(() => {
    const h = unit === 'metric' ? parseFloat(heightCm) : ftInToCm(parseFloat(heightFt) || 0, parseFloat(heightIn) || 0)
    const w = unit === 'metric' ? parseFloat(weightKg)  : lbsToKg(parseFloat(weightLbs) || 0)
    if (h > 100 && w > 20) {
      const b = calculateBMI(w, h)
      setBmi(b)
      setBmiClass(getBMIClass(b))
    } else {
      setBmi(null)
      setBmiClass(null)
    }
  }, [unit, heightCm, heightFt, heightIn, weightKg, weightLbs])

  const toggleFocus = (v) => setFocuses(prev =>
    prev.includes(v) ? prev.filter(f => f !== v) : [...prev, v]
  )

  const canProceed = () => {
    if (step === 1) return username.trim().length >= 3 && /^\w+$/.test(username)
    if (step === 2) return !!goal
    if (step === 3) return focuses.length >= 1
    if (step === 4) return bmi !== null
    return false
  }

  const handleNext = () => {
    if (!canProceed()) { setError('Please complete this step before continuing.'); return }
    setError(null)
    if (step < TOTAL_STEPS) setStep(s => s + 1)
    else handleSubmit()
  }

  const handleSubmit = async () => {
    setIsPending(true)
    setError(null)
    const h = unit === 'metric' ? parseFloat(heightCm) : ftInToCm(parseFloat(heightFt) || 0, parseFloat(heightIn) || 0)
    const w = unit === 'metric' ? parseFloat(weightKg)  : lbsToKg(parseFloat(weightLbs) || 0)
    const fd = new FormData()
    fd.append('username', username)
    fd.append('bodyGoal', goal)
    fd.append('heightCm', h)
    fd.append('weightKg', w)
    fd.append('unitSystem', unit)
    focuses.forEach(f => fd.append('focusAreas', f))
    const result = await submitOnboardingAction(null, fd)
    if (result?.error) { setError(result.error); setIsPending(false) }
    else router.push('/dashboard')
  }

  // Plan result (step 4 summary)
  const h = unit === 'metric' ? parseFloat(heightCm) : ftInToCm(parseFloat(heightFt) || 0, parseFloat(heightIn) || 0)
  const w = unit === 'metric' ? parseFloat(weightKg)  : lbsToKg(parseFloat(weightLbs) || 0)
  const tdee    = (h && w) ? calculateTDEE(w, h) : null
  const kcalTarget = (tdee && goal) ? getCalorieTarget(tdee, goal) : null
  const macros     = kcalTarget ? getMacros(kcalTarget) : null
  const idealRange = h ? getIdealWeightRange(h) : null

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--iq-bg-base)', padding: '24px',
      backgroundImage: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(245,158,11,0.06), transparent)'
    }}>
      <div style={{ width: '100%', maxWidth: 540 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: 'linear-gradient(135deg, #f59e0b, #b45309)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, fontWeight: 900, color: '#0f172a',
            }}>⚔</div>
            <span style={{ fontWeight: 800, fontSize: 20, color: 'var(--iq-text-primary)' }}>IronQuest</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--iq-text-primary)', marginBottom: 6 }}>
            {step === 1 && 'Choose your name'}
            {step === 2 && 'What\'s your main goal?'}
            {step === 3 && 'Select your focuses'}
            {step === 4 && 'Your body metrics'}
          </h1>
          <p style={{ color: 'var(--iq-text-secondary)', fontSize: 14 }}>
            Step {step} of {TOTAL_STEPS}
          </p>
        </div>

        {/* Step progress dots */}
        <div className="iq-step-indicator">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div
              key={i}
              className={`iq-step-dot ${i + 1 < step ? 'iq-step-dot-done' : i + 1 === step ? 'iq-step-dot-active' : 'iq-step-dot-idle'}`}
            />
          ))}
        </div>

        {/* Card */}
        <div className="iq-card iq-animate-in" key={step}>
          {error && <div className="iq-alert iq-alert-error" style={{ marginBottom: 20 }}>{error}</div>}

          {/* ── Step 1: Username ── */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="iq-field">
                <label className="iq-label" htmlFor="username">Your warrior name</label>
                <input
                  id="username" type="text" value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="e.g. IronLift99"
                  pattern="^\w+$" maxLength={30}
                  className="iq-input" style={{ fontSize: 18, fontWeight: 600 }}
                />
                <span style={{ fontSize: 12, color: 'var(--iq-text-muted)' }}>
                  Letters, numbers, and underscores only. Min 3 characters.
                </span>
              </div>
              <div style={{ background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius)', padding: 16, border: '1px solid var(--iq-border-subtle)' }}>
                <div style={{ fontSize: 13, color: 'var(--iq-text-secondary)', marginBottom: 8 }}>Your profile will look like:</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color: '#0f172a' }}>
                    {username ? username.slice(0, 2).toUpperCase() : '?'}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--iq-text-primary)' }}>@{username || 'yourname'}</div>
                    <div style={{ fontSize: 12, color: '#cd7f32', fontWeight: 600 }}>Bronze I</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 2: Goal ── */}
          {step === 2 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {GOALS.map(g => (
                <button
                  key={g.value} type="button"
                  onClick={() => setGoal(g.value)}
                  className={`iq-goal-card ${goal === g.value ? 'selected' : ''}`}
                  style={{ background: goal === g.value ? 'var(--iq-gold-glow)' : 'var(--iq-bg-input)' }}
                >
                  <div style={{ fontSize: 28, marginBottom: 8 }}>{g.emoji}</div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--iq-text-primary)', marginBottom: 4 }}>{g.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>{g.desc}</div>
                  <div style={{ fontSize: 11, color: 'var(--iq-gold)', fontWeight: 600, marginTop: 6 }}>{g.offset}</div>
                </button>
              ))}
            </div>
          )}

          {/* ── Step 3: Focuses ── */}
          {step === 3 && (
            <>
              <p style={{ fontSize: 13, color: 'var(--iq-text-secondary)', marginBottom: 16 }}>
                Select all that apply. This shapes your personalized training plan.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {FOCUSES.map(f => (
                  <button
                    key={f.value} type="button"
                    onClick={() => toggleFocus(f.value)}
                    className={`iq-focus-chip ${focuses.includes(f.value) ? 'selected' : ''}`}
                  >
                    {f.emoji} {f.label}
                  </button>
                ))}
              </div>
              {focuses.length > 0 && (
                <div style={{ marginTop: 16, fontSize: 13, color: 'var(--iq-text-muted)' }}>
                  {focuses.length} selected
                </div>
              )}
            </>
          )}

          {/* ── Step 4: Metrics ── */}
          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Unit toggle */}
              <div style={{ display: 'flex', background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius)', padding: 4, gap: 4 }}>
                {['metric', 'imperial'].map(u => (
                  <button
                    key={u} type="button" onClick={() => setUnit(u)}
                    style={{
                      flex: 1, padding: '8px 0', borderRadius: 7, border: 'none', cursor: 'pointer',
                      fontWeight: 600, fontSize: 13,
                      background: unit === u ? 'var(--iq-bg-card)' : 'transparent',
                      color: unit === u ? 'var(--iq-gold)' : 'var(--iq-text-muted)',
                      transition: 'all 0.2s', boxShadow: unit === u ? '0 1px 4px rgba(0,0,0,0.3)' : 'none'
                    }}
                  >
                    {u.charAt(0).toUpperCase() + u.slice(1)} {u === 'metric' ? '(cm / kg)' : '(ft / lbs)'}
                  </button>
                ))}
              </div>

              {/* Height */}
              {unit === 'metric' ? (
                <div className="iq-field">
                  <label className="iq-label" htmlFor="height-cm">Height (cm)</label>
                  <input id="height-cm" type="number" className="iq-input" value={heightCm} onChange={e => setHeightCm(e.target.value)} placeholder="175" min="100" max="250" />
                </div>
              ) : (
                <div className="iq-field">
                  <label className="iq-label">Height (ft / in)</label>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <input type="number" className="iq-input" value={heightFt} onChange={e => setHeightFt(e.target.value)} placeholder="5" min="3" max="8" style={{ flex: 1 }} />
                    <input type="number" className="iq-input" value={heightIn} onChange={e => setHeightIn(e.target.value)} placeholder="9" min="0" max="11" style={{ flex: 1 }} />
                  </div>
                </div>
              )}

              {/* Weight */}
              {unit === 'metric' ? (
                <div className="iq-field">
                  <label className="iq-label" htmlFor="weight-kg">Weight (kg)</label>
                  <input id="weight-kg" type="number" className="iq-input" value={weightKg} onChange={e => setWeightKg(e.target.value)} placeholder="75" min="30" max="300" step="0.1" />
                </div>
              ) : (
                <div className="iq-field">
                  <label className="iq-label" htmlFor="weight-lbs">Weight (lbs)</label>
                  <input id="weight-lbs" type="number" className="iq-input" value={weightLbs} onChange={e => setWeightLbs(e.target.value)} placeholder="165" min="60" max="660" />
                </div>
              )}

              {/* Live BMI display */}
              {bmi && bmiClass && (
                <div style={{ background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius)', padding: 16, border: `1px solid ${bmiClass.color}30` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--iq-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your BMI</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: bmiClass.color }}>{bmi}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ background: `${bmiClass.color}20`, color: bmiClass.color, border: `1px solid ${bmiClass.color}40`, padding: '4px 12px', borderRadius: 999, fontSize: 13, fontWeight: 700 }}>
                        {bmiClass.label}
                      </span>
                      {idealRange && (
                        <div style={{ fontSize: 11, color: 'var(--iq-text-muted)', marginTop: 6 }}>
                          Ideal: {idealRange.low}–{idealRange.high} kg
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ background: 'var(--iq-bg-deep)', height: 8, borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', background: bmiClass.color, borderRadius: 999,
                      width: `${Math.min(100, Math.max(5, (bmi / 40) * 100))}%`
                    }} />
                  </div>
                  {kcalTarget && macros && (
                    <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--iq-border-subtle)' }}>
                      <div style={{ fontSize: 11, color: 'var(--iq-text-muted)', marginBottom: 8 }}>Daily target based on your goal ({BODY_GOAL_LABELS[goal]})</div>
                      <div style={{ display: 'flex', gap: 16 }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--iq-gold)' }}>{kcalTarget.toLocaleString()}</div>
                          <div style={{ fontSize: 10, color: 'var(--iq-text-muted)' }}>kcal</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--iq-text-primary)' }}>{macros.protein}g</div>
                          <div style={{ fontSize: 10, color: 'var(--iq-text-muted)' }}>Protein</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--iq-text-primary)' }}>{macros.carbs}g</div>
                          <div style={{ fontSize: 10, color: 'var(--iq-text-muted)' }}>Carbs</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--iq-text-primary)' }}>{macros.fat}g</div>
                          <div style={{ fontSize: 10, color: 'var(--iq-text-muted)' }}>Fat</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Navigation buttons */}
          <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
            {step > 1 && (
              <button type="button" onClick={() => { setStep(s => s - 1); setError(null) }}
                className="iq-btn iq-btn-ghost"
                style={{ flex: 1 }}
              >
                ← Back
              </button>
            )}
            <button
              type="button" onClick={handleNext} disabled={isPending || !canProceed()}
              className="iq-btn iq-btn-primary"
              style={{ flex: 2 }}
            >
              {isPending ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 16, height: 16, border: '2px solid rgba(15,23,42,0.3)', borderTopColor: '#0f172a', borderRadius: '50%', animation: 'iq-spin 0.8s linear infinite', display: 'inline-block' }} />
                  Saving…
                </span>
              ) : step < TOTAL_STEPS ? `Continue →` : 'Begin My Quest ⚔'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
