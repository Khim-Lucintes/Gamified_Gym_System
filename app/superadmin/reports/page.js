import { createClient } from '@/lib/supabase/server'
import { getReports } from '@/lib/repositories/admin'
import { resolveReportAction } from '@/app/actions/admin'
import { timeAgo } from '@/lib/utils/formatters'

export const metadata = { title: 'Reports — Superadmin — IronQuest' }

const STATUS_COLORS = {
  open:      { bg: 'rgba(239,68,68,0.12)',    color: '#ef4444' },
  reviewed:  { bg: 'rgba(245,158,11,0.12)',   color: '#f59e0b' },
  resolved:  { bg: 'rgba(34,197,94,0.12)',    color: '#22c55e' },
  dismissed: { bg: 'rgba(100,116,139,0.12)',  color: '#64748b' },
}

const TYPE_LABELS = { spam: '🗑 Spam', abuse: '🚨 Abuse', bot: '🤖 Bot', inappropriate: '⚠️ Inappropriate', other: '❓ Other' }

export default async function SuperadminReportsPage({ searchParams }) {
  const sp = await searchParams
  const status = sp?.status ?? 'open'
  const page   = parseInt(sp?.page ?? '1', 10)

  const { reports, total } = await getReports({ status, page }).catch(() => ({ reports: [], total: 0 }))
  const totalPages = Math.ceil(total / 50)

  const STATUSES = ['open', 'reviewed', 'resolved', 'dismissed']

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">🚨 Reports Queue</h1>
          <p className="iq-page-subtitle">{total} {status} report{total !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Status tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'var(--iq-bg-card)', padding: 4, borderRadius: 'var(--iq-radius)', width: 'fit-content' }}>
        {STATUSES.map(s => (
          <a key={s} href={`?status=${s}`}
            className="iq-btn iq-btn-sm"
            style={{
              textDecoration: 'none', textTransform: 'capitalize',
              background: status === s ? STATUS_COLORS[s]?.bg ?? 'var(--iq-bg-hover)' : 'transparent',
              color: status === s ? STATUS_COLORS[s]?.color ?? 'var(--iq-text-primary)' : 'var(--iq-text-muted)',
              border: 'none', fontWeight: status === s ? 700 : 500,
            }}
          >{s}</a>
        ))}
      </div>

      {reports.length === 0 ? (
        <div className="iq-empty">
          <div className="iq-empty-icon">✅</div>
          No {status} reports. Queue is clear!
        </div>
      ) : (
        <div className="iq-card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="iq-table">
            <thead>
              <tr>
                <th>Type</th><th>Reporter</th><th>Against</th><th>When</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map(r => {
                const sc = STATUS_COLORS[r.status] ?? STATUS_COLORS.open
                return (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600 }}>{TYPE_LABELS[r.type] ?? r.type}</td>
                    <td style={{ color: 'var(--iq-text-secondary)' }}>@{r.reporter?.username ?? '—'}</td>
                    <td style={{ fontWeight: 600, color: 'var(--iq-text-primary)' }}>@{r.target?.username ?? '—'}</td>
                    <td style={{ fontSize: 13, color: 'var(--iq-text-muted)', whiteSpace: 'nowrap' }}>{timeAgo(r.created_at)}</td>
                    <td>
                      <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: sc.bg, color: sc.color, textTransform: 'capitalize' }}>
                        {r.status}
                      </span>
                    </td>
                    <td>
                      {r.status === 'open' && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <form action={resolveReportAction}>
                            <input type="hidden" name="reportId" value={r.id} />
                            <input type="hidden" name="status"   value="resolved" />
                            <button type="submit" className="iq-btn iq-btn-sm iq-btn-primary">Resolve</button>
                          </form>
                          <form action={resolveReportAction}>
                            <input type="hidden" name="reportId" value={r.id} />
                            <input type="hidden" name="status"   value="dismissed" />
                            <button type="submit" className="iq-btn iq-btn-sm iq-btn-ghost">Dismiss</button>
                          </form>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 24 }}>
          {Array.from({ length: totalPages }).map((_, i) => (
            <a key={i} href={`?status=${status}&page=${i+1}`}
              className="iq-btn iq-btn-sm"
              style={{ background: page === i+1 ? 'var(--iq-gold)' : 'var(--iq-bg-card)', color: page === i+1 ? '#0f172a' : 'var(--iq-text-secondary)', border: '1px solid var(--iq-border)' }}
            >{i+1}</a>
          ))}
        </div>
      )}
    </div>
  )
}
