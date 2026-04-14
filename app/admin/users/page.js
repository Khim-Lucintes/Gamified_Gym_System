import { createClient } from '@/lib/supabase/server'
import { getAdminUsersList } from '@/lib/repositories/admin'
import { getRankColor, BODY_GOAL_LABELS } from '@/lib/utils/constants'
import { formatDateShort, getInitials, avatarColor } from '@/lib/utils/formatters'
import { banUserAction, restoreUserAction } from '@/app/actions/admin'

export const metadata = { title: 'Users — Admin — IronQuest' }

const STATUS_BADGE = {
  active:  { label: 'Active',   color: '#22c55e', bg: 'rgba(34,197,94,0.12)'   },
  banned:  { label: 'Banned',   color: '#ef4444', bg: 'rgba(239,68,68,0.12)'   },
  flagged: { label: 'Flagged',  color: '#f59e0b', bg: 'rgba(245,158,11,0.12)'  },
  inactive:{ label: 'Inactive', color: '#64748b', bg: 'rgba(100,116,139,0.12)' },
}

function StatusPill({ status }) {
  const s = STATUS_BADGE[status] ?? STATUS_BADGE.inactive
  return (
    <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: s.bg, color: s.color }}>
      {s.label}
    </span>
  )
}

export default async function AdminUsersPage({ searchParams }) {
  const sp = await searchParams
  const page     = parseInt(sp?.page  ?? '1', 10)
  const search   = sp?.search    ?? ''
  const rankTier = sp?.rank      ?? ''
  const status   = sp?.status    ?? ''

  const { users, total } = await getAdminUsersList({ page, search, rankTier, status }).catch(() => ({ users: [], total: 0 }))
  const totalPages = Math.ceil(total / 50)

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">👥 User Management</h1>
          <p className="iq-page-subtitle">{total.toLocaleString()} total users</p>
        </div>
      </div>

      {/* Filters */}
      <form method="GET" style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <input name="search" defaultValue={search} placeholder="Search username…"
          className="iq-input" style={{ maxWidth: 220 }} />
        <select name="rank" defaultValue={rankTier} className="iq-input iq-select" style={{ maxWidth: 160 }}>
          <option value="">All Ranks</option>
          {['bronze','silver','gold','platinum','diamond','legend'].map(r => (
            <option key={r} value={r} style={{ textTransform: 'capitalize' }}>{r}</option>
          ))}
        </select>
        <select name="status" defaultValue={status} className="iq-input iq-select" style={{ maxWidth: 140 }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
          <option value="flagged">Flagged</option>
        </select>
        <button type="submit" className="iq-btn iq-btn-secondary">Filter</button>
      </form>

      <div className="iq-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="iq-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Goal</th>
              <th>Rank</th>
              <th>Total XP</th>
              <th>Joined</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--iq-text-muted)' }}>No users found.</td></tr>
            ) : users.map(u => {
              const bg = avatarColor(u.username)
              const rankColor = getRankColor(u.rank_tier)
              const isBanned = u.status === 'banned'
              return (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="iq-avatar iq-avatar-sm" style={{ background: bg, color: '#0f172a', fontWeight: 800 }}>
                        {getInitials(u.username)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--iq-text-primary)' }}>@{u.username}</div>
                        <div style={{ fontSize: 11, color: 'var(--iq-text-muted)' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: 13, color: 'var(--iq-text-secondary)' }}>
                    {BODY_GOAL_LABELS[u.body_goal] ?? '—'}
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, fontSize: 13, color: rankColor, textTransform: 'capitalize' }}>
                      {u.rank_tier} {u.rank_sub}
                    </span>
                  </td>
                  <td style={{ fontWeight: 700, color: 'var(--iq-gold)' }}>
                    {(u.total_xp ?? 0).toLocaleString()}
                  </td>
                  <td style={{ fontSize: 13, color: 'var(--iq-text-muted)' }}>
                    {formatDateShort(u.created_at)}
                  </td>
                  <td><StatusPill status={u.status ?? 'active'} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {isBanned ? (
                        <form action={restoreUserAction}>
                          <input type="hidden" name="userId" value={u.id} />
                          <button type="submit" className="iq-btn iq-btn-sm iq-btn-secondary">Restore</button>
                        </form>
                      ) : (
                        <form action={banUserAction}>
                          <input type="hidden" name="userId" value={u.id} />
                          <button type="submit" className="iq-btn iq-btn-sm iq-btn-danger">Ban</button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 24 }}>
          {Array.from({ length: totalPages }).map((_, i) => (
            <a key={i} href={`?page=${i+1}&search=${search}&rank=${rankTier}&status=${status}`}
              className="iq-btn iq-btn-sm"
              style={{
                background: page === i+1 ? 'var(--iq-gold)' : 'var(--iq-bg-card)',
                color: page === i+1 ? '#0f172a' : 'var(--iq-text-secondary)',
                border: '1px solid var(--iq-border)'
              }}
            >{i+1}</a>
          ))}
        </div>
      )}
    </div>
  )
}
