import { requireAdmin, ok, apiError } from '@/lib/api-auth'
import { getAdminUsersList } from '@/lib/repositories/admin'

/**
 * GET /api/admin/users
 * Admin-only. Returns a paginated, filterable list of all users.
 *
 * Query params:
 *   status    - 'active' | 'banned' | 'flagged'
 *   rankTier  - 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'legend'
 *   search    - partial username match
 *   page      - page number (default 1)
 *   pageSize  - items per page (default 50, max 100)
 */
export async function GET(request) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(request.url)
    const status   = searchParams.get('status')   || undefined
    const rankTier = searchParams.get('rankTier') || undefined
    const search   = searchParams.get('search')   || undefined
    const page     = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '50', 10)))

    const { users, total } = await getAdminUsersList({ status, rankTier, search, page, pageSize })

    return ok({
      users,
      pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
    })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
