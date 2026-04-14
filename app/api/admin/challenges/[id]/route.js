import { requireAdmin, ok, apiError } from '@/lib/api-auth'
import { publishChallenge, archiveChallenge } from '@/lib/services/admin.service'
import { createClient } from '@/lib/supabase/server'

/**
 * PATCH /api/admin/challenges/[id]
 * Admin-only. Transitions a challenge's status or updates its fields.
 *
 * Body (one of):
 *   { action: 'publish' }            → draft   → live
 *   { action: 'archive' }            → live    → archived
 *   { action: 'update', ...fields }  → updates title/description/xp_reward/expires_at
 */
export async function PATCH(request, { params }) {
  try {
    const { user: actor } = await requireAdmin()
    const { id: challengeId } = await params
    const body = await request.json()
    const { action, ...fields } = body

    if (!action) return apiError('action is required', 400, 'MISSING_FIELD')

    switch (action) {
      case 'publish':
        await publishChallenge(actor.id, challengeId)
        return ok({ success: true, action: 'published', challengeId })

      case 'archive':
        await archiveChallenge(actor.id, challengeId)
        return ok({ success: true, action: 'archived', challengeId })

      case 'update': {
        const supabase = await createClient()
        const allowed  = ['title', 'description', 'xp_reward', 'expires_at', 'difficulty']
        const updates  = Object.fromEntries(
          Object.entries(fields).filter(([k]) => allowed.includes(k))
        )

        if (Object.keys(updates).length === 0) {
          return apiError('No valid fields to update', 400, 'NO_FIELDS')
        }

        const { data, error } = await supabase
          .from('challenges')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', challengeId)
          .select('*')
          .single()

        if (error) return apiError(error.message, 500, 'UPDATE_FAILED')
        return ok({ challenge: data })
      }

      default:
        return apiError('Invalid action. Must be: publish, archive, or update', 400, 'INVALID_ACTION')
    }
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
