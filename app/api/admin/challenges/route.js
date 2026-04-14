import { requireAdmin, ok, apiError } from '@/lib/api-auth'
import { createChallenge } from '@/lib/services/admin.service'
import { getAllChallengesForAdmin } from '@/lib/repositories/challenge'

const VALID_DIFFICULTIES = ['easy', 'medium', 'hard', 'boss']

/**
 * GET /api/admin/challenges
 * Admin-only. Returns all challenges (any status) with entry counts.
 */
export async function GET() {
  try {
    await requireAdmin()
    const challenges = await getAllChallengesForAdmin()
    return ok({ challenges })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}

/**
 * POST /api/admin/challenges
 * Admin-only. Creates a new challenge in 'draft' status.
 *
 * Body: {
 *   title: string,
 *   description?: string,
 *   difficulty: 'easy' | 'medium' | 'hard' | 'boss',
 *   xp_reward: number,
 *   expires_at: string (ISO date),
 * }
 */
export async function POST(request) {
  try {
    const { user: actor } = await requireAdmin()
    const body = await request.json()

    const { title, description = '', difficulty, xp_reward, expires_at } = body

    if (!title)      return apiError('title is required', 400, 'MISSING_FIELD')
    if (!difficulty) return apiError('difficulty is required', 400, 'MISSING_FIELD')
    if (!expires_at) return apiError('expires_at is required', 400, 'MISSING_FIELD')
    if (!VALID_DIFFICULTIES.includes(difficulty)) {
      return apiError(`difficulty must be one of: ${VALID_DIFFICULTIES.join(', ')}`, 422, 'INVALID_DIFFICULTY')
    }
    if (!xp_reward || xp_reward <= 0) {
      return apiError('xp_reward must be a positive number', 422, 'INVALID_XP_REWARD')
    }

    const challenge = await createChallenge(actor.id, {
      title,
      description,
      difficulty,
      xp_reward: parseInt(xp_reward, 10),
      expires_at,
    })

    return ok({ challenge }, 201)
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
