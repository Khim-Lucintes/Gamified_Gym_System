import { createNotification } from '@/lib/repositories/notification'

/**
 * Notifies a user about a new badge earned.
 */
export async function notifyBadgeEarned(userId, badgeName) {
  return createNotification(
    userId,
    'badge',
    '🏅 New Badge Earned!',
    `You've earned the "${badgeName}" badge! Check your profile to see it.`,
    { badgeName }
  )
}

/**
 * Notifies a user about a level up.
 */
export async function notifyLevelUp(userId, level) {
  return createNotification(
    userId,
    'level_up',
    '✨ Level Up!',
    `Congratulations! You've reached Level ${level}. Keep up the grind!`,
    { level }
  )
}

/**
 * Notifies a user about a challenge completion.
 */
export async function notifyChallengeComplete(userId, challengeTitle, xpReward) {
  return createNotification(
    userId,
    'challenge_complete',
    '⚔️ Challenge Conquered!',
    `You completed "${challengeTitle}" and earned +${xpReward} XP!`,
    { challengeTitle, xpReward }
  )
}

/**
 * Notifies a user about a new follower (social).
 */
export async function notifyNewFollower(userId, followerUsername) {
  return createNotification(
    userId,
    'social',
    '👥 New Follower!',
    `@${followerUsername} started following you.`,
    { followerUsername }
  )
}
