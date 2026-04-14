import { createClient } from '@/lib/supabase/server'
import { getAllChallengesForAdmin } from '@/lib/repositories/challenge'
import { formatDateShort, formatCountdown } from '@/lib/utils/formatters'
import { publishChallengeAction, archiveChallengeAction, createChallengeAction } from '@/app/actions/admin'

export const metadata = { title: 'Challenges — Admin — IronQuest' }

export default async function AdminChallengesPage() {
  const challenges = await getAllChallengesForAdmin().catch(() => [])

  const live    = challenges.filter(c => c.status === 'live')
  const draft   = challenges.filter(c => c.status === 'draft')
  const expired = challenges.filter(c => ['expired','archived'].includes(c.status))

  const ChallengeRow = ({ c }) => (
    <tr key={c.id}>
      <td style={{ fontWeight: 600, color: 'var(--iq-text-primary)' }}>{c.title}</td>
      <td><span className={`iq-badge iq-badge-${c.difficulty}`}>{c.difficulty}</span></td>
      <td style={{ fontWeight: 700, color: 'var(--iq-gold)' }}>+{c.xp_reward} XP</td>
      <td style={{ color: 'var(--iq-text-secondary)' }}>{c.entry_count ?? 0}</td>
      <td style={{ fontSize: 13, color: 'var(--iq-text-muted)' }}>
        {c.expires_at ? formatCountdown(c.expires_at) : '—'}
      </td>
      <td>
        <span className={`iq-badge ${c.status === 'live' ? 'iq-badge-live' : 'iq-badge-draft'}`}>
          {c.status}
        </span>
      </td>
      <td>
        <div style={{ display: 'flex', gap: 8 }}>
          {c.status === 'draft' && (
            <form action={publishChallengeAction}>
              <input type="hidden" name="challengeId" value={c.id} />
              <button type="submit" className="iq-btn iq-btn-sm iq-btn-primary">Publish</button>
            </form>
          )}
          {c.status === 'live' && (
            <form action={archiveChallengeAction}>
              <input type="hidden" name="challengeId" value={c.id} />
              <button type="submit" className="iq-btn iq-btn-sm iq-btn-ghost">Archive</button>
            </form>
          )}
        </div>
      </td>
    </tr>
  )

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">🏆 Challenge Management</h1>
          <p className="iq-page-subtitle">{live.length} live · {draft.length} draft · {expired.length} archived</p>
        </div>
        {/* Create challenge form */}
        <details style={{ position: 'relative' }}>
          <summary className="iq-btn iq-btn-primary" style={{ cursor: 'pointer', listStyle: 'none' }}>+ New Challenge</summary>
          <div style={{
            position: 'absolute', right: 0, top: 48, zIndex: 50, width: 380,
            background: 'var(--iq-bg-card)', border: '1px solid var(--iq-border)',
            borderRadius: 'var(--iq-radius-lg)', padding: 24, boxShadow: 'var(--iq-shadow-lg)'
          }}>
            <h3 style={{ marginBottom: 16, fontSize: 16, fontWeight: 700 }}>Create Challenge</h3>
            <form action={createChallengeAction} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="iq-field">
                <label className="iq-label">Title</label>
                <input name="title" required className="iq-input" placeholder="Challenge name" />
              </div>
              <div className="iq-field">
                <label className="iq-label">Description</label>
                <textarea name="description" className="iq-input" rows={3} placeholder="What must users do?" style={{ resize: 'vertical' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="iq-field">
                  <label className="iq-label">Difficulty</label>
                  <select name="difficulty" className="iq-input iq-select">
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                    <option value="boss">Boss</option>
                  </select>
                </div>
                <div className="iq-field">
                  <label className="iq-label">XP Reward</label>
                  <input name="xpReward" type="number" className="iq-input" defaultValue={150} min={50} max={1000} />
                </div>
              </div>
              <div className="iq-field">
                <label className="iq-label">Expires At</label>
                <input name="expiresAt" type="datetime-local" className="iq-input" />
              </div>
              <button type="submit" className="iq-btn iq-btn-primary iq-btn-full">Create Challenge</button>
            </form>
          </div>
        </details>
      </div>

      {[{ label: '🟢 Live Challenges', data: live }, { label: '📝 Draft', data: draft }, { label: '📦 Archived', data: expired }]
        .filter(g => g.data.length > 0)
        .map(group => (
          <div key={group.label} className="iq-section">
            <h2 className="iq-section-title">{group.label} ({group.data.length})</h2>
            <div className="iq-card" style={{ padding: 0, overflow: 'hidden' }}>
              <table className="iq-table">
                <thead>
                  <tr>
                    <th>Title</th><th>Difficulty</th><th>XP</th>
                    <th>Entries</th><th>Expires</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>{group.data.map(c => <ChallengeRow key={c.id} c={c} />)}</tbody>
              </table>
            </div>
          </div>
        ))
      }
    </div>
  )
}
