import { createClient } from '@/lib/supabase/server'
import { updateConfigAction } from '@/app/actions/admin'

export const metadata = { title: 'Config & Flags — Superadmin — IronQuest' }

const CONFIG_META = {
  xp_multipliers_active:        { label: 'XP Multipliers Master Switch', type: 'toggle', desc: 'Disabling this overrides all individual multipliers.' },
  weekend_multiplier:           { label: 'Weekend Bonus Multiplier',      type: 'number', desc: 'e.g. 1.1 for 10% bonus on Sat/Sun.' },
  gold_plus_multiplier:         { label: 'Gold+ Rank Multiplier',         type: 'number', desc: 'Passive bonus for Gold rank and above.' },
  challenge_week_multiplier:    { label: 'Challenge Week Multiplier',     type: 'number', desc: 'Active during challenge weeks.' },
  challenge_week_multiplier_active: { label: 'Challenge Week Active',     type: 'toggle', desc: 'Toggle the challenge week multiplier on/off.' },
  pr_bonus_enabled:             { label: 'PR XP Bonus',                   type: 'toggle', desc: '+200 XP bonus when users set a personal record.' },
  leaderboard_visible:          { label: 'Leaderboard Visible',           type: 'toggle', desc: 'Show or hide the leaderboard from all users.' },
  social_feed_enabled:          { label: 'Friend Activity Feed',          type: 'toggle', desc: 'Show friend activity on dashboard.' },
  realtime_enabled:             { label: 'Supabase Realtime',             type: 'toggle', desc: 'Live XP events, badge notifications.' },
  maintenance_mode:             { label: 'Maintenance Mode',              type: 'toggle', desc: '⚠️ Shows maintenance page to all users.' },
}

export default async function SuperadminConfigPage() {
  const supabase = await createClient()
  const { data: configRows } = await supabase.from('system_config').select('key, value')
  const config = Object.fromEntries((configRows ?? []).map(r => [r.key, r.value]))

  // Fill defaults
  const defaults = {
    xp_multipliers_active: 'true', weekend_multiplier: '1.1', gold_plus_multiplier: '1.2',
    challenge_week_multiplier: '1.5', challenge_week_multiplier_active: 'false',
    pr_bonus_enabled: 'true', leaderboard_visible: 'true', social_feed_enabled: 'true',
    realtime_enabled: 'true', maintenance_mode: 'false',
  }
  const merged = { ...defaults, ...config }

  const isMaintenance = merged.maintenance_mode === 'true'

  return (
    <div className="iq-page iq-animate-in">
      <div className="iq-page-header">
        <div>
          <h1 className="iq-page-title">⚙️ Config & Feature Flags</h1>
          <p className="iq-page-subtitle">Live platform configuration — changes take effect immediately</p>
        </div>
        {isMaintenance && (
          <div className="iq-alert iq-alert-warning">⚠️ Maintenance mode is ON — users see a maintenance page</div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {Object.entries(CONFIG_META).map(([key, meta]) => {
          const raw   = merged[key] ?? ''
          const isBool = meta.type === 'toggle'
          const isOn   = raw === 'true'

          return (
            <div key={key} className="iq-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--iq-text-primary)', marginBottom: 4 }}>{meta.label}</div>
                <div style={{ fontSize: 12, color: 'var(--iq-text-muted)' }}>{meta.desc}</div>
                <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--iq-text-muted)', marginTop: 6, background: 'var(--iq-bg-input)', display: 'inline-block', padding: '2px 8px', borderRadius: 4 }}>{key}</div>
              </div>

              {isBool ? (
                <form action={updateConfigAction} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <input type="hidden" name="key" value={key} />
                  <input type="hidden" name="value" value={isOn ? 'false' : 'true'} />
                  <label className="iq-toggle">
                    <input type="checkbox" checked={isOn} onChange={() => {}} style={{ display: 'none' }} />
                    <div className="iq-toggle-slider" style={{ background: isOn ? 'var(--iq-gold)' : 'var(--iq-border)' }}>
                      <div style={{ width: 18, height: 18, background: '#fff', borderRadius: '50%', position: 'absolute', top: 3, left: isOn ? 23 : 3, transition: '0.2s' }} />
                    </div>
                  </label>
                  <button type="submit" className="iq-btn iq-btn-sm" style={{
                    background: isOn ? 'rgba(34,197,94,0.15)' : 'rgba(100,116,139,0.15)',
                    color: isOn ? '#22c55e' : 'var(--iq-text-muted)', border: 'none',
                    padding: '4px 10px', fontSize: 12, fontWeight: 700,
                  }}>
                    {isOn ? 'ON' : 'OFF'}
                  </button>
                </form>
              ) : (
                <form action={updateConfigAction} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input type="hidden" name="key" value={key} />
                  <input
                    name="value" type="number" step="0.01" defaultValue={raw}
                    className="iq-input" style={{ width: 80, fontSize: 15, fontWeight: 700, textAlign: 'center' }}
                  />
                  <button type="submit" className="iq-btn iq-btn-sm iq-btn-primary">Save</button>
                </form>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
