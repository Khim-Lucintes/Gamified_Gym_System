// ─────────────────────────────────────────────────────────────────────────────
// IRONQUEST — Gamification Constants & Utility Functions
// All XP math, rank thresholds, and multiplier logic lives here.
// Never hard-code these numbers anywhere else in the codebase.
// ─────────────────────────────────────────────────────────────────────────────

// ─── Rank Tier Thresholds ────────────────────────────────────────────────────
export const RANK_THRESHOLDS = {
  bronze:   { min: 0,       max: 1000,   label: 'Bronze',   emoji: '🥉' },
  silver:   { min: 1001,    max: 5000,   label: 'Silver',   emoji: '🥈' },
  gold:     { min: 5001,    max: 15000,  label: 'Gold',     emoji: '🥇' },
  platinum: { min: 15001,   max: 40000,  label: 'Platinum', emoji: '💎' },
  diamond:  { min: 40001,   max: 100000, label: 'Diamond',  emoji: '🔷' },
  legend:   { min: 100001,  max: 300000, label: 'Legend',   emoji: '👑' },
}

// ─── Rank Colors (CSS values) ─────────────────────────────────────────────────
export const RANK_COLORS = {
  bronze:   '#cd7f32',
  silver:   '#94a3b8',
  gold:     '#f59e0b',
  platinum: '#60a5fa',
  diamond:  '#a78bfa',
  legend:   '#f472b6',
}

// ─── Sub-tier → position within tier (0=I, 1=II, 2=III) ─────────────────────
export const RANK_SUBS = ['I', 'II', 'III']

// ─── XP Award Amounts ────────────────────────────────────────────────────────
export const XP_AWARDS = {
  WORKOUT_COMPLETE:  100,
  PERSONAL_RECORD:   200,
  SET_LOGGED:         25,
  STREAK_7D:         500,
  STREAK_30D:       2000,
  INVITE_FRIEND:     300,
  WORKOUT_REVIEW:     20,
  CHALLENGE_EASY:    150,
  CHALLENGE_MEDIUM:  300,
  CHALLENGE_HARD:    450,
  CHALLENGE_BOSS:    600,
}

// ─── XP Multiplier Defaults ───────────────────────────────────────────────────
export const DEFAULT_MULTIPLIERS = {
  GOLD_PLUS:      1.2,  // Gold rank and above
  WEEKEND:        1.1,  // Saturday / Sunday
  CHALLENGE_WEEK: 1.5,  // During active challenge week
}

// ─── Badge Trigger Slugs ─────────────────────────────────────────────────────
export const BADGE_SLUGS = {
  FIRST_WORKOUT:   'first_workout',
  STREAK_7:        'streak_7',
  STREAK_30:       'streak_30',
  FIRST_PR:        'first_pr',
  PR_10:           'pr_10',
  SESSIONS_50:     'sessions_50',
  SESSIONS_100:    'sessions_100',
  RANK_SILVER:     'rank_silver',
  RANK_GOLD:       'rank_gold',
  RANK_PLATINUM:   'rank_platinum',
  RANK_DIAMOND:    'rank_diamond',
  RANK_LEGEND:     'rank_legend',
  CHALLENGE_FIRST: 'challenge_first',
  CHALLENGE_BOSS:  'challenge_boss',
  VOLUME_100K:     'volume_100k',
}

// ─── BMI Classification ───────────────────────────────────────────────────────
export const BMI_CLASSES = [
  { max: 18.5,  label: 'Underweight', color: '#60a5fa' },
  { max: 24.9,  label: 'Normal weight', color: '#22c55e' },
  { max: 29.9,  label: 'Overweight', color: '#f59e0b' },
  { max: Infinity, label: 'Obese', color: '#ef4444' },
]

// ─── Body Goal Labels ─────────────────────────────────────────────────────────
export const BODY_GOAL_LABELS = {
  lean_cut:      'Lean Cut',
  athletic_lean: 'Athletic Lean',
  body_recomp:   'Body Recomp',
  lean_bulk:     'Lean Bulk',
  mass_bulk:     'Mass Bulk',
  maintain:      'Maintain & Tone',
}

// ─── Calorie Goal Offsets (TDEE adjustment by goal) ──────────────────────────
export const CALORIE_OFFSETS = {
  lean_cut:      -500,
  athletic_lean: -200,
  body_recomp:   0,
  lean_bulk:     +250,
  mass_bulk:     +500,
  maintain:      0,
}

// ─── Training Focus Labels ────────────────────────────────────────────────────
export const FOCUS_LABELS = {
  flexibility:  'Flexibility',
  build_muscle: 'Build Muscle',
  gain_weight:  'Gain Weight',
  lose_weight:  'Lose Weight',
  endurance:    'Endurance',
  strength:     'Strength',
  posture:      'Posture',
  cardio:       'Cardio Health',
  core:         'Core Stability',
}

// ─── Difficulty Labels ────────────────────────────────────────────────────────
export const DIFFICULTY_LABELS = {
  easy:   'Easy',
  medium: 'Medium',
  hard:   'Hard',
  boss:   'Boss',
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper Functions
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Calculates BMI from weight and height.
 * @param {number} weightKg
 * @param {number} heightCm
 * @returns {number}
 */
export function calculateBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm || heightCm === 0) return 0
  const heightM = heightCm / 100
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10
}

/**
 * Returns BMI classification for a given BMI score.
 * @param {number} bmi
 * @returns {{ label: string, color: string }}
 */
export function getBMIClass(bmi) {
  for (const cls of BMI_CLASSES) {
    if (bmi <= cls.max) return cls
  }
  return BMI_CLASSES[BMI_CLASSES.length - 1]
}

/**
 * Calculates ideal weight range using the BMI 18.5–24.9 normal range.
 * @param {number} heightCm
 * @returns {{ low: number, high: number }}
 */
export function getIdealWeightRange(heightCm) {
  const heightM = heightCm / 100
  return {
    low:  Math.round(18.5 * heightM * heightM * 10) / 10,
    high: Math.round(24.9 * heightM * heightM * 10) / 10,
  }
}

/**
 * Calculates TDEE using Mifflin-St Jeor (moderate activity) for a male.
 * @param {number} weightKg
 * @param {number} heightCm
 * @param {number} [age=25]
 * @returns {number}
 */
export function calculateTDEE(weightKg, heightCm, age = 25) {
  const bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age) + 5
  return Math.round(bmr * 1.55)
}

/**
 * Calculates daily calorie target from TDEE + goal offset.
 * @param {number} tdee
 * @param {string} goal - body_goal enum
 * @returns {number}
 */
export function getCalorieTarget(tdee, goal) {
  return tdee + (CALORIE_OFFSETS[goal] ?? 0)
}

/**
 * Calculates macro split from calorie target.
 * @param {number} kcal
 * @returns {{ protein: number, carbs: number, fat: number }}
 */
export function getMacros(kcal) {
  return {
    protein: Math.round((kcal * 0.30) / 4),
    carbs:   Math.round((kcal * 0.40) / 4),
    fat:     Math.round((kcal * 0.30) / 9),
  }
}

/**
 * Converts imperial height (ft, in) to cm.
 */
export function ftInToCm(feet, inches) {
  return Math.round(((feet * 12) + Number(inches)) * 2.54)
}

/**
 * Converts lbs to kg.
 */
export function lbsToKg(lbs) {
  return Math.round(lbs * 0.453592 * 10) / 10
}

/**
 * Maps XP total to rank tier and sub-tier.
 * @param {number} xp
 * @returns {{ tier: string, sub: string }}
 */
export function getRankFromXP(xp) {
  let tier = 'bronze'
  for (const [name, thresh] of Object.entries(RANK_THRESHOLDS)) {
    if (xp >= thresh.min) tier = name
  }
  const thresh = RANK_THRESHOLDS[tier]
  const tierRange = thresh.max - thresh.min
  const xpInTier = Math.min(Math.max(xp - thresh.min, 0), tierRange)
  const segSize = tierRange / 3
  const subIndex = Math.min(Math.floor(xpInTier / segSize), 2)
  return { tier, sub: RANK_SUBS[subIndex] }
}

/**
 * Calculates XP progress percentage within the current tier.
 * @param {number} xp
 * @param {string} tier
 * @returns {number} 0–100
 */
export function getXPProgress(xp, tier) {
  const thresh = RANK_THRESHOLDS[tier]
  if (!thresh) return 0
  const xpInTier = Math.max(0, xp - thresh.min)
  const tierTotal = thresh.max - thresh.min
  return tierTotal > 0 ? Math.min(100, Math.round((xpInTier / tierTotal) * 100)) : 100
}

/**
 * Determines the rank color (CSS string) for a given tier.
 * @param {string} tier
 * @returns {string}
 */
export function getRankColor(tier) {
  return RANK_COLORS[tier] ?? '#64748b'
}

/**
 * Returns true if the current day is Saturday or Sunday (weekend bonus applies).
 * @returns {boolean}
 */
export function isWeekend() {
  const day = new Date().getDay()
  return day === 0 || day === 6
}

/**
 * Returns true if the given rank qualifies for the Gold+ passive XP bonus.
 * @param {string} tier
 * @returns {boolean}
 */
export function isGoldPlus(tier) {
  return ['gold', 'platinum', 'diamond', 'legend'].includes(tier)
}

/**
 * Calculates stacking XP multiplier for a user given active system config.
 * @param {string}  tier           - user's rank_tier
 * @param {Object}  config         - system_config key-value pairs
 * @returns {number}  e.g. 1.32
 */
export function calculateMultiplier(tier, config = {}) {
  if (config.xp_multipliers_active === false) return 1.0

  let mult = 1.0
  if (isGoldPlus(tier) && config.gold_plus_multiplier !== false) {
    mult *= parseFloat(config.gold_plus_multiplier ?? DEFAULT_MULTIPLIERS.GOLD_PLUS)
  }
  if (isWeekend() && config.weekend_multiplier !== false) {
    mult *= parseFloat(config.weekend_multiplier ?? DEFAULT_MULTIPLIERS.WEEKEND)
  }
  if (config.challenge_week_multiplier_active && config.challenge_week_multiplier !== false) {
    mult *= parseFloat(config.challenge_week_multiplier ?? DEFAULT_MULTIPLIERS.CHALLENGE_WEEK)
  }
  return Math.round(mult * 100) / 100
}
