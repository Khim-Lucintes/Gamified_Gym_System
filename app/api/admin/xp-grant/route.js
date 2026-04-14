import { requireAdmin, ok, apiError } from '@/lib/api-auth'
import { grantXP } from '@/lib/services/admin.service'

/**
 * POST /api/admin/xp-grant
 * Admin-only. Manually awards XP to a target user.
 * No multipliers applied — flat grant.
 * Written to audit_log with before/after XP diff.
 *
 * Body: { targetUserId: string, amount: number, note?: string }
 */
export async function POST(request) {
  try {
    const { user: actor } = await requireAdmin()
    const body = await request.json()
    const { targetUserId, amount, note = '' } = body

    if (!targetUserId) return apiError('targetUserId is required', 400, 'MISSING_FIELD')
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return apiError('amount must be a positive number', 422, 'INVALID_AMOUNT')
    }
    if (amount > 50000) {
      return apiError('amount cannot exceed 50,000 XP per grant', 422, 'AMOUNT_TOO_LARGE')
    }

    const result = await grantXP(actor.id, targetUserId, amount, note)

    return ok({ ...result, targetUserId, note })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
