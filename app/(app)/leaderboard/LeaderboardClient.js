'use client'

import { useState, useEffect } from 'react'
import { getRankColor, RANK_THRESHOLDS } from '@/lib/utils/constants'
import { formatXP, getInitials, avatarColor } from '@/lib/utils/formatters'
import Link from 'next/link'
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, Medal, Crown } from 'lucide-react'

const PERIODS = ['weekly', 'monthly', 'alltime']
const SCOPES  = ['global', 'rank', 'friends']

const PERIOD_LABELS = { weekly: 'This Week', monthly: 'This Month', alltime: 'All Time' }
const SCOPE_LABELS  = { global: 'Global', rank: 'My Rank Tier', friends: 'Friends' }

function PodiumSlot({ entry, position }) {
  if (!entry) return null
  const rankColor = getRankColor(entry.rank_tier)
  const bg        = avatarColor(entry.username)
  const initials  = getInitials(entry.username)
  const heights   = { 1: 140, 2: 110, 3: 86 }
  const platH     = heights[position] ?? 86
  const crowns    = { 1: <Crown className="w-6 h-6 text-amber-500 mb-2 drop-shadow" />, 2: <span className="text-2xl mb-1">🥈</span>, 3: <span className="text-2xl mb-1">🥉</span> }

  return (
    <div className="flex flex-col items-center justify-end px-1 sm:px-2 w-1/3 max-w-[120px]" style={{ order: position === 1 ? 0 : position === 2 ? -1 : 1 }}>
      {crowns[position]}
      
      <Avatar className="h-12 w-12 sm:h-16 sm:w-16 mb-3 ring-4 shadow-lg z-10 bg-background" style={{ ringColor: rankColor, boxShadow: `0 0 16px ${rankColor}40` }}>
        <AvatarFallback className="font-black text-slate-900" style={{ backgroundColor: bg }}>
          {initials}
        </AvatarFallback>
      </Avatar>
      
      <div className="text-center w-full mb-3 hidden sm:block">
        <div className="font-bold text-xs sm:text-sm truncate px-1">@{entry.username}</div>
        <div className="text-[10px] font-bold uppercase tracking-wider mt-0.5 filter drop-shadow-sm" style={{ color: rankColor }}>
          {entry.rank_tier}
        </div>
        <div className="text-xs font-black text-amber-500 mt-1 truncate">
          {formatXP(entry.xp_this_week ?? entry.xp_this_period ?? entry.total_xp ?? 0)} XP
        </div>
      </div>
      
      {/* Mobile only names just inside or above podium to save space */}
      <div className="text-center w-full mb-2 block sm:hidden">
        <div className="font-bold text-[10px] truncate">@{entry.username}</div>
      </div>

      <div 
        className="w-full rounded-t-lg flex items-center justify-center text-xl sm:text-2xl font-black shadow-inner border-t border-x border-white/5"
        style={{
          height: platH,
          background: position === 1 
            ? 'linear-gradient(180deg, #f59e0b, #b45309)' 
            : 'linear-gradient(180deg, hsl(var(--muted)), hsl(var(--background)))',
          color: position === 1 ? '#0f172a' : 'hsl(var(--muted-foreground))'
        }}
      >
        {position}
      </div>
    </div>
  )
}

function LeaderboardRow({ entry, position, isYou }) {
  const rankColor = getRankColor(entry.rank_tier)
  const bg        = avatarColor(entry.username)
  const initials  = getInitials(entry.username)
  const posLabel  = position === 1 ? '1st' : position === 2 ? '2nd' : position === 3 ? '3rd' : `#${position}`

  return (
    <div className={`flex items-center gap-3 sm:gap-4 p-3 sm:px-6 sm:py-4 border-b last:border-0 transition-colors hover:bg-muted/30 ${isYou ? 'bg-primary/5 hover:bg-primary/10' : ''}`}>
      <div className={`w-8 sm:w-12 text-right font-bold text-sm sm:text-base shrink-0 ${position <= 3 ? 'text-amber-500' : 'text-muted-foreground'}`}>
        {posLabel}
      </div>
      
      <Avatar className="h-9 w-9 sm:h-10 sm:w-10 border shrink-0">
        <AvatarFallback className="font-bold text-slate-900" style={{ backgroundColor: bg }}>
          {initials}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm sm:text-base text-foreground flex items-center gap-2">
          <Link href={`/profile/${entry.username}`} className="hover:underline truncate">
            @{entry.username}
          </Link>
          {isYou && <Badge variant="default" className="h-5 px-1.5 text-[9px] uppercase tracking-wider font-black">You</Badge>}
        </div>
        <div className="text-xs font-semibold capitalize mt-0.5" style={{ color: rankColor }}>
          {entry.rank_tier} {entry.rank_sub}
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="font-black text-base sm:text-lg text-foreground tracking-tight">
          {formatXP(entry.xp_this_week ?? entry.xp_this_period ?? entry.total_xp ?? 0)}
        </div>
        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">XP</div>
      </div>
    </div>
  )
}

export default function LeaderboardClient({ initialData, currentUserId, userRank }) {
  const [period, setPeriod] = useState('weekly')
  const [scope,  setScope]  = useState('global')
  const [rows,   setRows]   = useState(initialData ?? [])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/leaderboard?period=${period}&scope=${scope}`)
      .then(r => r.json())
      .then(d => { setRows(d.rows ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [period, scope])

  const podium = rows.slice(0, 3)
  const list   = rows.slice(3)
  const youRow = rows.find(r => r.id === currentUserId || r.user_id === currentUserId)
  const youPos = youRow ? rows.indexOf(youRow) + 1 : null
  const aboveYou = youPos && youPos > 1 ? rows[youPos - 2] : null
  const xpGap = aboveYou ? ((aboveYou.xp_this_week ?? aboveYou.xp_this_period ?? aboveYou.total_xp ?? 0) - (youRow?.xp_this_week ?? youRow?.xp_this_period ?? youRow?.total_xp ?? 0)) : null

  return (
    <div className="animate-in fade-in duration-500 p-2 sm:p-0 mb-10">
      <div className="mb-8">
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
          <TrendingUp className="w-8 h-8 text-amber-500" /> Leaderboard
        </h1>
        <p className="text-muted-foreground mt-2 font-medium">Compete against the best. Prove your grind.</p>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <Tabs value={period} onValueChange={setPeriod} className="w-full md:w-auto">
          <TabsList className="grid w-full grid-cols-3">
            {PERIODS.map(p => (
              <TabsTrigger key={p} value={p} className="text-xs sm:text-sm font-bold">
                {PERIOD_LABELS[p]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Tabs value={scope} onValueChange={setScope} className="w-full md:w-auto">
          <TabsList className="grid w-full grid-cols-3">
            {SCOPES.map(s => (
               <TabsTrigger key={s} value={s} className="text-xs sm:text-sm font-bold">
                 {SCOPE_LABELS[s]}
               </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-muted-foreground">
          <div className="w-8 h-8 border-4 border-muted border-t-amber-500 rounded-full animate-spin mb-4" />
          <p className="font-semibold">Loading leaderboard...</p>
        </div>
      ) : rows.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Medal className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-bold">No data yet</h3>
            <p className="text-muted-foreground mt-2">Log some workouts to appear here!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Podium */}
          {podium.length >= 3 && (
            <Card className="overflow-hidden border-border/60 bg-gradient-to-b from-background to-muted/20">
              <div className="p-6 pb-0 flex justify-center items-end gap-2 sm:gap-6 pt-10">
                <PodiumSlot entry={podium[1]} position={2} />
                <PodiumSlot entry={podium[0]} position={1} />
                <PodiumSlot entry={podium[2]} position={3} />
              </div>
            </Card>
          )}

          {/* You banner */}
          {youRow && youPos && (
            <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
              <div className="text-sm">
                🎯 You are <strong className="text-primary font-black text-base">#{youPos}</strong> on this leaderboard
                {xpGap && xpGap > 0 && <span className="text-muted-foreground ml-1 block sm:inline"> — <strong className="text-foreground">{formatXP(xpGap)} XP</strong> behind #{youPos - 1}</span>}
              </div>
              <Badge variant="default" className="w-fit text-sm font-black px-3 py-1">
                {formatXP(youRow.xp_this_week ?? youRow.xp_this_period ?? youRow.total_xp ?? 0)} XP
              </Badge>
            </div>
          )}

          {/* Ranked list */}
          <Card className="overflow-hidden">
            <div className="flex flex-col">
              {rows.map((row, i) => (
                <LeaderboardRow
                  key={row.id || row.user_id}
                  entry={row}
                  position={i + 1}
                  isYou={row.id === currentUserId || row.user_id === currentUserId}
                />
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
