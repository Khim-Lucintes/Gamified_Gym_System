// ─────────────────────────────────────────────────────────────────────────────
// IRONQUEST — Formatters
// All display-layer formatting helpers. Used in components, never in services.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Format a large XP number for display.
 * @param {number} xp
 * @returns {string}  e.g. "12,400" or "1.2k"
 */
export function formatXP(xp) {
  if (xp == null) return '0'
  if (xp >= 1_000_000) return (xp / 1_000_000).toFixed(1) + 'M'
  if (xp >= 10_000)    return (xp / 1_000).toFixed(1) + 'k'
  return xp.toLocaleString()
}

/**
 * Format a volume (kg) for display.
 * @param {number} kg
 * @returns {string}  e.g. "24,500 kg" or "1.2t"
 */
export function formatVolume(kg) {
  if (kg == null) return '0 kg'
  if (kg >= 1_000_000) return (kg / 1_000_000).toFixed(1) + 'M kg'
  if (kg >= 10_000)    return (kg / 1_000).toFixed(1) + 'k kg'
  return kg.toLocaleString() + ' kg'
}

/**
 * Format seconds into MM:SS timer display.
 * @param {number} seconds
 * @returns {string}  e.g. "01:30"
 */
export function formatTimer(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

/**
 * Format seconds into HH:MM:SS for session elapsed time.
 * @param {number} seconds
 * @returns {string}  e.g. "00:34:22"
 */
export function formatElapsed(seconds) {
  const h = Math.floor(seconds / 3600).toString().padStart(2, '0')
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${h}:${m}:${s}`
}

/**
 * Format seconds into a human-readable duration.
 * @param {number} seconds
 * @returns {string}  e.g. "45 min" or "1h 10min"
 */
export function formatDuration(seconds) {
  if (!seconds) return '—'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}min`
  return `${m} min`
}

/**
 * Format minutes into "X min" for workout cards.
 * @param {number} minutes
 * @returns {string}
 */
export function formatMinutes(minutes) {
  if (!minutes) return '—'
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }
  return `${minutes} min`
}

/**
 * Relative time from a date string/object.
 * @param {string|Date} date
 * @returns {string}  e.g. "2 hours ago", "just now"
 */
export function timeAgo(date) {
  const now  = Date.now()
  const then = new Date(date).getTime()
  const diff = Math.floor((now - then) / 1000)

  if (diff < 60)   return 'just now'
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/**
 * Short date for table rows.
 * @param {string|Date} date
 * @returns {string}  e.g. "Apr 14"
 */
export function formatDateShort(date) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/**
 * Long date string.
 * @param {string|Date} date
 * @returns {string}  e.g. "April 14, 2026"
 */
export function formatDateLong(date) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

/**
 * Formats a countdown from now until a future date.
 * @param {string|Date} expiresAt
 * @returns {string}  e.g. "3d 4h left", "Expired"
 */
export function formatCountdown(expiresAt) {
  if (!expiresAt) return '—'
  const diff = Math.floor((new Date(expiresAt) - Date.now()) / 1000)
  if (diff <= 0) return 'Expired'
  const d = Math.floor(diff / 86400)
  const h = Math.floor((diff % 86400) / 3600)
  const m = Math.floor((diff % 3600) / 60)
  if (d > 0)  return `${d}d ${h}h left`
  if (h > 0)  return `${h}h ${m}m left`
  return `${m}m left`
}

/**
 * Formats a decimal multiplier for display.
 * @param {number} mult
 * @returns {string}  e.g. "1.32×"
 */
export function formatMultiplier(mult) {
  return `${mult.toFixed(2)}×`
}

/**
 * Capitalizes first letter.
 * @param {string} str
 * @returns {string}
 */
export function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Generates a deterministic background color for avatar initials
 * based on the username string.
 * @param {string} username
 * @returns {string}  CSS color string
 */
export function avatarColor(username) {
  const colors = [
    '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899',
    '#22c55e', '#f97316', '#06b6d4', '#a855f7',
  ]
  if (!username) return colors[0]
  const idx = username.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % colors.length
  return colors[idx]
}

/**
 * Returns avatar initials (up to 2 chars) from a username.
 * @param {string} username
 * @returns {string}
 */
export function getInitials(username) {
  if (!username) return '?'
  const parts = username.trim().split(/[\s_-]+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return username.slice(0, 2).toUpperCase()
}
