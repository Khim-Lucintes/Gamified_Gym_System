import { createClient } from '@/lib/supabase/server'
import { revokeAdminAction } from '@/app/actions/admin'
import { formatDateShort, getInitials, avatarColor } from '@/lib/utils/formatters'

export const metadata = { title: 'Admin Roster — Superadmin — IronQuest' }

export default async function SuperadminAdminsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch all admins and superadmins
  const { data: admins } = await supabase
    .from('profiles')
    .select('id, username, role, last_active_date, created_at, total_xp, streak_days')
    .in('role', ['admin', 'superadmin'])
    .order('role', { ascending: false })

  const superadmins = (admins ?? []).filter(a => a.role === 'superadmin')
  const adminsList  = (admins ?? []).filter(a => a.role === 'admin')

  const AdminRow = ({ a }) => {
    const isMe    = a.id === user?.id
    const isSA    = a.role === 'superadmin'
    const bg      = avatarColor(a.username)
    const initials = getInitials(a.username)

    return (
      <tr>
        <td>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="iq-avatar iq-avatar-sm" style={{ background: bg, color: '#0f172a', fontWeight: 800 }}>{initials}</div>
            <div>
              <div style={{ fontWeight: 600 }}>@{a.username}{isMe && <span style={{ marginLeft: 6, fontSize: 11, color: 'var(--iq-gold)' }}>(you)</span>}</div>
            </div>
          </div>
        </td>
        <td>
          <span className={isSA ? 'iq-badge iq-badge-legend' : 'iq-badge iq-badge-platinum'}>
            {a.role}
          </span>
        </td>
        <td style={{ fontSize: 13, color: 'var(--iq-text-muted)' }}>
          {a.last_active_date ? formatDateShort(a.last_active_date) : 'Never'}
        </td>
        <td style={{ fontSize: 13, color: 'var(--iq-text-muted)' }}>{formatDateShort(a.created_at)}</td>
        <td>
          {!isSA && !isMe && (
            <form action={revokeAdminAction}>
              <input type="hidden" name="userId" value={a.id} />
              <button type="submit" className="iq-btn iq-btn-sm iq-btn-danger">Revoke</button>
            </form>
          )}
          {isSA && <span style={{ fontSize: 12, color: 'var(--iq-text-muted)' }}>Protected</span>}
        </td>
      </tr>
    )
  }

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">👑 Admin Roster</h1>
          <p className="iq-page-subtitle">{superadmins.length} superadmin{superadmins.length !== 1 ? 's' : ''} · {adminsList.length} admin{adminsList.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="iq-alert iq-alert-info" style={{ marginBottom: 24 }}>
        Superadmins cannot be revoked via the UI. Use the Supabase dashboard or SQL migration to modify superadmin roles.
      </div>

      {[{ label: '👑 Superadmins', data: superadmins }, { label: '🛡️ Admins', data: adminsList }]
        .filter(g => g.data.length > 0)
        .map(group => (
          <div key={group.label} className="iq-section">
            <h2 className="iq-section-title">{group.label}</h2>
            <div className="iq-card" style={{ padding: 0, overflow: 'hidden' }}>
              <table className="iq-table">
                <thead>
                  <tr>
                    <th>Name</th><th>Role</th><th>Last Active</th><th>Member Since</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>{group.data.map(a => <AdminRow key={a.id} a={a} />)}</tbody>
              </table>
            </div>
          </div>
        ))
      }
    </div>
  )
}
