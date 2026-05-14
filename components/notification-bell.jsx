'use client'

import { useState, useEffect } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Bell, Trophy, Zap, CheckCircle2, Users } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Badge } from "@/components/ui/badge"

const TYPE_ICONS = {
  badge: <Trophy className="w-4 h-4 text-amber-500" />,
  level_up: <Zap className="w-4 h-4 text-blue-500" />,
  challenge_complete: <CheckCircle2 className="w-4 h-4 text-green-500" />,
  social: <Users className="w-4 h-4 text-purple-500" />,
}

export function NotificationBell({ initialCount = 0, userId }) {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(initialCount)
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications')
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err)
    } finally {
      setLoading(false)
    }
  }

  // Real-time subscription
  useEffect(() => {
    if (!userId) return

    const supabase = createClient()
    const channel = supabase
      .channel(`user-notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          const newNotif = payload.new
          setUnreadCount(prev => prev + 1)
          
          // If open, add it to the top
          setNotifications(prev => [newNotif, ...prev].slice(0, 5))
          
          // Play a very subtle notification sound if browser allows
          try {
             const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3')
             audio.volume = 0.2
             audio.play()
          } catch (e) {}
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  return (
    <DropdownMenu onOpenChange={(open) => {
      setIsOpen(open)
      if (open) fetchNotifications()
    }}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9 border border-border/40 bg-background/50 backdrop-blur-sm transition-all hover:bg-accent">
          <Bell className={`h-5 w-5 transition-transform ${unreadCount > 0 ? 'animate-bounce-subtle' : ''}`} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-black text-slate-900 ring-2 ring-background shadow-lg shadow-amber-500/40">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0 shadow-xl border-border/60 bg-card/95 backdrop-blur-md animate-in slide-in-from-top-2">
        <DropdownMenuLabel className="p-4 font-bold border-b flex justify-between items-center bg-muted/30">
          <span className="text-sm uppercase tracking-widest text-muted-foreground">Notifications</span>
          {unreadCount > 0 && (
            <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-500 border-amber-500/20 px-2 py-0 h-5">
              {unreadCount} NEW
            </Badge>
          )}
        </DropdownMenuLabel>
        
        <div className="max-h-[400px] overflow-auto scrollbar-thin">
          {loading && notifications.length === 0 && (
            <div className="p-12 text-center">
              <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-amber-500 border-t-transparent mb-2" />
              <p className="text-xs text-muted-foreground animate-pulse">Syncing quest updates...</p>
            </div>
          )}
          
          {!loading && notifications.length === 0 && (
            <div className="p-12 text-center">
              <div className="flex justify-center mb-3 text-muted-foreground/20">
                 <Bell className="h-10 w-10" />
              </div>
              <p className="text-sm text-center text-muted-foreground font-medium">Your feed is clear, Champion!</p>
            </div>
          )}
          
          {notifications.map((n) => (
            <DropdownMenuItem key={n.id} asChild className="focus:bg-accent/50">
              <Link href="/notifications" className="flex items-start gap-4 p-4 cursor-pointer border-b border-border/40 last:border-0 transition-colors">
                <div className={`mt-0.5 h-9 w-9 shrink-0 rounded-full flex items-center justify-center shadow-inner ${!n.read ? 'bg-amber-500/20 text-amber-600 ring-1 ring-amber-500/30' : 'bg-muted text-muted-foreground'}`}>
                  {TYPE_ICONS[n.type] ?? <Bell className="w-4 h-4" />}
                </div>
                <div className="flex-1 space-y-1 min-w-0">
                  <div className="flex justify-between items-center gap-2">
                    <p className={`text-sm leading-tight truncate ${!n.read ? 'font-black text-foreground' : 'font-medium text-muted-foreground'}`}>
                      {n.title}
                    </p>
                    <span className="text-[9px] font-bold text-muted-foreground/60 uppercase shrink-0">
                      Just now
                    </span>
                  </div>
                  <p className={`text-xs leading-relaxed line-clamp-2 ${!n.read ? 'text-foreground/80' : 'text-muted-foreground'}`}>
                    {n.message}
                  </p>
                </div>
              </Link>
            </DropdownMenuItem>
          ))}
        </div>
        
        <DropdownMenuSeparator className="m-0" />
        <DropdownMenuItem asChild className="p-0">
          <Link href="/notifications" className="flex w-full justify-center p-3 text-xs font-black text-amber-500 text-center hover:bg-amber-500/5 hover:text-amber-400 transition-all uppercase tracking-widest bg-muted/10">
            Enter Command Center
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
