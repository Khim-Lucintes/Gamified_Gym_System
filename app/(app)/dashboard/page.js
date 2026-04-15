import { createClient } from '@/lib/supabase/server'
import { getDashboardSummary } from '@/lib/repositories/user'
import { getFriendFeed } from '@/lib/repositories/social'
import { getRankColor, RANK_THRESHOLDS, BODY_GOAL_LABELS } from '@/lib/utils/constants'
import { formatXP, formatVolume, timeAgo, getInitials, avatarColor } from '@/lib/utils/formatters'
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Trophy, Activity, Dumbbell, Award, Zap, Flame, MoveRight, Users } from "lucide-react"

export const metadata = { title: 'Dashboard — IronQuest' }

function StatCard({ label, value, sub, icon: Icon, accent }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">
          {label}
        </CardTitle>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" style={accent ? { color: accent } : {}} />}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight" style={accent ? { color: accent } : {}}>{value}</div>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  )
}

function StreakDots({ days = 0 }) {
  const dots = Array.from({ length: 7 }).map((_, i) => i < days)
  return (
    <div className="flex gap-1.5 items-center">
      {dots.map((active, i) => (
        <div 
          key={i} 
          className={`h-2.5 w-2.5 rounded-full transition-colors ${active ? 'bg-orange-500 shadow-[0_0_6px_rgba(249,115,22,0.6)]' : 'bg-muted'}`} 
        />
      ))}
    </div>
  )
}

const FEED_META = {
  workout_complete:  { icon: '💪', verb: (x) => `completed a workout (+${x} XP)` },
  personal_record:   { icon: '🔥', verb: () => 'hit a new personal record!' },
  streak_7d:         { icon: '🔥', verb: () => 'hit a 7-day streak!' },
  streak_30d:        { icon: '🔥', verb: () => 'hit a 30-day streak!' },
  challenge_complete:{ icon: '🏆', verb: (x) => `crushed a challenge (+${x} XP)` },
  badge_earned:      { icon: '🏅', verb: (_, b) => `earned the "${b}" badge` },
  rank_up_bonus:     { icon: '⬆️', verb: () => 'leveled up their rank!' },
}

function FeedItem({ item }) {
  const meta = FEED_META[item.type] || { icon: '⚡', verb: () => 'earned XP' }
  const bg = avatarColor(item.username)
  const initials = getInitials(item.username)

  return (
    <div className="flex items-start gap-4 border-b last:border-0 py-4">
      <Avatar className="h-9 w-9 border border-border">
        <AvatarFallback className="text-slate-900 font-bold" style={{ backgroundColor: bg }}>
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 space-y-1 min-w-0">
        <p className="text-sm">
          <Link href={`/profile/${item.username}`} className="font-semibold hover:underline">
            @{item.username}
          </Link>{' '}
          <span className="text-muted-foreground">
            {meta.verb(item.xpAmount, item.badgeName)}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {timeAgo(item.createdAt)}
        </p>
      </div>
      <div className="flex-shrink-0 text-xl">{meta.icon}</div>
    </div>
  )
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [summary, feed, { data: liveChallenges }] = await Promise.all([
    getDashboardSummary(user.id).catch(() => null),
    getFriendFeed(user.id, 12).catch(() => []),
    supabase.from('challenges').select('id,title,xp_reward,difficulty,expires_at').eq('status', 'live').limit(3),
  ])

  if (!summary) return (
    <div className="p-6">
      <Card className="border-warning bg-warning/10 text-destructive">
        <CardContent className="p-4 text-sm font-medium">Could not load your dashboard data. Please refresh.</CardContent>
      </Card>
    </div>
  )

  const rankTier  = summary.rank_tier ?? 'bronze'
  const totalXP   = summary.total_xp  ?? 0
  const thresh    = RANK_THRESHOLDS[rankTier]
  const xpInTier  = Math.max(0, totalXP - thresh.min)
  const tierRange = thresh.max - thresh.min
  const pct       = tierRange > 0 ? Math.min(100, Math.round((xpInTier / tierRange) * 100)) : 100
  const rankColor = getRankColor(rankTier)
  const streak    = summary.streak_days ?? 0

  const getDifficultyColor = (diff) => {
    switch (diff) {
      case 'easy': return 'bg-green-500/15 text-green-500 hover:bg-green-500/25 border-green-500/30'
      case 'medium': return 'bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 border-amber-500/30'
      case 'hard': return 'bg-red-500/15 text-red-500 hover:bg-red-500/25 border-red-500/30'
      case 'boss': return 'bg-purple-500/15 text-purple-500 hover:bg-purple-500/25 border-purple-500/30'
      default: return ''
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 p-2 sm:p-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, <span style={{ color: rankColor }}>@{summary.username}</span> 👋
          </h1>
          <p className="text-muted-foreground mt-1">
             {summary.body_goal ? `Goal: ${BODY_GOAL_LABELS[summary.body_goal] ?? summary.body_goal}` : 'Ready to earn some XP?'}
          </p>
        </div>
        <Button asChild size="lg" className="bg-amber-500 text-slate-900 hover:bg-amber-400 font-bold shadow-[0_4px_12px_rgba(245,158,11,0.2)]">
          <Link href="/workouts"><Zap className="mr-2 h-5 w-5 fill-current" /> Start Workout</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          
          {/* Rank & XP Hero Card */}
          <Card className="relative overflow-hidden border-border bg-gradient-to-br from-card to-secondary/30">
            <div 
              className="absolute -right-10 -top-10 h-48 w-48 rounded-full opacity-[0.06] pointer-events-none" 
              style={{ background: rankColor }} 
            />
            <CardContent className="p-6 sm:p-8">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Current Rank
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-black capitalize tracking-tight" style={{ color: rankColor }}>
                    {thresh.emoji} {summary.rank_tier} {summary.rank_sub}
                  </h2>
                  <p className="text-sm text-foreground/70 mt-1 font-medium">
                    {pct}% through this tier
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-3xl sm:text-4xl font-black tracking-tight">
                    {formatXP(totalXP)}
                  </div>
                  <div className="text-sm font-bold text-amber-500 tracking-wide uppercase mt-0.5">XP Total</div>
                </div>
              </div>

              <div className="space-y-2 mt-4">
                <Progress 
                  value={pct} 
                  className="h-3" 
                  indicatorClassName="bg-gradient-to-r from-amber-600 to-amber-500 relative after:absolute after:inset-0 after:bg-gradient-to-r after:from-transparent after:via-white/20 after:to-transparent after:animate-in"
                />
                <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                  <span>{thresh.min.toLocaleString()} XP</span>
                  <span>{thresh.max === 300000 ? 'MAX' : thresh.max.toLocaleString() + ' XP'}</span>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-2xl drop-shadow-sm">🔥</span>
                  <div>
                    <p className="text-sm font-bold">
                       {streak}-day streak
                    </p>
                    <div className="mt-1.5">
                       <StreakDots days={Math.min(streak, 7)} />
                    </div>
                  </div>
                </div>
                {streak >= 7 && (
                  <Badge variant="outline" className="bg-orange-500/10 text-orange-500 border-orange-500/20 px-3 py-1 text-xs">
                    <Flame className="w-3.5 h-3.5 mr-1 fill-current" /> On fire!
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Workouts" icon={Activity} value={summary.total_sessions ?? 0} sub="All-time sessions" />
            <StatCard label="Total Volume" icon={Dumbbell} value={formatVolume(summary.total_volume_kg)} sub="Moved all-time" />
            <StatCard label="Personal Records" icon={Award} value={summary.total_prs ?? 0} sub="PRs set" accent="var(--iq-gold)" />
          </div>

          {/* Live Challenges */}
          {liveChallenges && liveChallenges.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg flex items-center gap-2 font-bold">
                  <Trophy className="w-5 h-5 text-amber-500" /> Active Challenges
                </CardTitle>
                <Button variant="link" asChild className="text-amber-500 p-0 h-auto font-semibold">
                  <Link href="/challenges">View All <MoveRight className="w-4 h-4 ml-1" /></Link>
                </Button>
              </CardHeader>
              <CardContent className="grid gap-3 pt-4">
                {liveChallenges.map(c => (
                  <Link key={c.id} href="/challenges" className="group rounded-xl border bg-card p-3 sm:px-4 sm:py-3 transition-all hover:bg-accent hover:border-amber-500/50 hover:shadow-sm">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <Badge variant="outline" className={`shrink-0 capitalize font-bold text-[10px] sm:text-xs ${getDifficultyColor(c.difficulty ?? 'easy')}`}>
                          {c.difficulty}
                        </Badge>
                        <span className="font-semibold text-sm truncate">{c.title}</span>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-amber-500">+{c.xp_reward} XP</span>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column: Friend feed */}
        <div className="lg:sticky lg:top-8">
           <Card className="h-full">
             <CardHeader className="pb-3 border-b">
               <CardTitle className="text-lg flex items-center gap-2 font-bold">
                 <Users className="w-5 h-5 text-blue-400" /> Friend Activity
               </CardTitle>
             </CardHeader>
             <CardContent className="p-0">
               {feed.length === 0 ? (
                 <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                   <Users className="h-10 w-10 text-muted-foreground/30 mb-3" />
                   <p className="text-sm">No recent activity from friends.</p>
                   <Button variant="link" asChild className="text-amber-500 mt-2 font-medium">
                     <Link href="/leaderboard">Find players on the Leaderboard</Link>
                   </Button>
                 </div>
               ) : (
                 <div className="px-6">
                    {feed.map(item => <FeedItem key={item.id} item={item} />)}
                 </div>
               )}
             </CardContent>
           </Card>
        </div>

      </div>
    </div>
  )
}
