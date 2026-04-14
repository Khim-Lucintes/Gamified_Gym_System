import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function SuperadminLayout({ children }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles').select('username, role').eq('id', user.id).single()

  if (profile?.role !== 'superadmin') redirect('/dashboard')

  const navItems = [
    { href: '/superadmin',          icon: '📊', label: 'Platform Overview' },
    { href: '/superadmin/admins',   icon: '👑', label: 'Admin Roster'      },
    { href: '/superadmin/config',   icon: '⚙️', label: 'Config & Flags'   },
    { href: '/superadmin/reports',  icon: '🚨', label: 'Reports Queue'     },
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{
        width: 230, flexShrink: 0,
        background: 'var(--iq-bg-deep)', borderRight: '1px solid var(--iq-border-subtle)',
        display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh'
      }}>
        <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid var(--iq-border-subtle)' }}>
          <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', marginBottom: 12 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', background: 'linear-gradient(135deg,#f59e0b,#b45309)', width: 28, height: 28, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>⚔</div>
            <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--iq-text-primary)' }}>IronQuest</span>
          </Link>
          <div style={{ padding: '8px 10px', background: 'rgba(196,181,253,0.10)', border: '1px solid rgba(196,181,253,0.25)', borderRadius: 'var(--iq-radius-sm)' }}>
            <div style={{ fontSize: 10, color: '#c4b5fd', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>👑 Superadmin</div>
            <div style={{ fontSize: 12, color: 'var(--iq-text-secondary)', marginTop: 2 }}>@{profile.username}</div>
          </div>
        </div>

        <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {navItems.map(({ href, icon, label }) => (
            <Link key={href} href={href} className="iq-nav-link">
              <span style={{ fontSize: 15, width: 18, textAlign: 'center' }}>{icon}</span> {label}
            </Link>
          ))}
          <div style={{ height: 1, background: 'var(--iq-border-subtle)', margin: '10px 0' }} />
          <Link href="/admin" className="iq-nav-link">
            <span style={{ fontSize: 15, width: 18, textAlign: 'center' }}>🛡️</span> Admin Panel
          </Link>
        </nav>

        <div style={{ padding: '12px 10px', borderTop: '1px solid var(--iq-border-subtle)' }}>
          <Link href="/dashboard" className="iq-btn iq-btn-ghost iq-btn-full" style={{ fontSize: 12, justifyContent: 'flex-start', gap: 8 }}>
            ← Back to App
          </Link>
        </div>
      </aside>

      <main style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>{children}</div>
      </main>
    </div>
  )
}
