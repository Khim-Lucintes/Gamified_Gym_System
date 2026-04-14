import { requireSuperadmin, ok, apiError } from '@/lib/api-auth'
import { getAuditLog } from '@/lib/repositories/admin'

/**
 * GET /api/superadmin/audit-log
 * Superadmin-only. Returns paginated audit log entries.
 *
 * Query params:
 *   page     - page number (default 1)
 *   pageSize - items per page (default 50, max 100)
 */
export async function GET(request) {
  try {
    await requireSuperadmin()

    const { searchParams } = new URL(request.url)
    const page     = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '50', 10)))

    const { entries, total } = await getAuditLog({ page, pageSize })

    return ok({
      entries,
      pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
    })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
