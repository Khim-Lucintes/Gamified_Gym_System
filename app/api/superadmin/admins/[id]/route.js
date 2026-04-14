import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
import { promoteToAdmin, revokeAdmin } from '@/lib/services/admin.service'

/**
 * PATCH /api/superadmin/admins/[id]
 * Superadmin-only. Promotes or revokes a user's admin role.
 *
 * Body: { action: 'promote' | 'revoke' }
 *
 * NOTE: Promoting to 'superadmin' is intentionally NOT supported
 * via this API — that must be done directly in Supabase.
 * Revoking a superadmin is also blocked.
 */
export async function PATCH(request, { params }) {
  try {
    const { user: actor } = await requireSuperadmin()
    const { id: targetUserId } = await params
    const { action } = await request.json()

    if (!action) return apiError('action is required', 400, 'MISSING_FIELD')

    switch (action) {
      case 'promote':
        await promoteToAdmin(actor.id, targetUserId)
        return ok({ success: true, action: 'promoted', targetUserId, newRole: 'admin' })

      case 'revoke':
        await revokeAdmin(actor.id, targetUserId)
        return ok({ success: true, action: 'revoked', targetUserId, newRole: 'user' })

      default:
        return apiError('action must be: promote or revoke', 400, 'INVALID_ACTION')
    }
  } catch (err) {
    if (err instanceof Response) return err
    // Surface intentional blocks clearly (e.g. "Cannot modify superadmin role")
    if (err.message?.includes('Cannot')) return apiError(err.message, 403, 'OPERATION_BLOCKED')
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
