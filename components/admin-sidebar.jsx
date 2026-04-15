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

export function AdminSidebar({ profile }) {
  const isSuperadmin = profile.role === 'superadmin'

  const navItems = [
    { href: '/admin',            icon: '📊', label: 'Overview'   },
    { href: '/admin/users',      icon: '👥', label: 'Users'      },
    { href: '/admin/challenges', icon: '🏆', label: 'Challenges' },
  ]

  const superadminNavItems = [
    { href: '/superadmin',          icon: '📊', label: 'Platform'   },
    { href: '/superadmin/admins',   icon: '👑', label: 'Admins'     },
    { href: '/superadmin/config',   icon: '⚙️', label: 'Config'     },
    { href: '/superadmin/reports',  icon: '🚨', label: 'Reports'    },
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
        <div className="mt-2 px-2 group-data-[collapsible=icon]:hidden">
          <div className="rounded-md border border-blue-300/20 bg-blue-400/10 p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-400">🛡️ Admin Panel</div>
            <div className="mt-0.5 text-xs text-muted-foreground">@{profile.username}</div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground group-data-[collapsible=icon]:hidden">
            Admin
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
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

        {isSuperadmin && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground group-data-[collapsible=icon]:hidden">
              Superadmin
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {superadminNavItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild tooltip={item.label} className="text-purple-400 hover:text-purple-300">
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
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem className="group-data-[collapsible=icon]:hidden">
              <SidebarMenuButton asChild className="w-full justify-start text-xs text-muted-foreground hover:text-foreground">
                <Link href="/dashboard">
                  <span className="mr-2">←</span> Back to App
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem className="hidden group-data-[collapsible=icon]:block">
              <SidebarMenuButton asChild tooltip="Back to App">
                <Link href="/dashboard" className="w-full justify-center">
                  ←
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  )
}
