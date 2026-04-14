import { requireAdmin, ok, apiError } from '@/lib/api-auth'
import { banUser, flagUser, restoreUser } from '@/lib/services/admin.service'
import { getAdminUserDetail } from '@/lib/repositories/admin'

const ALLOWED_STATUSES = ['banned', 'flagged', 'active']

/**
 * GET /api/admin/users/[id]
 * Admin-only. Returns a single user's full detail view
 * (profile, focuses, session count, PRs, badges).
 */
export async function GET(request, { params }) {
  try {
    await requireAdmin()
    const { id: userId } = await params

    const user = await getAdminUserDetail(userId)
    if (!user) return apiError('User not found', 404, 'USER_NOT_FOUND')

    return ok({ user })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}

/**
 * PATCH /api/admin/users/[id]
 * Admin-only. Updates a user's status.
 *
 * Body: { action: 'ban' | 'flag' | 'restore', reason?: string }
 *
 * All actions are written to audit_log automatically by admin.service.
 */
export async function PATCH(request, { params }) {
  try {
    const { user: actor } = await requireAdmin()
    const { id: targetUserId } = await params
    const body = await request.json()
    const { action, reason = '' } = body

    if (!action) return apiError('action is required', 400, 'MISSING_FIELD')

    switch (action) {
      case 'ban':
        await banUser(actor.id, targetUserId, reason)
        break
      case 'flag':
        await flagUser(actor.id, targetUserId, reason)
        break
      case 'restore':
        await restoreUser(actor.id, targetUserId)
        break
      default:
        return apiError(`Invalid action. Must be one of: ban, flag, restore`, 400, 'INVALID_ACTION')
    }

    return ok({ success: true, action, targetUserId })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
