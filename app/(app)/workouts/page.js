import { createClient } from '@/lib/supabase/server'
import { getPublishedWorkouts } from '@/lib/repositories/workout'
import { getRankColor, RANK_THRESHOLDS } from '@/lib/utils/constants'
import { formatMinutes } from '@/lib/utils/formatters'
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Lock, Clock, Dumbbell, Zap, Play } from 'lucide-react'

export const metadata = { title: 'Workouts — IronQuest' }

const RANK_ORDER = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'legend']
const MUSCLE_LABELS = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps',
  triceps: 'Triceps', legs: 'Legs', glutes: 'Glutes', core: 'Core',
  cardio: 'Cardio', full_body: 'Full Body'
}

const getDifficultyColor = (diff) => {
  switch (diff) {
    case 'easy': return 'bg-green-500/15 text-green-500 hover:bg-green-500/25 border-green-500/30'
    case 'medium': return 'bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 border-amber-500/30'
    case 'hard': return 'bg-red-500/15 text-red-500 hover:bg-red-500/25 border-red-500/30'
    case 'boss': return 'bg-purple-500/15 text-purple-500 hover:bg-purple-500/25 border-purple-500/30'
    default: return ''
  }
}

function WorkoutCard({ workout, userRankIndex }) {
  const workoutRankIndex = RANK_ORDER.indexOf(workout.rank_required ?? 'bronze')
  const isLocked = workoutRankIndex > userRankIndex
  const rankColor = getRankColor(workout.rank_required ?? 'bronze')

  return (
    <Card className={`relative overflow-hidden transition-all duration-300 flex flex-col h-full ${
      isLocked 
        ? 'opacity-70 grayscale-[20%]' 
        : 'hover:border-amber-500/50 hover:shadow-lg hover:-translate-y-1'
    }`}>
      {/* Header band */}
      <div 
        className="h-1.5 w-full absolute top-0 left-0" 
        style={{ background: isLocked ? 'var(--border)' : `linear-gradient(90deg, ${rankColor}88, ${rankColor})` }} 
      />

      <CardContent className="p-5 pt-6 flex-1 flex flex-col">
        <div className="flex justify-between items-start gap-3 mb-3">
          <h3 className={`text-lg font-bold leading-tight ${isLocked ? 'text-muted-foreground' : 'text-foreground'}`}>
            {workout.title}
          </h3>
          <Badge variant="outline" className={`capitalize shrink-0 font-bold ${getDifficultyColor(workout.difficulty ?? 'easy')}`}>
            {workout.difficulty}
          </Badge>
        </div>

        {workout.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {workout.description}
          </p>
        )}

        {workout.muscle_groups?.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4 mt-auto">
            {workout.muscle_groups.slice(0, 3).map(m => (
              <span key={m} className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-secondary text-secondary-foreground border">
                {MUSCLE_LABELS[m] ?? m}
              </span>
            ))}
            {workout.muscle_groups.length > 3 && (
              <span className="text-[11px] text-muted-foreground mt-0.5 font-medium">
                +{workout.muscle_groups.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground pt-4 mb-2 border-t mt-auto">
          <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {formatMinutes(workout.duration_min)}</span>
          <span className="flex items-center gap-1"><Dumbbell className="w-3.5 h-3.5" /> {workout.workout_exercises?.length ?? 0} exercises</span>
          <span className="ml-auto text-amber-500 font-bold flex items-center gap-1">
            +{workout.xp_reward} XP
          </span>
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0">
        {isLocked ? (
          <div className="w-full rounded-md border border-amber-500/20 bg-amber-500/10 py-2.5 px-3 text-center text-xs font-semibold text-amber-500 flex items-center justify-center gap-1.5">
            <Lock className="w-4 h-4" /> 
            <span>Requires <span className="uppercase tracking-wider font-bold">{workout.rank_required}</span> to unlock</span>
          </div>
        ) : (
          <Button asChild className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold group">
            <Link href={`/session/${workout.id}/start`}>
              <Play className="w-4 h-4 mr-1.5 fill-current transition-transform group-hover:scale-110" /> Start Workout
            </Link>
          </Button>
        )}
      </CardFooter>
    </Card>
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
    <div className="animate-in fade-in duration-500 p-2 sm:p-0 mb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            🏋️ Workout Library
          </h1>
          <p className="text-muted-foreground mt-1">
            {unlockedCount} of {totalWorkouts} workouts available at your rank
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground font-medium">Rank tier:</span>
          <Badge variant="outline" className="capitalize text-sm font-bold border-2" style={{ color: getRankColor(profile?.rank_tier), borderColor: getRankColor(profile?.rank_tier) }}>
            {profile?.rank_tier}
          </Badge>
        </div>
      </div>

      {workouts.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <Dumbbell className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-lg font-medium text-foreground">No workouts published yet</p>
            <p className="text-sm">Check back later or complete a challenge.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-12">
          {Object.entries(groups).map(([tier, tierWorkouts]) => (
            <div key={tier} className="space-y-4">
              <div className="flex items-center gap-3 pb-2 border-b">
                <span className="text-2xl">{RANK_THRESHOLDS[tier]?.emoji}</span>
                <h2 className="text-xl font-bold capitalize" style={{ color: getRankColor(tier) }}>
                  {tier} Tier
                </h2>
                <Badge variant="secondary" className="ml-2 bg-secondary/50">
                  {tierWorkouts.length} {tierWorkouts.length === 1 ? 'workout' : 'workouts'}
                </Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {tierWorkouts.map(w => (
                  <WorkoutCard key={w.id} workout={w} userRankIndex={userRankIndex} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
