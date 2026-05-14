import { requireUser, ok, apiError } from '@/lib/api-auth'
import { startOrResumeSession } from '@/lib/services/session.service'

/**
 * POST /api/session/start
 * Body: { workoutId: string, notes?: string }
 *
 * Starts a new workout session for the authenticated user.
 * Enforces rank gate (e.g. Gold-locked workouts are blocked for Bronze users).
 * Returns the newly created session row.
 */
export async function POST(request) {
  try {
    const { user } = await requireUser()
    const body = await request.json()
    const { workoutId, notes = '' } = body

    if (!workoutId) {
      return apiError('workoutId is required', 400, 'MISSING_FIELD')
    }

    const { session } = await startOrResumeSession(user.id, workoutId, notes)
    return ok({ session }, 201)
  } catch (err) {
    if (err instanceof Response) return err
    // Rank gate violations return a clear message from session.service
    if (err.message?.includes('requires')) {
      return apiError(err.message, 403, 'RANK_GATE_BLOCKED')
    }
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
