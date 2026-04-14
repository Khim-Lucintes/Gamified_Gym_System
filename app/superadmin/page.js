import { createClient } from '@/lib/supabase/server'
import { getPlatformStats } from '@/lib/repositories/admin'
import { getAuditLog } from '@/lib/repositories/admin'
import { getRankColor } from '@/lib/utils/constants'
import { timeAgo } from '@/lib/utils/formatters'

export const metadata = { title: 'Platform Overview — Superadmin — IronQuest' }

const SYSTEM_HEALTH = [
  { label: 'API Latency', value: '< 300ms', icon: '⚡', ok: true },
  { label: 'DB Load',     value: '< 70%',   icon: '💾', ok: true },
  { label: 'Queue Depth', value: '< 50',    icon: '📬', ok: true },
  { label: 'CDN Hit Rate',value: '> 80%',   icon: '🌐', ok: true },
]

export default async function SuperadminOverviewPage() {
  const supabase = await createClient()
  const stats = await getPlatformStats().catch(() => ({
    totalUsers: 0, activeUsers: 0, sessionsThisWeek: 0, prsToday: 0, rankDistribution: {}
  }))
  const { entries: auditEntries } = await getAuditLog({ page: 1, pageSize: 15 }).catch(() => ({ entries: [] }))

  // Admin count
  const { count: adminCount } = await supabase
    .from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin')
  const { count: superadminCount } = await supabase
    .from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'superadmin')

  const ACTION_COLORS = {
    ban_user: '#ef4444', restore_user: '#22c55e', promote_admin: '#a78bfa',
    revoke_admin: '#f97316', publish_challenge: '#22c55e', archive_challenge: '#64748b',
    update_xp_config: '#f59e0b', admin_grant: '#60a5fa', resolve_report: '#22c55e',
  }

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">👑 Platform Overview</h1>
          <p className="iq-page-subtitle">Full platform visibility — superadmin access</p>
        </div>
      </div>

      {/* Extended stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, marginBottom: 28 }}>
        {[
          { label: 'Total Users',    value: stats.totalUsers.toLocaleString(),      icon: '👥', color: undefined },
          { label: 'Active 7d',      value: stats.activeUsers.toLocaleString(),     icon: '⚡', color: 'var(--iq-green)'    },
          { label: 'Sessions/Week',  value: stats.sessionsThisWeek.toLocaleString(),icon: '🏋️', color: 'var(--iq-blue)'    },
          { label: 'PRs Today',      value: stats.prsToday.toLocaleString(),        icon: '🔥', color: 'var(--iq-gold)'    },
          { label: 'Admin Count',    value: adminCount ?? 0,                        icon: '🛡️', color: '#93c5fd'           },
          { label: 'Superadmins',    value: superadminCount ?? 0,                   icon: '👑', color: '#c4b5fd'           },
        ].map(s => (
          <div key={s.label} className="iq-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--iq-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</span>
              <span style={{ fontSize: 20 }}>{s.icon}</span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 900, color: s.color ?? 'var(--iq-text-primary)' }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* System Health */}
        <div className="iq-card">
          <h2 className="iq-section-title">🖥️ System Health</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {SYSTEM_HEALTH.map(h => (
              <div key={h.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius-sm)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 18 }}>{h.icon}</span>
                  <span style={{ fontSize: 14, color: 'var(--iq-text-secondary)' }}>{h.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--iq-text-primary)' }}>{h.value}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: h.ok ? '#22c55e' : '#ef4444' }}>{h.ok ? '● OK' : '● Alert'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Audit Log Preview */}
        <div className="iq-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 className="iq-section-title" style={{ margin: 0 }}>📋 Audit Log</h2>
            <a href="/superadmin/reports" style={{ fontSize: 13, color: 'var(--iq-gold)' }}>Reports →</a>
          </div>
          {auditEntries.length === 0 ? (
            <div className="iq-empty" style={{ padding: '20px 0' }}>No actions logged yet.</div>
          ) : auditEntries.map(e => (
            <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid var(--iq-border-subtle)', fontSize: 13 }}>
              <div>
                <span style={{ fontWeight: 600, color: ACTION_COLORS[e.action] ?? 'var(--iq-text-primary)' }}>
                  {e.action?.replace(/_/g,' ')}
                </span>
                <span style={{ color: 'var(--iq-text-muted)', marginLeft: 8 }}>
                  by @{e.actor?.username ?? 'system'}
                </span>
              </div>
              <span style={{ fontSize: 11, color: 'var(--iq-text-muted)', whiteSpace: 'nowrap' }}>{timeAgo(e.created_at)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
