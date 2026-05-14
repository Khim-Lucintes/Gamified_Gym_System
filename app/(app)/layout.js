import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AppSidebar } from '@/components/app-sidebar'
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar'
import { NotificationBell } from '@/components/notification-bell'
import { getUnreadCount } from '@/lib/repositories/notification'

export default async function AppLayout({ children }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, unreadCount] = await Promise.all([
    supabase
      .from('profiles')
      .select('username, rank_tier, rank_sub, role, total_xp')
      .eq('id', user.id)
      .single(),
    getUnreadCount(user.id).catch(() => 0)
  ])

  if (!profile) return null

  return (
    <SidebarProvider>
      <AppSidebar profile={profile} />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell initialCount={unreadCount} userId={user.id} />
          </div>
        </header>
        <main className="flex-1 overflow-auto bg-background p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
