import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
import { updateReportStatus } from '@/lib/repositories/admin'

const VALID_ACTIONS = ['reviewed', 'resolved', 'dismissed']

/**
 * PATCH /api/superadmin/reports/[id]
 * Superadmin-only. Resolves or dismisses a moderation report.
 *
 * Body: { action: 'reviewed' | 'resolved' | 'dismissed' }
 */
export async function PATCH(request, { params }) {
  try {
    const { user: actor } = await requireSuperadmin()
    const { id: reportId } = await params
    const { action } = await request.json()

    if (!action) return apiError('action is required', 400, 'MISSING_FIELD')
    if (!VALID_ACTIONS.includes(action)) {
      return apiError(`action must be one of: ${VALID_ACTIONS.join(', ')}`, 400, 'INVALID_ACTION')
    }

    const report = await updateReportStatus(reportId, action, actor.id)
    return ok({ report })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
