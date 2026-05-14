import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * Requires an authenticated user.
 * Returns the supabase client and user, or throws a 401 Response.
 * Usage: const { supabase, user } = await requireUser()
 */
export async function requireUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) {
    throw NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return { supabase, user }
}

/**
 * Requires admin or superadmin role.
 * @returns {{ supabase, user, profile }}
 */
export async function requireAdmin() {
  const { supabase, user } = await requireUser()
  const { data: profile } = await supabase
    .from('profiles').select('role, username').eq('id', user.id).single()

  if (!profile || !['admin', 'superadmin'].includes(profile.role)) {
    throw NextResponse.json({ error: 'Forbidden — admin required' }, { status: 403 })
  }
  return { supabase, user, profile }
}

/**
 * Requires superadmin role specifically.
 * @returns {{ supabase, user, profile }}
 */
export async function requireSuperadmin() {
  const { supabase, user, profile } = await requireAdmin()
  if (profile.role !== 'superadmin') {
    throw NextResponse.json({ error: 'Forbidden — superadmin required' }, { status: 403 })
  }
  return { supabase, user, profile }
}

/**
 * Wraps a route handler with try/catch, converting thrown NextResponses or
 * Errors into proper JSON responses.
 *
 * @param {() => Promise<NextResponse>} fn
 */
export function withErrorHandler(fn) {
  return async (...args) => {
    try {
      return await fn(...args)
    } catch (err) {
      // Re-throw if it's already a NextResponse (from requireUser/requireAdmin)
      if (err instanceof NextResponse || (err && err.constructor?.name === 'Response')) return err
      console.error('[API Error]', err?.message ?? err)
      return NextResponse.json(
        { error: err?.message ?? 'Internal Server Error' },
        { status: err?.status ?? 500 }
      )
    }
  }
}

export const ok = (data, status = 200) => NextResponse.json(data, { status })
export const apiError = (message, status = 400, code = 'ERROR') => NextResponse.json({ error: message, code }, { status })
