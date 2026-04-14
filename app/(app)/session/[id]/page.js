import { createClient } from '@/lib/supabase/server'
import { getWorkoutById } from '@/lib/repositories/workout'
import { notFound, redirect } from 'next/navigation'
import SessionClient from './SessionClient'

export async function generateMetadata({ params }) {
  return { title: 'Active Session — IronQuest' }
}

export default async function SessionPage({ params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Lookup: is `id` a session ID (existing) or a workout ID (start new)?
  // Convention: /session/[workoutId]/start → create; /session/[sessionId] → resume
  const { data: existingSession } = await supabase
    .from('workout_sessions')
    .select('*, workout_sessions_sets:session_sets(*)')
    .eq('id', id)
    .eq('user_id', user.id)
    .is('completed_at', null)
    .maybeSingle()

  let session = existingSession
  let workout = null

  if (session) {
    // Resume existing session
    workout = await getWorkoutById(session.workout_id).catch(() => null)
  } else {
    // `id` is a workout ID — start a new session
    workout = await getWorkoutById(id).catch(() => null)
    if (!workout) notFound()

    // Rank gate check
    const { data: profile } = await supabase
      .from('profiles').select('rank_tier').eq('id', user.id).single()

    const RANK_ORDER = ['bronze','silver','gold','platinum','diamond','legend']
    const userIdx    = RANK_ORDER.indexOf(profile?.rank_tier ?? 'bronze')
    const reqIdx     = RANK_ORDER.indexOf(workout.rank_required ?? 'bronze')
    if (reqIdx > userIdx) redirect('/workouts')

    // Create session
    const { data: newSession, error } = await supabase
      .from('workout_sessions')
      .insert({ user_id: user.id, workout_id: workout.id })
      .select('*')
      .single()

    if (error) redirect('/workouts')
    session = newSession
  }

  const { data: profile } = await supabase
    .from('profiles').select('rank_tier').eq('id', user.id).single()

  const initialSets = (session?.session_sets ?? []).map(s => ({
    exerciseName: s.exercise_name,
    setNumber:    s.set_number,
    weightKg:     s.weight_kg,
    reps:         s.reps,
    isPR:         s.is_pr,
    _key:         `${s.exercise_name}-${s.set_number}`,
  }))

  return (
    <SessionClient
      workout={workout}
      session={{ id: session.id }}
      initialSets={initialSets}
      userRank={profile?.rank_tier ?? 'bronze'}
    />
  )
}
