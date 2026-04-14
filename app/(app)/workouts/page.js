import { createClient } from '@/lib/supabase/server'
import { getPublishedWorkouts } from '@/lib/repositories/workout'
import { getRankColor, RANK_THRESHOLDS } from '@/lib/utils/constants'
import { formatMinutes } from '@/lib/utils/formatters'
import Link from 'next/link'

export const metadata = { title: 'Workouts — IronQuest' }

const RANK_ORDER = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'legend']
const MUSCLE_LABELS = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps',
  triceps: 'Triceps', legs: 'Legs', glutes: 'Glutes', core: 'Core',
  cardio: 'Cardio', full_body: 'Full Body'
}

function WorkoutCard({ workout, userRankIndex }) {
  const workoutRankIndex = RANK_ORDER.indexOf(workout.rank_required ?? 'bronze')
  const isLocked = workoutRankIndex > userRankIndex
  const rankColor = getRankColor(workout.rank_required ?? 'bronze')
  const diffColors = { easy: '#22c55e', medium: '#f59e0b', hard: '#ef4444', boss: '#a855f7' }

  return (
    <div className={`iq-workout-card ${isLocked ? 'iq-workout-card-locked' : ''}`}>
      {/* Header band */}
      <div style={{
        height: 6, background: isLocked
          ? 'var(--iq-border)'
          : `linear-gradient(90deg, ${rankColor}88, ${rankColor})`
      }} />

      <div style={{ padding: '20px 20px 16px' }}>
        {/* Title row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10, gap: 8 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: isLocked ? 'var(--iq-text-muted)' : 'var(--iq-text-primary)', lineHeight: 1.3 }}>
            {isLocked && '🔒 '}{workout.title}
          </h3>
          <span className={`iq-badge iq-badge-${workout.difficulty ?? 'easy'}`} style={{ flexShrink: 0 }}>
            {workout.difficulty}
          </span>
        </div>

        {/* Description */}
        {workout.description && (
          <p style={{ fontSize: 13, color: 'var(--iq-text-muted)', marginBottom: 12, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {workout.description}
          </p>
        )}

        {/* Muscle groups */}
        {workout.muscle_groups?.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
            {workout.muscle_groups.slice(0, 3).map(m => (
              <span key={m} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'var(--iq-bg-input)', color: 'var(--iq-text-muted)', border: '1px solid var(--iq-border-subtle)', fontWeight: 500 }}>
                {MUSCLE_LABELS[m] ?? m}
              </span>
            ))}
            {workout.muscle_groups.length > 3 && (
              <span style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>+{workout.muscle_groups.length - 3}</span>
            )}
          </div>
        )}

        {/* Stats row */}
        <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--iq-text-secondary)', borderTop: '1px solid var(--iq-border-subtle)', paddingTop: 14, marginTop: 'auto' }}>
          <span>⏱ {formatMinutes(workout.duration_min)}</span>
          <span>🏋️ {workout.workout_exercises?.length ?? 0} exercises</span>
          <span style={{ marginLeft: 'auto', color: 'var(--iq-gold)', fontWeight: 700 }}>+{workout.xp_reward} XP</span>
        </div>
      </div>

      {/* Lock overlay */}
      {isLocked ? (
        <div style={{ padding: '0 20px 16px' }}>
          <div style={{ padding: '8px 12px', background: 'rgba(245,158,11,0.08)', borderRadius: 'var(--iq-radius-sm)', border: '1px solid rgba(245,158,11,0.2)', fontSize: 12, color: 'var(--iq-gold)', textAlign: 'center' }}>
            🔒 Requires <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>{workout.rank_required}</span> rank to unlock
          </div>
        </div>
      ) : (
        <div style={{ padding: '0 20px 16px' }}>
          <Link href={`/session/${workout.id}/start`} className="iq-btn iq-btn-primary iq-btn-full" style={{ fontSize: 14 }}>
            Start Workout ⚡
          </Link>
        </div>
      )}
    </div>
  )
}

export default async function WorkoutsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles').select('rank_tier').eq('id', user.id).single()

  const workouts = await getPublishedWorkouts(profile?.rank_tier).catch(() => [])
  const userRankIndex = RANK_ORDER.indexOf(profile?.rank_tier ?? 'bronze')

  // Group by rank tier
  const groups = {}
  for (const tier of RANK_ORDER) {
    const w = workouts.filter(x => (x.rank_required ?? 'bronze') === tier)
    if (w.length > 0) groups[tier] = w
  }

  const totalWorkouts  = workouts.length
  const unlockedCount  = workouts.filter(w => RANK_ORDER.indexOf(w.rank_required ?? 'bronze') <= userRankIndex).length

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">🏋️ Workout Library</h1>
          <p className="iq-page-subtitle">
            {unlockedCount} of {totalWorkouts} workouts available at your rank
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: 'var(--iq-text-muted)' }}>
            Rank tier: <span style={{ color: getRankColor(profile?.rank_tier), fontWeight: 700, textTransform: 'capitalize' }}>{profile?.rank_tier}</span>
          </span>
        </div>
      </div>

      {workouts.length === 0 ? (
        <div className="iq-empty">
          <div className="iq-empty-icon">🏋️</div>
          No workouts published yet.
        </div>
      ) : (
        Object.entries(groups).map(([tier, tierWorkouts]) => (
          <div key={tier} className="iq-section">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <span style={{ fontSize: 20 }}>{RANK_THRESHOLDS[tier]?.emoji}</span>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: getRankColor(tier), textTransform: 'capitalize' }}>
                {tier} Tier
              </h2>
              <span style={{ fontSize: 13, color: 'var(--iq-text-muted)' }}>({tierWorkouts.length} workouts)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
              {tierWorkouts.map(w => (
                <WorkoutCard key={w.id} workout={w} userRankIndex={userRankIndex} />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
