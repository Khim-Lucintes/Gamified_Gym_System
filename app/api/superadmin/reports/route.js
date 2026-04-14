import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
import { getReports } from '@/lib/repositories/admin'

const VALID_STATUSES = ['open', 'reviewed', 'resolved', 'dismissed']

/**
 * GET /api/superadmin/reports
 * Superadmin-only. Returns paginated moderation reports.
 *
 * Query params:
 *   status   - 'open' | 'reviewed' | 'resolved' | 'dismissed' (default: 'open')
 *   page     - page number (default 1)
 *   pageSize - (default 50, max 100)
 */
export async function GET(request) {
  try {
    await requireSuperadmin()

    const { searchParams } = new URL(request.url)
    const status   = searchParams.get('status') || 'open'
    const page     = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '50', 10)))

    if (!VALID_STATUSES.includes(status)) {
      return apiError(`status must be one of: ${VALID_STATUSES.join(', ')}`, 400, 'INVALID_PARAM')
    }

    const { reports, total } = await getReports({ status, page, pageSize })

    return ok({
      reports,
      pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
    })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
