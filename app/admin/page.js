import { createClient } from '@/lib/supabase/server'
import { getPlatformStats } from '@/lib/repositories/admin'
import { getRankColor, RANK_THRESHOLDS } from '@/lib/utils/constants'

export const metadata = { title: 'Admin Overview — IronQuest' }

function StatCard({ label, value, icon, color }) {
  return (
    <div className="iq-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--iq-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
        <span style={{ fontSize: 22 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 32, fontWeight: 900, color: color ?? 'var(--iq-text-primary)' }}>{value}</div>
    </div>
  )
}

export default async function AdminOverviewPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const stats = await getPlatformStats().catch(() => ({
    totalUsers: 0, activeUsers: 0, sessionsThisWeek: 0, prsToday: 0, rankDistribution: {}
  }))

  // Recent activity log
  const { data: recentActivity } = await supabase
    .from('audit_log')
    .select('id, action, target_type, created_at, actor:actor_id(username)')
    .order('created_at', { ascending: false })
    .limit(10)

  const RANK_ORDER = ['bronze','silver','gold','platinum','diamond','legend']
  const maxCount = Math.max(...Object.values(stats.rankDistribution ?? {}), 1)

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">📊 Admin Overview</h1>
          <p className="iq-page-subtitle">Platform health at a glance</p>
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        <StatCard label="Total Users"       value={stats.totalUsers.toLocaleString()}       icon="👥" />
        <StatCard label="Active (7 days)"   value={stats.activeUsers.toLocaleString()}       icon="⚡" color="var(--iq-green)" />
        <StatCard label="Sessions This Wk"  value={stats.sessionsThisWeek.toLocaleString()}  icon="🏋️" color="var(--iq-blue)" />
        <StatCard label="New PRs Today"      value={stats.prsToday.toLocaleString()}          icon="🔥" color="var(--iq-gold)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Rank Distribution */}
        <div className="iq-card">
          <h2 className="iq-section-title">👑 Rank Distribution</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {RANK_ORDER.map(tier => {
              const count = stats.rankDistribution[tier] ?? 0
              const pct = Math.round((count / maxCount) * 100)
              const color = getRankColor(tier)
              return (
                <div key={tier} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 70, fontSize: 12, fontWeight: 600, textTransform: 'capitalize', color }}>
                    {RANK_THRESHOLDS[tier]?.emoji} {tier}
                  </div>
                  <div style={{ flex: 1, background: 'var(--iq-bg-input)', borderRadius: 4, height: 10, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.8s ease' }} />
                  </div>
                  <div style={{ width: 40, textAlign: 'right', fontSize: 13, fontWeight: 700, color: 'var(--iq-text-secondary)' }}>{count}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="iq-card">
          <h2 className="iq-section-title">📋 Recent Admin Actions</h2>
          {!recentActivity || recentActivity.length === 0 ? (
            <div className="iq-empty" style={{ padding: '20px 0' }}>No admin actions logged yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentActivity.map(log => (
                <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--iq-bg-input)', borderRadius: 'var(--iq-radius-sm)', fontSize: 13 }}>
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--iq-text-primary)' }}>
                      @{log.actor?.username ?? 'system'}
                    </span>
                    <span style={{ color: 'var(--iq-text-muted)', marginLeft: 6 }}>
                      {log.action?.replace(/_/g, ' ')} ({log.target_type})
                    </span>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--iq-text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(log.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
