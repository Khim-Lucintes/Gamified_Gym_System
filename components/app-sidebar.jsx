import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import Link from 'next/link'
import { logout } from '@/app/actions/auth'
import { getRankColor } from '@/lib/utils/constants'
import { getInitials, avatarColor } from '@/lib/utils/formatters'

export function AppSidebar({ profile }) {
  const isAdmin      = ['admin', 'superadmin'].includes(profile.role)
  const isSuperadmin = profile.role === 'superadmin'
  const rankColor    = getRankColor(profile.rank_tier)
  const initials     = getInitials(profile.username)
  const avatarBg     = avatarColor(profile.username)

  const mainNav = [
    { href: '/dashboard',                      icon: '📊', label: 'Dashboard'   },
    { href: '/workouts',                        icon: '🏋️', label: 'Workouts'   },
    { href: '/challenges',                      icon: '🏆', label: 'Challenges' },
    { href: '/leaderboard',                     icon: '📈', label: 'Leaderboard'},
    { href: `/profile/${profile.username}`,     icon: '👤', label: 'My Profile' },
  ]

  return (
    <Sidebar variant="sidebar" collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 p-2 pt-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 text-lg font-black text-slate-900 shadow-sm shadow-amber-500/40">
            ⚔
          </div>
          <span className="text-lg font-bold tracking-tight text-foreground group-data-[collapsible=icon]:hidden">
            IronQuest
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* Profile Card */}
        <SidebarGroup>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-card-foreground shadow-sm group-data-[collapsible=icon]:hidden">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-slate-900"
              style={{ background: avatarBg }}
            >
              {initials}
            </div>
            <div className="flex flex-1 flex-col overflow-hidden">
              <span className="truncate text-sm font-semibold text-foreground">@{profile.username}</span>
              <span className="text-xs font-bold capitalize" style={{ color: rankColor }}>
                {profile.rank_tier} {profile.rank_sub}
              </span>
            </div>
          </div>
        </SidebarGroup>

        {/* Main Nav */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground group-data-[collapsible=icon]:hidden">
            Main
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNav.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild tooltip={item.label}>
                    <Link href={item.href} className="group flex items-center gap-3">
                      <span className="flex h-5 w-5 items-center justify-center text-lg">{item.icon}</span>
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Staff Nav */}
        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground group-data-[collapsible=icon]:hidden">
              Staff
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="Admin Panel">
                    <Link href="/admin" className="text-blue-400 hover:text-blue-300">
                      <span className="flex h-5 w-5 items-center justify-center text-lg">🛡️</span>
                      <span className="font-medium">Admin Panel</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {isSuperadmin && (
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild tooltip="Superadmin">
                      <Link href="/superadmin" className="text-purple-400 hover:text-purple-300">
                        <span className="flex h-5 w-5 items-center justify-center text-lg">👑</span>
                        <span className="font-medium">Superadmin</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <div className="mb-2 px-2 text-xs text-muted-foreground">
            {(profile.total_xp ?? 0).toLocaleString()} XP total
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <span className="flex h-5 w-5 items-center justify-center text-lg">🚪</span>
              Sign Out
            </button>
          </form>
        </SidebarGroup>
        
        {/* Simple sign out for icon mode */}
        <SidebarGroup className="hidden group-data-[collapsible=icon]:block p-0">
           <form action={logout}>
            <button
              type="submit"
              title="Sign Out"
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
            >
              🚪
            </button>
          </form>
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  )
}
