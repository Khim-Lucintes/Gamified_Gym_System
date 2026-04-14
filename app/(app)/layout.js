import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { logout } from '@/app/actions/auth'
import { getRankColor } from '@/lib/utils/constants'
import { getInitials, avatarColor } from '@/lib/utils/formatters'
import Link from 'next/link'

export default async function AppLayout({ children }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('username, rank_tier, rank_sub, role, total_xp')
    .eq('id', user.id)
    .single()

  if (!profile) return null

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
    <div className="iq-shell">
      {/* ── Sidebar ── */}
      <aside className="iq-sidebar">
        {/* Brand */}
        <div style={{ padding: '22px 20px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--iq-border-subtle)' }}>
          <div style={{
            width: 34, height: 34, borderRadius: 9, flexShrink: 0,
            background: 'linear-gradient(135deg, #f59e0b, #b45309)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, fontWeight: 900, color: '#0f172a',
            boxShadow: '0 0 12px rgba(245,158,11,0.4)'
          }}>⚔</div>
          <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.01em', color: 'var(--iq-text-primary)' }}>
            IronQuest
          </span>
        </div>

        {/* Profile mini-card */}
        <div style={{ margin: '16px 12px', padding: '12px 14px', background: 'var(--iq-bg-card)', borderRadius: 'var(--iq-radius)', border: '1px solid var(--iq-border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              className="iq-avatar iq-avatar-sm"
              style={{ background: avatarBg, color: '#0f172a', fontWeight: 800 }}
            >
              {initials}
            </div>
            <div style={{ overflow: 'hidden', flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--iq-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                @{profile.username}
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'capitalize', color: rankColor }}>
                {profile.rank_tier} {profile.rank_sub}
              </div>
            </div>
          </div>
        </div>

        {/* Main nav */}
        <nav style={{ flex: 1, padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--iq-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '8px 14px 4px' }}>
            Main
          </div>
          {mainNav.map(({ href, icon, label }) => (
            <Link key={href} href={href} className="iq-nav-link">
              <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>{icon}</span>
              {label}
            </Link>
          ))}

          {/* Staff section */}
          {isAdmin && (
            <>
              <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--iq-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '16px 14px 4px' }}>
                Staff
              </div>
              <Link href="/admin" className="iq-nav-link" style={{ color: '#93c5fd' }}>
                <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>🛡️</span>
                Admin Panel
              </Link>
              {isSuperadmin && (
                <Link href="/superadmin" className="iq-nav-link" style={{ color: '#c4b5fd' }}>
                  <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>👑</span>
                  Superadmin
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Footer */}
        <div style={{ padding: '16px 12px', borderTop: '1px solid var(--iq-border-subtle)' }}>
          <div style={{ fontSize: 11, color: 'var(--iq-text-muted)', marginBottom: 10, paddingLeft: 14 }}>
            {(profile.total_xp ?? 0).toLocaleString()} XP total
          </div>
          <form action={logout}>
            <button type="submit" className="iq-btn iq-btn-ghost iq-btn-full" style={{ fontSize: 13, justifyContent: 'flex-start', gap: 10 }}>
              <span>🚪</span> Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="iq-main">
        <div className="iq-main-inner">
          {children}
        </div>
      </main>
    </div>
  )
}
