import { createClient } from '@/lib/supabase/server'
import { getLiveChallenges, getUserChallengeEntries } from '@/lib/repositories/challenge'
import { formatCountdown } from '@/lib/utils/formatters'
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Trophy, Clock, Target, CheckCircle2, CheckCircle } from 'lucide-react'

export const metadata = { title: 'Challenges — IronQuest' }

const DIFF_ICONS = { easy: '🟢', medium: '🟡', hard: '🔴', boss: '💀' }
const DIFF_XP    = { easy: 150, medium: 300, hard: 450, boss: 600 }

const getDifficultyColor = (diff) => {
  switch (diff) {
    case 'easy': return 'bg-green-500/15 text-green-500 hover:bg-green-500/25 border-green-500/30'
    case 'medium': return 'bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 border-amber-500/30'
    case 'hard': return 'bg-red-500/15 text-red-500 hover:bg-red-500/25 border-red-500/30'
    case 'boss': return 'bg-purple-500/15 text-purple-500 hover:bg-purple-500/25 border-purple-500/30'
    default: return ''
  }
}

function ChallengeCard({ challenge, entry }) {
  const joined    = !!entry
  const completed = entry?.completed ?? false
  const progress  = entry?.progress ?? {}
  const pct       = typeof progress.percent === 'number' ? progress.percent : (completed ? 100 : 0)
  const expires   = formatCountdown(challenge.expires_at)
  const isExpired = challenge.expires_at && new Date(challenge.expires_at) < new Date()

  return (
    <Card className={`relative overflow-hidden transition-all duration-300 flex flex-col h-full hover:shadow-md hover:border-border/80 ${
      completed ? 'border-green-500/30 bg-green-500/[0.02]' : ''
    }`}>
      {/* Accent Top Border */}
      <div className={`absolute top-0 inset-x-0 h-1 ${
        completed ? 'bg-green-500' : 'bg-muted-foreground/20'
      }`} />
      
      <CardContent className="p-5 pt-6 flex-1 flex flex-col gap-4">
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">{DIFF_ICONS[challenge.difficulty] ?? '🟢'}</span>
              <Badge variant="outline" className={`capitalize font-bold border ${getDifficultyColor(challenge.difficulty)}`}>
                {challenge.difficulty}
              </Badge>
              {completed && (
                <Badge variant="outline" className="bg-green-500/15 text-green-500 border-green-500/30 uppercase tracking-widest text-[10px] py-0">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Done
                </Badge>
              )}
            </div>
            <h3 className="text-lg font-bold leading-tight line-clamp-2 pr-2">
              {challenge.title}
            </h3>
          </div>
          <div className="text-right shrink-0">
            <div className="text-2xl font-black text-amber-500 tracking-tight">+{challenge.xp_reward}</div>
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">XP Reward</div>
          </div>
        </div>

        {challenge.description && (
          <p className="text-sm text-muted-foreground line-clamp-3">
            {challenge.description}
          </p>
        )}

        {/* Spacer to push progress/footer to bottom */}
        <div className="flex-1" />

        {joined && (
          <div className="space-y-2 mt-2">
            <div className="flex justify-between text-xs font-semibold text-muted-foreground">
              <span>Progress</span>
              <span>{pct}%</span>
            </div>
            <Progress 
              value={pct} 
              className="h-2 bg-secondary" 
              indicatorClassName={completed ? 'bg-green-500' : 'bg-amber-500'} 
            />
          </div>
        )}
      </CardContent>

      <CardFooter className="p-4 pt-1 flex justify-between items-center bg-card mix-blend-overlay border-t mt-auto">
        <div className={`flex items-center gap-1.5 text-xs font-medium ${isExpired ? 'text-destructive' : 'text-muted-foreground'}`}>
           <Clock className="w-3.5 h-3.5" /> {expires}
        </div>
        
        {!completed && !isExpired && (
          <form action={`/api/challenges/${challenge.id}/join`} method="POST">
            <Button
              type="submit"
              variant={joined ? "secondary" : "default"}
              size="sm"
              disabled={joined}
              className={`font-semibold ${joined ? '' : 'bg-amber-500 hover:bg-amber-400 text-slate-900'}`}
            >
              {joined ? <><CheckCircle className="w-4 h-4 mr-1.5" /> Joined</> : 'Join Challenge'}
            </Button>
          </form>
        )}
        
        {completed && (
          <span className="text-sm font-bold text-green-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Completed!
          </span>
        )}
      </CardFooter>
    </Card>
  )
}

export default async function ChallengesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [challenges, entries] = await Promise.all([
    getLiveChallenges().catch(() => []),
    getUserChallengeEntries(user.id).catch(() => []),
  ])

  const entryMap = Object.fromEntries(entries.map(e => [e.challenge_id, e]))
  const joined    = challenges.filter(c => entryMap[c.id])
  const available = challenges.filter(c => !entryMap[c.id])

  return (
    <div className="animate-in fade-in duration-500 p-2 sm:p-0 mb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Target className="w-8 h-8 text-amber-500" /> Challenges
          </h1>
          <p className="text-muted-foreground mt-2 font-medium">
            {challenges.length} active challenges · {joined.length} joined
          </p>
        </div>
        
        <div className="flex flex-wrap gap-2 md:max-w-xs">
          {Object.entries(DIFF_ICONS).map(([d, icon]) => (
            <Badge key={d} variant="outline" className={`py-1 text-xs font-bold border-2 ${getDifficultyColor(d)}`}>
              {icon} {d} <span className="opacity-70 ml-1">· +{DIFF_XP[d]} XP</span>
            </Badge>
          ))}
        </div>
      </div>

      {challenges.length === 0 ? (
        <Card className="border-dashed bg-muted/50">
          <CardContent className="flex flex-col items-center justify-center p-16 text-center text-muted-foreground">
            <Trophy className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <p className="text-lg font-bold text-foreground">No active challenges right now</p>
            <p className="mt-1">Check back soon for new objectives!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-12">
          {/* Active Challenges */}
          {joined.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                ⚔️ Your Active Challenges
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {joined.map(c => <ChallengeCard key={c.id} challenge={c} entry={entryMap[c.id]} />)}
              </div>
            </div>
          )}

          {/* Available Challenges */}
          {available.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2 pt-4">
                🎯 Available Challenges
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {available.map(c => <ChallengeCard key={c.id} challenge={c} entry={null} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
