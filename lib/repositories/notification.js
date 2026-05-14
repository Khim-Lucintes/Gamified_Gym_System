import { createClient } from '@/lib/supabase/server'

/**
 * Returns all notifications for a user, sorted by most recent.
 */
export async function getUserNotifications(userId, limit = 20) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    if (error.code === '42P01') return [] // Table not found
    throw Object.assign(error, { context: 'getUserNotifications' })
  }
  return data ?? []
}

/**
 * Returns the count of unread notifications for a user.
 */
export async function getUnreadCount(userId) {
  const supabase = await createClient()
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('read', false)

  if (error) {
    if (error.code === '42P01') return 0
    throw Object.assign(error, { context: 'getUnreadCount' })
  }
  return count ?? 0
}

/**
 * Marks a notification as read.
 */
export async function markAsRead(notificationId) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('notifications')
    .update({ read: true, updated_at: new Date().toISOString() })
    .eq('id', notificationId)

  if (error) throw Object.assign(error, { context: 'markAsRead' })
}

/**
 * Marks all notifications for a user as read.
 */
export async function markAllAsRead(userId) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('notifications')
    .update({ read: true, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('read', false)

  if (error) throw Object.assign(error, { context: 'markAllAsRead' })
}

/**
 * Internal: Creates a notification.
 */
export async function createNotification(userId, type, title, message, payload = {}) {
  const { createAdminClient } = await import('@/lib/supabase/server')
  const supabase = await createAdminClient() // Bypass RLS to system-create notifications
  
  const { data, error } = await supabase
    .from('notifications')
    .insert({
      user_id: userId,
      type,
      title,
      message,
      payload,
      read: false,
      created_at: new Date().toISOString()
    })
    .select('*')
    .single()

  if (error) throw Object.assign(error, { context: 'createNotification' })
  return data
}
