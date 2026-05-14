import { createClient } from '@/lib/supabase/server'
import { getUserNotifications, markAllAsRead } from '@/lib/repositories/notification'
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Bell, BellOff, CheckCircle2, Trophy, Zap, Users } from 'lucide-react'
import { revalidatePath } from 'next/cache'

export const metadata = { title: 'Notifications — IronQuest' }

const TYPE_ICONS = {
  badge: <Trophy className="w-5 h-5 text-amber-500" />,
  level_up: <Zap className="w-5 h-5 text-blue-500" />,
  challenge_complete: <CheckCircle2 className="w-5 h-5 text-green-500" />,
  social: <Users className="w-5 h-5 text-purple-500" />,
}

async function MarkAllReadAction() {
  'use server'
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  await markAllAsRead(user.id)
  revalidatePath('/notifications')
}

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const notifications = await getUserNotifications(user.id, 50)
  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <div className="animate-in fade-in duration-500 max-w-2xl mx-auto py-8">
      <div className="flex items-center justify-between mb-8 pb-4 border-b">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
             <Bell className="w-8 h-8 text-amber-500" /> Notifications
          </h1>
          <p className="text-muted-foreground mt-1">
            {unreadCount > 0 ? `You have ${unreadCount} unread messages` : 'You\'re all caught up!'}
          </p>
        </div>
        
        {unreadCount > 0 && (
          <form action={MarkAllReadAction}>
             <Button variant="outline" size="sm" className="font-semibold text-xs py-0 h-8">
               Mark all as read
             </Button>
          </form>
        )}
      </div>

      {notifications.length === 0 ? (
        <Card className="border-dashed bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
            <BellOff className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-lg font-bold text-foreground">No notifications yet</p>
            <p className="mt-1 lowercase">Keep grinding to earn badges and complete challenges!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {notifications.map((n) => (
            <Card key={n.id} className={`transition-all duration-200 ${!n.read ? 'border-amber-500/30 bg-amber-500/[0.03] shadow-sm' : 'opacity-80'}`}>
              <CardContent className="p-4 flex gap-4">
                <div className={`mt-1 h-10 w-10 shrink-0 rounded-full flex items-center justify-center ${!n.read ? 'bg-amber-500/10' : 'bg-muted'}`}>
                  {TYPE_ICONS[n.type] ?? <Bell className="w-5 h-5 text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className={`font-bold leading-tight ${!n.read ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {n.title}
                    </h3>
                    <span className="text-[10px] whitespace-nowrap text-muted-foreground font-medium uppercase tracking-wider">
                      {new Date(n.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <p className={`text-sm leading-relaxed ${!n.read ? 'text-foreground/90 font-medium' : 'text-muted-foreground'}`}>
                    {n.message}
                  </p>
                  
                  {!n.read && (
                    <div className="mt-2 flex items-center gap-2">
                       <Badge variant="outline" className="text-[10px] uppercase font-black bg-amber-500 text-slate-900 border-none px-1.5 h-4">New</Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
