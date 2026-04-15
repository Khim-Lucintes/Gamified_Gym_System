import { createClient } from '@/lib/supabase/server'
import { getRankColor, RANK_THRESHOLDS, BODY_GOAL_LABELS, FOCUS_LABELS } from '@/lib/utils/constants'
import { formatXP, formatDateLong, getInitials, avatarColor } from '@/lib/utils/formatters'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Medal, Flame, Activity, Users, UserPlus, Heart, Check, Trash2, Calendar, Target, Scale, Ruler } from "lucide-react"

export async function generateMetadata({ params }) {
  return { title: `@${params.username} — IronQuest` }
}

export default async function ProfilePage({ params }) {
  const { username } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch target user
  const { data: profile, error } = await supabase
    .from('profiles')
    .select(`
      id, username, rank_tier, rank_sub, total_xp, streak_days,
      body_goal, height_cm, weight_kg, bmi, created_at,
      profile_focuses ( focus ),
      user_badges (
        id, earned_at,
        badge_definitions ( slug, name )
      )
    `)
    .eq('username', username)
    .single()

  if (error || !profile) notFound()

  // Session stats
  const { count: sessionCount } = await supabase
    .from('workout_sessions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', profile.id)
    .not('completed_at', 'is', null)

  const { data: prList } = await supabase
    .from('personal_records')
    .select('exercise_name, weight_kg, reps, achieved_at')
    .eq('user_id', profile.id)
    .order('achieved_at', { ascending: false })
    .limit(6)

  // Follow state
  let followState = 'self'
  if (user && user.id !== profile.id) {
    const [a2b, b2a] = await Promise.all([
      supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('follower_id', user.id).eq('following_id', profile.id),
      supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('follower_id', profile.id).eq('following_id', user.id),
    ])
    const isFollowing = (a2b.count ?? 0) > 0
    const isFollower  = (b2a.count ?? 0) > 0
    followState = isFollowing && isFollower ? 'friends' : isFollowing ? 'following' : isFollower ? 'follower' : 'none'
  }

  // Follower counts
  const [{ count: followerCount }, { count: followingCount }] = await Promise.all([
    supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', profile.id),
    supabase.from('follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', profile.id),
  ])

  const rankColor = getRankColor(profile.rank_tier)
  const thresh    = RANK_THRESHOLDS[profile.rank_tier]
  const xpInTier  = Math.max(0, (profile.total_xp ?? 0) - thresh.min)
  const pct       = Math.min(100, Math.round((xpInTier / (thresh.max - thresh.min)) * 100))
  const bg        = avatarColor(profile.username)
  const initials  = getInitials(profile.username)
  const focuses   = (profile.profile_focuses ?? []).map(f => f.focus)

  const FOLLOW_BTN = {
    self:      null,
    none:      { label: 'Follow', icon: UserPlus, variant: 'default', action: 'follow' },
    following: { label: 'Following', icon: Check, variant: 'outline', action: 'unfollow' },
    follower:  { label: 'Follow Back', icon: UserPlus, variant: 'default', action: 'follow' },
    friends:   { label: 'Friends', icon: Heart, variant: 'outline', action: 'unfollow' },
  }
  const followBtn = FOLLOW_BTN[followState]

  const BADGE_EMOJIS = {
    first_workout: '⚡', streak_7: '🔥', streak_30: '🔥🔥', first_pr: '💥', pr_10: '🏅',
    sessions_50: '⭐', sessions_100: '🌟', rank_silver: '🥈', rank_gold: '🥇',
    rank_platinum: '💎', rank_diamond: '🔷', rank_legend: '👑',
    challenge_first: '🎯', challenge_boss: '💀', volume_100k: '🏋️',
  }

  return (
    <div className="animate-in fade-in duration-500 p-2 sm:p-0 mb-10 space-y-6">
      
      {/* Profile Header Hero */}
      <Card className="relative overflow-hidden border-border" style={{ borderColor: `${rankColor}40` }}>
        <div 
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ background: `linear-gradient(135deg, transparent 0%, ${rankColor} 100%)` }}
        />
        <CardContent className="p-6 md:p-10 flex flex-col md:flex-row gap-8 items-start relative z-10">
          
          {/* Avatar */}
          <Avatar className="h-28 w-28 md:h-36 md:w-36 shrink-0 ring-4 shadow-xl" style={{ ringColor: rankColor, boxShadow: `0 0 30px ${rankColor}40` }}>
            <AvatarFallback className="text-4xl md:text-5xl font-black text-slate-900" style={{ backgroundColor: bg }}>
              {initials}
            </AvatarFallback>
          </Avatar>
          
          {/* Info */}
          <div className="flex-1 min-w-0 w-full">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
              <h1 className="text-3xl font-black truncate text-foreground tracking-tight">
                @{profile.username}
              </h1>
              <Badge variant="outline" className="w-max uppercase tracking-wider font-bold shadow-sm" style={{ borderColor: rankColor, color: rankColor, backgroundColor: `${rankColor}10` }}>
                {thresh.emoji} {profile.rank_tier} {profile.rank_sub}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-x-8 gap-y-4 mb-8 text-sm text-muted-foreground font-medium">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                <span><strong className="text-foreground text-base tracking-tight">{followerCount ?? 0}</strong> followers</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span><strong className="text-foreground text-base tracking-tight">{followingCount ?? 0}</strong> following</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500" />
                <span>Joined <strong className="text-foreground">{formatDateLong(profile.created_at)}</strong></span>
              </div>
            </div>

            {/* Main XP Bar */}
            <div className="max-w-md w-full">
              <div className="flex justify-between items-end mb-2 text-sm">
                <span className="font-semibold text-muted-foreground uppercase tracking-wider text-[11px]">XP Progress</span>
                <span className="font-black text-amber-500">{formatXP(profile.total_xp ?? 0)} XP</span>
              </div>
              <Progress 
                value={pct} 
                className="h-2.5" 
                indicatorClassName="bg-gradient-to-r from-amber-600 to-amber-500" 
              />
            </div>
          </div>

          {/* Action */}
          {followBtn && (
            <div className="w-full md:w-auto shrink-0 pt-2">
               <form action={`/api/follow`} method="POST">
                 <input type="hidden" name="targetUserId" value={profile.id} />
                 <input type="hidden" name="action" value={followBtn.action} />
                 <Button type="submit" variant={followBtn.variant} className="w-full md:w-auto font-bold px-8">
                   <followBtn.icon className="w-4 h-4 mr-2" />
                   {followBtn.label}
                 </Button>
               </form>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-8 xl:grid-cols-[1.2fr_1fr] gap-6">
        
        {/* Left Column */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3">
            <Card>
              <CardContent className="p-4 sm:p-5 flex flex-col items-center justify-center text-center">
                <Activity className="w-5 h-5 text-muted-foreground mb-2" />
                <div className="text-2xl font-black">{sessionCount ?? 0}</div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-1">Workouts</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 sm:p-5 flex flex-col items-center justify-center text-center">
                <Flame className="w-5 h-5 text-orange-500 mb-2" />
                <div className="text-2xl font-black text-orange-500">{profile.streak_days ?? 0}</div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-1">Day Streak</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 sm:p-5 flex flex-col items-center justify-center text-center">
                <Medal className="w-5 h-5 text-amber-500 mb-2" />
                <div className="text-2xl font-black text-amber-500">{formatXP(profile.total_xp ?? 0)}</div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-1">Total XP</div>
              </CardContent>
            </Card>
          </div>

          {/* Body Metrics */}
          {(profile.height_cm || profile.weight_kg) && (
            <Card>
              <CardHeader className="pb-3 border-b border-border/50">
                <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-muted-foreground">
                  <Target className="w-4 h-4" /> Body Metrics
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 flex flex-wrap gap-8">
                {profile.height_cm && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase text-muted-foreground flex items-center gap-1.5"><Ruler className="w-3.5 h-3.5" /> Height</div>
                    <div className="text-lg font-bold">{profile.height_cm} cm</div>
                  </div>
                )}
                {profile.weight_kg && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase text-muted-foreground flex items-center gap-1.5"><Scale className="w-3.5 h-3.5" /> Weight</div>
                    <div className="text-lg font-bold">{profile.weight_kg} kg</div>
                  </div>
                )}
                {profile.bmi && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase text-muted-foreground flex items-center gap-1.5"><Target className="w-3.5 h-3.5" /> BMI</div>
                    <div className="text-lg font-bold">{profile.bmi}</div>
                  </div>
                )}
                {profile.body_goal && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase text-muted-foreground flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" /> Goal</div>
                    <div className="text-lg font-bold text-amber-500 capitalize">{BODY_GOAL_LABELS[profile.body_goal] ?? profile.body_goal}</div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Training Focuses */}
          {focuses.length > 0 && (
            <Card>
              <CardHeader className="pb-3 border-b border-border/50">
                <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-muted-foreground">
                   🎯 Training Focuses
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 flex flex-wrap gap-2">
                {focuses.map(f => (
                  <Badge key={f} variant="secondary" className="px-3 py-1 text-xs font-semibold rounded-full border border-border/50">
                    {FOCUS_LABELS[f] ?? f}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          
          {/* Badges Collection */}
          <Card className="h-auto md:h-full max-h-[400px] flex flex-col">
            <CardHeader className="pb-4 border-b">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                 🏅 Badges <Badge variant="secondary" className="ml-1">{profile.user_badges?.length ?? 0}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 flex-1 overflow-y-auto">
               {profile.user_badges?.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground py-8">
                  <Medal className="w-12 h-12 text-muted/30 mb-3" />
                  <p className="text-sm font-medium">No badges yet.</p>
                  <p className="text-xs mt-1">Start training to earn them!</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {(profile.user_badges ?? []).map(b => (
                    <div key={b.id} className="group relative flex flex-col items-center justify-center p-3 sm:p-4 rounded-xl bg-secondary/30 hover:bg-secondary border transition-colors">
                      <div className="text-3xl mb-2 filter drop-shadow-sm group-hover:scale-110 transition-transform">
                         {BADGE_EMOJIS[b.badge_definitions?.slug] ?? '🏅'}
                      </div>
                      <div className="text-[10px] sm:text-xs font-semibold text-center leading-tight line-clamp-2">
                         {b.badge_definitions?.name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Personal Records */}
          <Card>
            <CardHeader className="pb-2 border-b">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                 💥 Personal Records
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!prList || prList.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-sm font-medium">
                  No PRs recorded yet.
                </div>
              ) : (
                <div className="flex flex-col">
                  {prList.map((pr, i) => (
                    <div key={i} className="flex justify-between items-center px-5 py-4 border-b last:border-0 hover:bg-muted/50 transition-colors">
                      <div>
                        <div className="font-bold text-sm text-foreground">{pr.exercise_name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5 font-medium">{pr.weight_kg} kg × {pr.reps} reps</div>
                      </div>
                      <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 font-black tracking-widest text-[10px] uppercase">
                        🏆 PR
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}
