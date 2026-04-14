import { createClient } from '@/lib/supabase/server'
import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
import { updateSystemConfig } from '@/lib/services/admin.service'

/**
 * GET /api/superadmin/config
 * Superadmin-only. Returns all system_config key-value pairs.
 */
export async function GET() {
  try {
    await requireSuperadmin()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('system_config')
      .select('key, value, updated_at')
      .order('key', { ascending: true })

    if (error) return apiError(error.message, 500, 'DB_ERROR')

    // Return as a flat object + raw array for UI flexibility
    const configMap = Object.fromEntries(data.map(r => [r.key, r.value]))
    return ok({ config: configMap, rows: data })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}

/**
 * PATCH /api/superadmin/config
 * Superadmin-only. Updates a single config key.
 *
 * Body: { key: string, value: string }
 *
 * Value is always stored as a string (boolean flags as 'true'/'false').
 * Written to audit_log automatically by admin.service.
 */
export async function PATCH(request) {
  try {
    const { user: actor } = await requireSuperadmin()
    const { key, value } = await request.json()

    if (!key)           return apiError('key is required', 400, 'MISSING_FIELD')
    if (value == null)  return apiError('value is required', 400, 'MISSING_FIELD')

    // Coerce value to string (all config values stored as strings)
    await updateSystemConfig(actor.id, key, String(value))

    return ok({ updated: true, key, value: String(value) })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
