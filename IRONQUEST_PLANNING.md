# IronQuest — Gamified Gym App
### Complete Project Planning Document

> **Stack:** Next.js 14 · Supabase · Tailwind CSS · DaisyUI · Framer Motion  
> **Domain:** ironquest.gg  
> **Status:** Planning phase

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [User Roles](#2-user-roles)
3. [Body Goal & Onboarding System](#3-body-goal--onboarding-system)
4. [Rank & XP System](#4-rank--xp-system)
5. [Workout System](#5-workout-system)
6. [BMI & Health Metrics](#6-bmi--health-metrics)
7. [Leaderboard & Rankings](#7-leaderboard--rankings)
8. [Admin Dashboard](#8-admin-dashboard)
9. [Superadmin Dashboard](#9-superadmin-dashboard)
10. [Screen Map](#10-screen-map)
11. [Database Schema](#11-database-schema)
12. [UI Framework & Tech Stack](#12-ui-framework--tech-stack)
13. [Project Name](#13-project-name)
14. [Implementation Status & Roadmap](#14-implementation-status--roadmap)
15. [Service Layer Architecture](#15-service-layer-architecture)
16. [API Routes](#16-api-routes)
17. [Component Architecture](#17-component-architecture)
18. [Social Features & Notifications](#18-social-features--notifications)
19. [Active Session UX Deep-Dive](#19-active-session-ux-deep-dive)
20. [Error Handling Strategy](#20-error-handling-strategy)
21. [Deployment & Operations](#21-deployment--operations)

---

## 1. Project Overview

**IronQuest** is a gamified gym workout web application built with Next.js 14 and Supabase. Users earn XP, climb rank tiers, complete challenges, log workouts, and compete on leaderboards — all powered by a goal-personalized training plan derived from their body metrics and fitness objectives.

### Core Pillars

| Pillar | Description |
|---|---|
| **Gamification** | XP system, rank tiers, badges, challenges, leaderboard |
| **Personalization** | Body goal selection, BMI check, training focus, calorie targets |
| **Social** | Friend follows, activity feed, friend leaderboard |
| **Administration** | Admin user management, superadmin platform control |

### Key Features at a Glance

- 6 body goal archetypes (lean cut → mass bulk)
- 9 training focus areas (multi-select)
- Live BMI calculator with metric/imperial toggle
- 6 rank tiers × 3 sub-tiers = 18 total levels
- XP multiplier system (stacking)
- Weekly, monthly, and all-time leaderboards
- Tiered leaderboard (compete within your rank)
- Friends-only leaderboard
- Top 3 podium with animated rank display
- Challenges with difficulty ratings (Easy → Boss)
- Admin panel for user and challenge management
- Superadmin panel for platform config, feature flags, and audit log

---

## 2. User Roles

The platform has **three roles** with progressively expanding permissions.

### Role Hierarchy

```
Superadmin
    └── Admin
            └── User
```

### Role Permissions Matrix

| Permission | User | Admin | Superadmin |
|---|:---:|:---:|:---:|
| View own data | ✅ | ✅ | ✅ |
| Log workouts & sets | ✅ | ✅ | ✅ |
| View leaderboard | ✅ | ✅ | ✅ |
| View all users | ❌ | ✅ | ✅ |
| Ban / suspend users | ❌ | ✅ | ✅ |
| Create challenges | ❌ | ✅ | ✅ |
| Edit workout library | ❌ | ✅ | ✅ |
| Review reports | ❌ | ✅ | ✅ |
| Promote / revoke admins | ❌ | ❌ | ✅ |
| XP config & feature flags | ❌ | ❌ | ✅ |
| System health & audit log | ❌ | ❌ | ✅ |
| Billing & MRR data | ❌ | ❌ | ✅ |

### Role Assignment

- Default role on signup: `user`
- Role stored in `profiles.role` as enum `(user | admin | superadmin)`
- Promotions logged to `audit_log` table
- Middleware at `/admin/*` and `/superadmin/*` checks session role server-side

---

## 3. Body Goal & Onboarding System

New users complete a **4-step onboarding wizard** before accessing the main app. This data drives their calorie targets, weekly workout structure, and training focus breakdown.

### Step 1 — Body Goal Selection

Users pick one of six goal archetypes:

| Goal | Description | Training Phase | Calorie Strategy |
|---|---|---|---|
| **Lean cut** | Reduce body fat, reveal definition | Cut | TDEE − 500 kcal |
| **Athletic lean** | Balanced muscle + low fat | Cut / Maintain | TDEE − 200 kcal |
| **Body recomp** | Lose fat and build muscle simultaneously | Recomp | TDEE (maintenance) |
| **Lean bulk** | Gain muscle with minimal fat | Lean bulk | TDEE + 250 kcal |
| **Mass bulk** | Maximum muscle and weight gain | Bulk | TDEE + 500 kcal |
| **Maintain & tone** | Keep current weight, improve shape | Maintain | TDEE (maintenance) |

### Step 2 — Training Focus (Multi-select)

Users select all focuses that apply. These map to specific workout prescriptions on the plan result screen.

| Focus | Training Prescription |
|---|---|
| Flexibility | Daily 20-min mobility work, yoga flows |
| Build muscle | Progressive overload: 4×8–12 reps, compounds 3–4×/wk |
| Gain weight | Calorie surplus + protein-heavy diet, sleep priority |
| Lose weight | Calorie deficit + HIIT cardio 3×/wk, macro tracking |
| Endurance | Zone 2 cardio 30–45 min, 3×/wk |
| Strength | Heavy compounds 3–5 reps: deadlift, squat, bench, OHP |
| Posture | Scapular pulls, face pulls, hip flexor stretching — 10 min daily |
| Cardio health | Heart-rate zone training, mix of LISS and HIIT |
| Core stability | Planks, anti-rotation, pallof press — integrated every session |

### Step 3 — Height & Weight

- Supports **metric** (cm / kg) and **imperial** (ft+in / lbs)
- All values stored in cm and kg internally
- BMI calculated live as user types (see [Section 6](#6-bmi--health-metrics))
- Ideal weight range shown based on height

### Step 4 — Personalized Plan Output

Generated from the combination of goal + focuses + body metrics:

- **BMI score** with classification
- **Daily calorie target** (TDEE-based)
- **Training phase label** (Cut / Recomp / Lean bulk / Bulk / Maintain)
- **Focus breakdowns** with coaching notes
- **Weekly workout structure** (day-by-day schedule)
- **Nutrition guidance** with macro split

### Onboarding Data Storage

```
profiles.body_goal        → enum body_goal
profiles.unit_system      → enum unit_system
profiles.height_cm        → numeric(5,1)
profiles.weight_kg        → numeric(5,1)
profiles.bmi              → computed column
profiles.onboarding_done  → boolean
profile_focuses           → junction table (profile_id, focus)
```

---

## 4. Rank & XP System

### Rank Tiers

| Tier | XP Range | Sub-tiers | Badge Color |
|---|---|---|---|
| 🥉 **Bronze** | 0 – 1,000 XP | Bronze I / II / III | Copper |
| 🥈 **Silver** | 1,001 – 5,000 XP | Silver I / II / III | Gray |
| 🥇 **Gold** | 5,001 – 15,000 XP | Gold I / II / III | Amber |
| 💎 **Platinum** | 15,001 – 40,000 XP | Platinum I / II / III | Blue |
| 🔷 **Diamond** | 40,001 – 100,000 XP | Diamond I / II / III | Purple |
| 👑 **Legend** | 100,001+ XP | Legend I / II / III | Pink |

Each rank has **3 sub-tiers** (I → II → III). Players climb Bronze I → Bronze II → Bronze III → Silver I, etc.

### XP Award Table

| Action | XP Earned | Notes |
|---|---|---|
| Complete a workout | +100 XP | Base reward per session |
| Hit a personal record | +200 XP | Weight or rep PR on any lift |
| Log every set in session | +25 XP | Per set logged |
| 7-day streak | +500 XP | Consecutive days with a log |
| 30-day streak | +2,000 XP | Bonus badge awarded |
| Complete a challenge | +150–600 XP | Varies by difficulty |
| Invite a friend | +300 XP | After they complete 1 workout |
| Leave a workout review | +20 XP | Max 1 per day |
| Admin grant | Variable | Manual XP from admin panel |

### XP Multipliers

Multipliers stack **multiplicatively** (not additively):

| Multiplier | Value | Condition |
|---|---|---|
| Gold+ passive | 1.2× | User is Gold rank or above |
| Weekend bonus | 1.1× | Saturday or Sunday |
| Challenge week | 1.5× | During active challenge weeks |

> **Example:** A Gold user who completes a workout on a Saturday during challenge week earns:  
> `100 × 1.2 × 1.1 × 1.5 = 198 XP`

### Rank Calculation Function

Rank tier and sub-tier are recalculated after every XP award via `fn_recalculate_rank(xp)`:

```sql
-- Tier boundaries
bronze:   0 – 1,000
silver:   1,001 – 5,000
gold:     5,001 – 15,000
platinum: 15,001 – 40,000
diamond:  40,001 – 100,000
legend:   100,001+

-- Sub-tier: divide tier range into 3 equal segments
-- I = lower third, II = middle, III = upper third
```

### Rank-Up Events

When a user crosses a tier or sub-tier boundary:
- Animated rank-up screen shown (Framer Motion `AnimatePresence`)
- Push notification (Supabase Realtime)
- Badge awarded (e.g., `rank_gold`, `rank_legend`)
- Logged to `xp_events` with reason `rank_up_bonus`

---

## 5. Workout System

### Workout Library

Workouts are created by admins and gated by rank tier:

| Rank Unlock | Example Workouts | XP Reward |
|---|---|---|
| 🥉 Bronze | Beginner Full Body, Mobility Flow | +60–100 XP |
| 🥈 Silver | Push Day Hypertrophy, Leg Day Power | +100–140 XP |
| 🥇 Gold | Olympic Lifting Circuit, Gauntlet Challenge | +150–600 XP |

### Workout Session Flow

```
1. User opens workout from library
2. Session created (workout_sessions row, completed_at = null)
3. User logs sets → session_sets rows inserted
4. Each set checked against personal_records
5. If new PR → is_pr = true, XP bonus triggered
6. User ends session → completed_at set
7. Trigger fires → streak updated
8. fn_award_xp called → XP event logged, profile updated
9. Rank recalculated → rank-up animation if applicable
```

### Workout Template Schema

```
workouts
  ├── id, title, description
  ├── muscle_groups[]       → array of muscle_group enum
  ├── duration_min          → estimated time
  ├── difficulty            → easy | medium | hard | boss
  ├── rank_required         → unlock gate
  ├── xp_reward             → base XP for completion
  └── is_published          → boolean

workout_exercises
  ├── workout_id → workouts.id
  ├── name, sets, reps, rest_sec
  └── sort_order
```

### Personal Records

- One row per user per exercise in `personal_records`
- Updated in-place when a new PR is set (upsert on `user_id, exercise_name`)
- Triggers `+200 XP` award via `fn_award_xp`
- Displayed on user profile as a badge collection

---

## 6. BMI & Health Metrics

### BMI Classification

| BMI Range | Category | Bar Color |
|---|---|---|
| < 18.5 | Underweight | Blue |
| 18.5 – 24.9 | Normal weight | Green ✅ |
| 25.0 – 29.9 | Overweight | Amber |
| ≥ 30.0 | Obese | Red |

### BMI Formula

```
BMI = weight_kg / (height_m)²
```

BMI is stored as a **PostgreSQL generated column**:

```sql
bmi numeric(4,1) generated always as (
  round(weight_kg / ((height_cm / 100) * (height_cm / 100)), 1)
) stored
```

### Ideal Weight Range

Calculated and displayed for the user's height based on the normal BMI range (18.5–24.9):

```
ideal_low_kg  = 18.5 × (height_m)²
ideal_high_kg = 24.9 × (height_m)²
```

### Calorie Target Calculation (TDEE)

```
BMR  = (10 × weight_kg) + (6.25 × height_cm) − (5 × age) + 5
TDEE = BMR × 1.55   (moderate activity level)

Calorie target = TDEE ± goal adjustment
```

### Macro Split (from calorie target)

| Macro | Percentage | Formula |
|---|---|---|
| Protein | 30% | `(kcal × 0.30) / 4` grams |
| Carbs | 40% | `(kcal × 0.40) / 4` grams |
| Fat | 30% | `(kcal × 0.30) / 9` grams |

---

## 7. Leaderboard & Rankings

### Leaderboard Filters

| Dimension | Options |
|---|---|
| **Period** | Weekly · Monthly · All-time |
| **Scope** | Global · My rank tier · Friends only |

### Top 3 Podium

- Visual podium with platform heights (1st tallest, 2nd medium, 3rd shortest)
- Gold star crown on #1
- Avatar initials, username, rank badge, and XP shown per slot
- Animated reveal on page load (Framer Motion stagger)

### "You" Banner

Always pinned above the ranked list, regardless of user position:
- Shows current position (#28, etc.)
- Shows XP gap to the next position above
- Highlighted in blue info color

### Ranked List Rows

Each row shows:
- Position number (1st / 2nd / 3rd text, then #N)
- Avatar initials + color
- Username + `(you)` indicator on own row
- Rank badge pill
- Body goal
- 7-dot streak indicator (green = active days)
- XP total for the period
- Weekly XP delta

### Leaderboard Data

```sql
-- Live weekly view (used for Weekly tab)
v_leaderboard_weekly
  → aggregates xp_events from date_trunc('week', now())
  → grouped by user, ordered by xp_this_week DESC

-- All-time view
v_leaderboard_alltime
  → ordered by profiles.total_xp DESC

-- Rank-tier filter
WHERE rank_tier = currentUserRank

-- Friends filter
WHERE user_id IN (
  SELECT following_id FROM follows WHERE follower_id = currentUserId
)
```

### Weekly Snapshots (Cron)

- Vercel Cron runs every Monday at 00:01
- Inserts into `leaderboard_snapshots` (week_start, user_id, rank_tier, xp_gained, position)
- Powers the "Monthly" tab by summing 4 weekly snapshots

---

## 8. Admin Dashboard

Accessible at `/admin`. Requires `role = 'admin' OR 'superadmin'`.

### Admin Nav Items

- **Overview** — aggregate platform stats + activity feed
- **Users** — full user table with goal, rank, XP, status; ban/flag actions
- **Challenges** — create, draft, publish, expire challenges

### Overview Stats

| Metric | Source |
|---|---|
| Total users | `COUNT(*) FROM profiles` |
| Active (7 days) | `COUNT(*) WHERE last_active_date >= now() - 7d` |
| Sessions this week | `COUNT(*) FROM workout_sessions WHERE started_at >= week_start` |
| New PRs today | `COUNT(*) FROM personal_records WHERE achieved_at >= today` |

### Rank Distribution Chart

Horizontal bar chart showing user count per rank tier (Bronze → Legend).

### User Management Table

| Column | Notes |
|---|---|
| Username | Link to profile |
| Goal | body_goal enum label |
| Rank | Colored badge |
| XP | Numeric |
| Status | Active / Inactive / Flagged |
| Actions | View · Edit · Ban · Dismiss |

### Challenge Management

| Column | Notes |
|---|---|
| Title | — |
| Difficulty | Easy / Medium / Hard / Boss badge |
| XP Reward | — |
| Entries | Count of challenge_entries |
| Expires | Date |
| Status | Draft / Live badge |
| Actions | Edit · Publish · Archive |

---

## 9. Superadmin Dashboard

Accessible at `/superadmin`. Requires `role = 'superadmin'`.

Includes **everything in Admin** plus:

### Additional Nav Items

- **Overview** — adds MRR, uptime, admin count
- **Admins** — roster with promote/revoke controls
- **Config & flags** — live feature flag toggles + XP multiplier config
- **Reports** — moderation queue with flag/ban actions

### System Health Panel

| Metric | Healthy Threshold |
|---|---|
| API latency | < 300ms avg |
| DB load | < 70% |
| Queue depth | < 50 jobs |
| CDN cache hit rate | > 80% |
| Storage usage | Shown as GB / limit |

### Audit Log

Every admin and superadmin action is written to `audit_log`:

```
actor_id   → who did it
action     → 'ban_user' | 'promote_admin' | 'update_xp_config' | …
target_type → 'user' | 'challenge' | 'workout'
target_id  → UUID of affected entity
payload    → JSONB before/after diff
created_at → immutable timestamp
```

### Feature Flags & XP Config

Toggled live via `system_config` key-value table:

| Key | Default | Description |
|---|---|---|
| `xp_multipliers_active` | `true` | Master switch for all multipliers |
| `weekend_multiplier` | `1.1` | Weekend bonus |
| `gold_plus_multiplier` | `1.2` | Gold+ passive bonus |
| `challenge_week_multiplier` | `1.5` | Challenge week bonus |
| `pr_bonus_enabled` | `true` | PR XP bonus active |
| `leaderboard_visible` | `true` | Show leaderboard |
| `social_feed_enabled` | `true` | Friend activity feed |
| `camera_velocity_enabled` | `false` | Bar velocity via camera |
| `realtime_enabled` | `true` | Supabase Realtime events |
| `maintenance_mode` | `false` | App-wide maintenance gate |

### Admin Roster Table

| Column | Notes |
|---|---|
| Name | Username |
| Role | `admin` or `superadmin` pill |
| Permissions | Comma-list of granted scopes |
| Last active | Relative timestamp |
| Status | Active / Inactive |
| Action | Revoke (admin only; superadmin cannot be revoked by UI) |

---

## 10. Screen Map

### User Screens

| Route | Screen | Key Components |
|---|---|---|
| `/` | Dashboard | Rank badge, XP bar, daily streak, today's workout, challenge cards, friend feed |
| `/workouts` | Workout library | Grid with lock overlay, rank filter, difficulty filter, preview modal |
| `/session/[id]` | Active session | Rest timer, live XP counter, set logger, PR toast, end session flow |
| `/profile/[username]` | User profile | Rank display, badge grid, workout heatmap, stat highlights |
| `/leaderboard` | Leaderboard | Podium, "you" banner, ranked list, period + scope filters |
| `/challenges` | Challenges | Active challenges, countdown timers, difficulty badges, progress bars |
| `/onboarding` | Goal setup wizard | 4-step flow: goal → focuses → height/weight/BMI → plan result |

### Admin Screens

| Route | Screen |
|---|---|
| `/admin` | Overview dashboard |
| `/admin/users` | User management table |
| `/admin/challenges` | Challenge management |

### Superadmin Screens

| Route | Screen |
|---|---|
| `/superadmin` | Platform overview (+ MRR, uptime) |
| `/superadmin/admins` | Admin roster |
| `/superadmin/config` | Feature flags & XP config |
| `/superadmin/reports` | Moderation report queue |

---

## 11. Database Schema

### Tables (16 total)

| Table | Category | Description |
|---|---|---|
| `profiles` | Core | Extends auth.users with rank, XP, BMI, goal, streak |
| `profile_focuses` | Core | Multi-select training focuses (junction table) |
| `workouts` | Core | Workout template library |
| `workout_exercises` | Core | Exercises within a workout template |
| `workout_sessions` | Core | User workout logs |
| `session_sets` | Core | Individual sets within a session |
| `personal_records` | Gamification | Best lift per exercise per user |
| `xp_events` | Gamification | Immutable XP ledger (append-only) |
| `challenges` | Gamification | Admin-created challenges |
| `challenge_entries` | Gamification | User participation and progress |
| `badge_definitions` | Gamification | Master badge list (15 pre-seeded) |
| `user_badges` | Gamification | Badges earned by users |
| `leaderboard_snapshots` | Gamification | Weekly XP snapshots (cron) |
| `follows` | Social | Directed follow graph |
| `reports` | Admin | Moderation reports |
| `audit_log` | Admin | Immutable admin action log |
| `system_config` | System | Feature flags & XP config |
| `badge_definitions` | System | Badge master list |

### Views (4 total)

| View | Description |
|---|---|
| `v_leaderboard_weekly` | Live weekly XP aggregation with rank position |
| `v_leaderboard_alltime` | All-time ranking by total_xp |
| `v_user_summary` | Per-user dashboard rollup (sessions, volume, PRs) |
| `v_admin_users` | Admin user list with session counts and open reports |

### Key Functions

| Function | Description |
|---|---|
| `fn_award_xp(user_id, amount, reason, ...)` | Single entry point for all XP awards. Atomic: updates total_xp, recalculates rank, inserts xp_events row |
| `fn_recalculate_rank(xp)` | Maps XP total → (tier, sub) enum pair |
| `fn_update_streak()` | Trigger: increments or resets streak_days on session completion |
| `fn_handle_new_user()` | Trigger: auto-creates profiles row on auth.users insert |
| `fn_set_updated_at()` | Trigger: maintains updated_at on all relevant tables |

### Row-Level Security

- **Users:** read/write own data only
- **Admins:** read all users, write challenges and workouts
- **Superadmins:** full access including system_config
- **XP inserts:** locked to `security definer` functions — clients cannot self-award XP
- **Audit log:** append-only via admin functions; no client deletes

### Enums

```sql
user_role:          user | admin | superadmin
rank_tier:          bronze | silver | gold | platinum | diamond | legend
rank_sub:           I | II | III
body_goal:          lean_cut | athletic_lean | body_recomp | lean_bulk | mass_bulk | maintain
training_focus:     flexibility | build_muscle | gain_weight | lose_weight |
                    endurance | strength | posture | cardio | core
unit_system:        metric | imperial
challenge_difficulty: easy | medium | hard | boss
challenge_status:   draft | live | expired | archived
xp_reason:          workout_complete | personal_record | streak_7d | streak_30d |
                    challenge_complete | set_logged | invite_friend |
                    workout_review | rank_up_bonus | admin_grant
report_type:        spam | abuse | bot | inappropriate | other
report_status:      open | reviewed | resolved | dismissed
muscle_group:       chest | back | shoulders | biceps | triceps |
                    legs | glutes | core | cardio | full_body
```

---

## 12. UI Framework & Tech Stack

### Core Stack

| Layer | Technology | Why |
|---|---|---|
| **Framework** | Next.js 14 App Router | Server components, Server Actions, file-based routing |
| **Database** | Supabase (PostgreSQL) | Auth, Realtime, RLS, Storage in one platform |
| **ORM** | Drizzle ORM | Type-safe schema, edge-compatible with Neon/Supabase |
| **Auth** | Auth.js v5 (NextAuth) | Google + Discord OAuth; session in DB |
| **Styling** | Tailwind CSS v4 | Utility-first, 100× faster incremental builds |
| **Components** | DaisyUI (night/cyberpunk theme) | Gaming-ready themes, zero config |
| **Headless** | Shadcn UI | Copy-paste components on Radix UI primitives |
| **Animation** | Framer Motion (Motion v11) | Rank-up screens, XP bursts, leaderboard stagger |
| **State** | Zustand | Live session state: current set, rest timer, XP accumulation |
| **Realtime** | Supabase Realtime | Activity feed, leaderboard updates, rank-up notifications |
| **Deployment** | Vercel | Edge functions, Vercel Cron for weekly jobs |

### UI Tier Ratings (for gamification)

| Framework | Gaming Score | Use In Project |
|---|---|---|
| Tailwind CSS | 98/100 | ✅ Base layer — all styling |
| DaisyUI | 94/100 | ✅ Theme + component shortcuts |
| Framer Motion | 96/100 | ✅ All animations |
| Shadcn UI | 85/100 | ✅ Radix primitives (Dialog, Select, etc.) |
| NextUI v2 | 88/100 | Optional alternative to Shadcn |
| GSAP | 99/100 | Optional — cinematic rank-up sequences only |
| tsParticles | 90/100 | ✅ XP gain confetti bursts |
| Three.js / R3F | 100/100 | Optional — Legend-tier 3D badge reveal |

### Animation Responsibilities

| Moment | Tool | Detail |
|---|---|---|
| Rank-up screen | Framer Motion `AnimatePresence` | Scale + fade in badge |
| XP bar fill | Framer Motion `motion.div` | Width transition on session end |
| Leaderboard rows | Framer Motion `stagger` | Rows cascade in on load |
| Challenge completion | tsParticles confetti preset | Burst on `completed = true` |
| Workout card hover | Framer Motion `whileHover` | Scale 1.03 + border glow |
| Page transitions | Framer Motion `layout` | Shared layout between routes |

### Vercel Cron Jobs

| Job | Schedule | Action |
|---|---|---|
| Weekly leaderboard snapshot | Monday 00:01 | Insert into `leaderboard_snapshots` |
| Streak decay check | Daily 00:00 | Reset streak if `last_active_date < yesterday` |
| Challenge expiry | Hourly | Set `status = 'expired'` where `expires_at < now()` |
| Challenge week check | Daily | Toggle `challenge_week_multiplier` config |

---

## 13. Project Name

### Top Candidates

| Name | Domain | Vibe | Tagline |
|---|---|---|---|
| **IronQuest** ⭐ | ironquest.gg | Power + Gaming | *Every workout is a quest. Every PR is a conquest.* |
| **RepForge** | repforge.app | Power + Gaming | *Where reps shape legends.* |
| **RankFit** | rankfit.app | Gaming + Sleek | *Train. Rank up. Dominate.* |
| **LegendLift** | legendlift.app | Power + Gaming | *Train until you're legendary.* |
| **GrindRank** | grindrank.gg | Power + Gaming | *The grind is the game.* |
| **VaultFit** | vaultfit.app | Sleek + Clean | *Unlock your potential. Level by level.* |

### Recommended: IronQuest

- `.gg` domain signals gaming culture instantly
- "Iron" is timeless gym language universally understood
- "Quest" maps directly to the XP/rank/challenge journey mechanic
- Short, memorable, App Store-friendly
- Strong visual branding potential (shield, quest marker, iron texture)

---

## Appendix: Pre-seeded Badge Definitions

| Slug | Name | XP Bonus | Trigger |
|---|---|---|---|
| `first_workout` | First rep | +50 XP | Complete 1st workout |
| `streak_7` | Week warrior | +100 XP | 7-day streak |
| `streak_30` | Iron will | +500 XP | 30-day streak |
| `first_pr` | New record | +100 XP | First personal record |
| `pr_10` | Record breaker | +200 XP | 10 personal records |
| `sessions_50` | Half century | +300 XP | 50 sessions completed |
| `sessions_100` | Centurion | +500 XP | 100 sessions completed |
| `rank_silver` | Silver climber | +100 XP | Reach Silver rank |
| `rank_gold` | Gold standard | +250 XP | Reach Gold rank |
| `rank_platinum` | Platinum elite | +500 XP | Reach Platinum rank |
| `rank_diamond` | Diamond tier | +1,000 XP | Reach Diamond rank |
| `rank_legend` | Living legend | +2,000 XP | Reach Legend rank |
| `challenge_first` | Challenge accepted | +100 XP | Complete 1st challenge |
| `challenge_boss` | Boss slayer | +600 XP | Complete a Boss challenge |
| `volume_100k` | Volume king | +400 XP | Lift 100,000 kg total |

---

## 14. Implementation Status & Roadmap

### Current Build State (as of April 2026)

| Layer | File / Module | Status |
|---|---|---|
| **Auth** | `app/actions/auth.js` — login, signup, logout | ✅ Done |
| **Supabase Client** | `lib/supabase/client.js` — browser client | ✅ Done |
| **Supabase Server** | `lib/supabase/server.js` — server component client | ✅ Done |
| **Supabase Middleware** | `lib/supabase/middleware.js` — session refresh | ✅ Done |
| **Middleware** | `middleware.js` — auth guard, role check, onboarding gate | ✅ Done |
| **User Repository** | `lib/repositories/user.js` — profile, onboarding, summary | ✅ Done |
| **Workout Repository** | `lib/repositories/workout.js` — library, sessions, sets, XP RPC | ✅ Done |
| **Challenge Repository** | `lib/repositories/challenge.js` — stub | ⚠️ Stub |
| **Leaderboard Repository** | `lib/repositories/leaderboard.js` — stub | ⚠️ Stub |
| **Onboarding Action** | `app/actions/onboarding.js` — save onboarding data | ✅ Done |
| **Workout Action** | `app/actions/workout.js` — start/log/complete session flow | ✅ Done |
| **Database Schema** | `database_schema/gymify_schema.sql` — full schema | ✅ Done |
| **UI Pages** | All routes listed in §10 | ❌ Not started |
| **Service Layer** | XP service, gamification service, badge service | ❌ Not started |
| **API Routes** | REST endpoints for client-side calls | ❌ Not started |
| **Components** | Shared UI components | ❌ Not started |
| **Realtime** | Supabase Realtime subscriptions | ❌ Not started |
| **Cron Jobs** | Vercel Cron for snapshots, streak decay | ❌ Not started |

### Development Phases

#### Phase 1 — Foundation ✅ COMPLETE
- [x] Project scaffold (Next.js 14, Supabase, Tailwind)
- [x] Supabase client/server/middleware utilities
- [x] Auth actions (signup, login, logout)
- [x] Route-level middleware (auth guard, role guard, onboarding gate)
- [x] Database schema finalized and deployed
- [x] Repository layer: user, workout (core ops)
- [x] Onboarding + workout server actions

#### Phase 2 — Service Layer & UI Shell 🔄 IN PROGRESS
- [ ] Service layer wrappers (XP, gamification, badge, session)
- [ ] Design system setup (DaisyUI night theme, custom tokens)
- [ ] Shared layout components (Navbar, Sidebar, PageShell)
- [ ] Auth pages: `/login`, `/signup` (styled)
- [ ] Onboarding wizard: `/onboarding` (4 steps)
- [ ] Dashboard: `/dashboard` (rank badge, XP bar, streak card)

#### Phase 3 — Core Feature Pages
- [ ] Workout library: `/workouts` (grid, lock overlay, preview)
- [ ] Active session: `/session/[id]` (live logger, timer, PR detection)
- [ ] Challenges: `/challenges` (cards, countdown, progress)
- [ ] Leaderboard: `/leaderboard` (podium, ranked list, filters)
- [ ] Profile: `/profile/[username]` (badges, heatmap, stats)

#### Phase 4 — Admin & Superadmin
- [ ] Admin overview: `/admin`
- [ ] Admin users: `/admin/users`
- [ ] Admin challenges: `/admin/challenges`
- [ ] Superadmin platform: `/superadmin`
- [ ] Superadmin admins: `/superadmin/admins`
- [ ] Superadmin config: `/superadmin/config`
- [ ] Superadmin reports: `/superadmin/reports`

#### Phase 5 — Social & Realtime
- [ ] Follow / unfollow system
- [ ] Friend activity feed (dashboard)
- [ ] Supabase Realtime subscriptions (rank-up, feed, leaderboard)
- [ ] Push-style in-app notifications

#### Phase 6 — Cron, Polish & Launch
- [ ] Vercel Cron jobs (leaderboard snapshot, streak decay, challenge expiry)
- [ ] Framer Motion animations (rank-up, XP bar, leaderboard stagger)
- [ ] tsParticles confetti (challenge complete)
- [ ] SEO meta tags + Open Graph cards
- [ ] Performance audit (Lighthouse ≥ 90)
- [ ] Production deploy to Vercel + domain point

---

## 15. Service Layer Architecture

The service layer sits between **Server Actions / API Routes** and the **Repository layer**. Services contain business logic and orchestration; repositories only do pure Supabase queries.

```
Client (Browser)
    ↓
Server Action / API Route
    ↓
Service (business logic, orchestration)
    ↓
Repository (Supabase queries)
    ↓
Supabase (PostgreSQL + Auth + Realtime)
```

### Planned Service Modules

#### `lib/services/xp.service.js`

```js
// Orchestrates all XP-related logic
export async function awardWorkoutXP(userId, sessionId, session) {
  // 1. Determine base XP from workout.xp_reward
  // 2. Calculate stacking multipliers (rank, weekend, challenge week)
  // 3. Call awardXP() repository → fn_award_xp RPC
  // 4. Return { xpEarned, newTotal, rankChanged, newRank }
}

export async function awardPRBonus(userId, sessionId) {
  // +200 XP via fn_award_xp with reason = 'personal_record'
}

export async function calculateMultiplier(userId) {
  // Reads system_config for active flags
  // Reads profiles.rank_tier for Gold+ check
  // Returns stacked multiplier float
}
```

#### `lib/services/gamification.service.js`

```js
export async function processSessionCompletion(userId, sessionId) {
  // Full post-session pipeline:
  // 1. Complete the session (set completed_at, duration, volume)
  // 2. Check each set for PR → awardPRBonus if needed
  // 3. Compute multiplier, award workout XP
  // 4. Check streak (fn_update_streak fired by DB trigger)
  // 5. Check badge eligibility → award badges
  // 6. Return summary { xpBreakdown, prsHit, badgesEarned, rankChanged }
}
```

#### `lib/services/badge.service.js`

```js
export async function checkAndAwardBadges(userId) {
  // Loads badge_definitions
  // Loads user's current stats (session count, streak, PRs, rank)
  // Computes which triggers are newly met
  // Inserts into user_badges (avoiding duplicates)
  // Logs XP bonus per badge via fn_award_xp
  // Returns newly earned badges[]
}
```

#### `lib/services/session.service.js`

```js
export async function startWorkoutSession(userId, workoutId) {
  // Validates rank gate (user rank >= workout.rank_required)
  // Calls startSession() repository
  // Returns session row
}

export async function logSetWithPRCheck(userId, sessionId, exerciseData) {
  // Calls logSet() repository
  // Queries personal_records for this exercise
  // If new PR: upsert personal_records, set is_pr = true
  // Returns { set, isPR }
}
```

#### `lib/services/leaderboard.service.js`

```js
export async function getLeaderboard(period, scope, userId) {
  // period: 'weekly' | 'monthly' | 'alltime'
  // scope: 'global' | 'rank' | 'friends'
  // Delegates to correct repository view/query
  // Injects 'isCurrentUser' flag and 'xpGapToNext' on each row
  // Returns { podium[3], rows[], currentUserRow }
}
```

#### `lib/services/admin.service.js`

```js
export async function banUser(actorId, targetUserId, reason) {
  // Sets profiles.status = 'banned'
  // Writes audit_log row
}

export async function grantXP(actorId, targetUserId, amount, reason) {
  // Calls fn_award_xp via RPC
  // Writes audit_log row with before/after diff
}

export async function publishChallenge(actorId, challengeId) {
  // Sets challenges.status = 'live', is_published = true
  // Writes audit_log row
}
```

### Service Layer Rules

1. Services are **async** and return typed result objects
2. Services **never** import from other services (flat dependency graph)
3. Services handle **all try/catch** — repositories throw raw errors
4. Services write to **audit_log** for any admin/superadmin mutation
5. Services are imported only by **Server Actions** and **API Route handlers**, never by React components directly

---

## 16. API Routes

Most mutations use **Server Actions** (no separate API route needed). However, client-side JavaScript that needs to trigger server logic (Realtime handlers, rest-timer callbacks, retry loops) uses these routes.

### Route Inventory

| Method | Route | Auth | Description |
|---|---|---|---|
| `GET` | `/api/user/me` | User | Returns current user's profile summary |
| `GET` | `/api/user/[username]` | User | Public profile (badges, rank, recent sessions) |
| `POST` | `/api/session/start` | User | Start a new workout session |
| `POST` | `/api/session/[id]/set` | User | Log a single set |
| `POST` | `/api/session/[id]/complete` | User | End session → trigger XP, badge, streak pipeline |
| `GET` | `/api/session/[id]` | User | Get session state (for resume on refresh) |
| `GET` | `/api/leaderboard` | User | Leaderboard data: `?period=weekly&scope=global` |
| `POST` | `/api/follow` | User | Follow a user `{ targetUserId }` |
| `DELETE` | `/api/follow` | User | Unfollow a user `{ targetUserId }` |
| `GET` | `/api/challenges` | User | List active challenges + user progress |
| `POST` | `/api/challenges/[id]/join` | User | Enroll in challenge |
| `GET` | `/api/admin/stats` | Admin | Platform overview metrics |
| `GET` | `/api/admin/users` | Admin | Paginated user list with filters |
| `PATCH` | `/api/admin/users/[id]` | Admin | Update status (`ban` / `flag` / `restore`) |
| `POST` | `/api/admin/xp-grant` | Admin | Manual XP grant to a user |
| `POST` | `/api/admin/challenges` | Admin | Create a new challenge |
| `PATCH` | `/api/admin/challenges/[id]` | Admin | Publish / archive / edit challenge |
| `GET` | `/api/superadmin/config` | Superadmin | Read all system_config rows |
| `PATCH` | `/api/superadmin/config` | Superadmin | Update a config key/value |
| `GET` | `/api/superadmin/audit-log` | Superadmin | Paginated audit log |
| `GET` | `/api/superadmin/reports` | Superadmin | Moderation queue |
| `PATCH` | `/api/superadmin/reports/[id]` | Superadmin | Resolve / dismiss report |
| `PATCH` | `/api/superadmin/admins/[id]` | Superadmin | Promote / revoke admin |
| `POST` | `/api/cron/weekly-snapshot` | Cron secret | Insert leaderboard snapshot (Vercel Cron) |
| `POST` | `/api/cron/streak-decay` | Cron secret | Reset expired streaks |
| `POST` | `/api/cron/expire-challenges` | Cron secret | Set expired challenges to `status = 'expired'` |

### Auth Strategy for Routes

```js
// src/lib/api-auth.js
export async function requireUser(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Response('Unauthorized', { status: 401 })
  return user
}

export async function requireAdmin(request) {
  const user = await requireUser(request)
  const profile = await getUserProfile(user.id)
  if (!['admin', 'superadmin'].includes(profile.role))
    throw new Response('Forbidden', { status: 403 })
  return { user, profile }
}

export async function requireSuperadmin(request) {
  const { user, profile } = await requireAdmin(request)
  if (profile.role !== 'superadmin')
    throw new Response('Forbidden', { status: 403 })
  return { user, profile }
}
```

### Cron Job Authentication

Vercel Cron routes are protected by a shared secret — not user session:

```js
// Example: /api/cron/weekly-snapshot/route.js
export async function POST(request) {
  const secret = request.headers.get('x-cron-secret')
  if (secret !== process.env.CRON_SECRET) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  // ... run snapshot logic
}
```

---

## 17. Component Architecture

### Directory Structure

```
app/
├── (auth)/
│   ├── login/page.js
│   └── signup/page.js
├── (app)/               ← logged-in layout group
│   ├── layout.js        ← AppShell (Navbar + Sidebar)
│   ├── dashboard/page.js
│   ├── workouts/
│   │   ├── page.js
│   │   └── [id]/preview/page.js
│   ├── session/[id]/page.js
│   ├── profile/[username]/page.js
│   ├── leaderboard/page.js
│   └── challenges/page.js
├── (admin)/
│   ├── layout.js        ← AdminShell (admin sidebar)
│   ├── admin/page.js
│   ├── admin/users/page.js
│   └── admin/challenges/page.js
├── (superadmin)/
│   ├── layout.js        ← SuperadminShell
│   ├── superadmin/page.js
│   ├── superadmin/admins/page.js
│   ├── superadmin/config/page.js
│   └── superadmin/reports/page.js
├── onboarding/page.js
components/
├── ui/                  ← Primitive, reusable atoms
│   ├── RankBadge.jsx
│   ├── XPBar.jsx
│   ├── StreakDots.jsx
│   ├── DifficultyBadge.jsx
│   ├── AvatarInitials.jsx
│   ├── StatCard.jsx
│   ├── LoadingSpinner.jsx
│   └── ToastNotification.jsx
├── layout/              ← Layout shells
│   ├── Navbar.jsx
│   ├── Sidebar.jsx
│   ├── AdminSidebar.jsx
│   └── PageHeader.jsx
├── workout/             ← Workout-specific
│   ├── WorkoutCard.jsx
│   ├── WorkoutGrid.jsx
│   ├── WorkoutPreviewModal.jsx
│   ├── ExerciseRow.jsx
│   └── WorkoutLockOverlay.jsx
├── session/             ← Active session
│   ├── SessionLogger.jsx
│   ├── SetRow.jsx
│   ├── RestTimer.jsx
│   ├── LiveXPCounter.jsx
│   ├── PRToast.jsx
│   └── SessionSummaryModal.jsx
├── leaderboard/         ← Leaderboard
│   ├── Podium.jsx
│   ├── LeaderboardRow.jsx
│   ├── YouBanner.jsx
│   └── FilterTabs.jsx
├── dashboard/           ← Dashboard widgets
│   ├── DashboardRankCard.jsx
│   ├── TodayWorkoutCard.jsx
│   ├── ActiveChallengeCard.jsx
│   └── FriendFeedItem.jsx
├── onboarding/          ← 4-step wizard
│   ├── GoalStep.jsx
│   ├── FocusStep.jsx
│   ├── MetricsStep.jsx
│   ├── PlanResultStep.jsx
│   └── OnboardingProgress.jsx
├── gamification/        ← Celebration UI
│   ├── RankUpModal.jsx
│   ├── BadgeUnlockToast.jsx
│   └── XPBurstEffect.jsx
├── admin/               ← Admin-specific
│   ├── UserTable.jsx
│   ├── ChallengeTable.jsx
│   ├── StatGrid.jsx
│   └── RankDistributionChart.jsx
└── superadmin/          ← Superadmin-specific
    ├── FeatureFlagToggle.jsx
    ├── ConfigRow.jsx
    ├── AuditLogTable.jsx
    └── AdminRosterTable.jsx
```

### Component Contract Standards

| Rule | Detail |
|---|---|
| **Server vs Client** | Pages are Server Components by default; add `'use client'` only for interactivity |
| **Props typing** | Use JSDoc `@param` comments for all component props |
| **No business logic in components** | Components receive data as props; call Server Actions for mutations |
| **Animation isolation** | Framer Motion wrappers go in `components/gamification/` only |
| **DaisyUI class conventions** | Use DaisyUI tokens (`btn`, `badge`, `card`) on the `night` theme |

### Key Shared Component Specs

#### `RankBadge.jsx`
```jsx
// Props: { tier: 'bronze'|'silver'|'gold'|'platinum'|'diamond'|'legend', sub: 'I'|'II'|'III', size: 'sm'|'md'|'lg' }
// Renders: Colored pill with tier icon + sub-tier label
// Colors: bronze=#cd7f32, silver=#9ca3af, gold=#f59e0b, platinum=#3b82f6, diamond=#8b5cf6, legend=#ec4899
```

#### `XPBar.jsx`
```jsx
// Props: { currentXP, tierMin, tierMax, animated: boolean }
// Renders: Framer Motion width-animated progress bar
// Shows: percentage text + XP to next sub-tier
```

#### `StreakDots.jsx`
```jsx
// Props: { streakDays: number, history: boolean[] (7 items) }
// Renders: 7 dots — green if active, gray if missed
// Shows: flame icon + day count if streak > 0
```

---

## 18. Social Features & Notifications

### Follow System

**Table:** `follows (follower_id, following_id, created_at)`
- Directed graph — following ≠ mutual by default
- Follow/unfollow via `POST /api/follow` and `DELETE /api/follow`
- Mutual follow = "friends" (both rows exist)
- Profile page shows follower count + following count
- Follow button state: `Follow` | `Following` | `Friends`

### Friend Activity Feed

Displayed on `/dashboard` as a vertical list of recent events from users the current user follows:

| Event Type | Display |
|---|---|
| Workout completed | "@alice finished **Leg Day Power** · Gold rank · +120 XP" |
| PR achieved | "@bob hit a new PR on **Deadlift** — 180kg × 5 reps 🔥" |
| Badge earned | "@caro earned **Iron Will** (30-day streak) 🏆" |
| Rank-up | "@dan just climbed to **Gold III** ⬆️" |
| Challenge complete | "@ella completed **Boss: Gauntlet** and earned +600 XP" |

**Data source:** `xp_events` + `user_badges` + `personal_records` joined to `follows` WHERE `following_id` IN (followed users). Ordered by `created_at DESC LIMIT 30`.

### In-App Notification System

Notifications are **ephemeral** — shown in-session via Supabase Realtime, not persisted to a `notifications` table (v1 scope).

| Trigger | Channel | UI |
|---|---|---|
| Rank-up | `realtime:xp_events` filter on `rank_changed=true` | Full-screen `RankUpModal` |
| Badge earned | `realtime:user_badges` INSERT | `BadgeUnlockToast` (bottom-right, 4s) |
| PR achieved | Detected in session service | `PRToast` (inline in session logger) |
| Streak milestone | `realtime:xp_events` with `reason=streak_7d/30d` | `ToastNotification` |
| XP award | Fired after each session complete | `XPBurstEffect` (tsParticles) |

### Realtime Subscriptions

```js
// In dashboard layout — subscribe once on mount
const channel = supabase
  .channel(`user-events:${userId}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'xp_events',
    filter: `user_id=eq.${userId}`
  }, handleXPEvent)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'user_badges',
    filter: `user_id=eq.${userId}`
  }, handleBadgeEvent)
  .subscribe()

// Cleanup on unmount
return () => supabase.removeChannel(channel)
```

### Social v2 Ideas (Post-Launch)

- Persistent notification inbox (e.g., `notifications` table, read/unread state)
- Workout reactions (thumbs up / fire emoji) on feed items
- Friend challenge invites (direct challenge from one user to another)
- Comments on completed workouts
- Share workout session as image card (OG-style screenshot API)

---

## 19. Active Session UX Deep-Dive

The active session screen at `/session/[id]` is the **highest-engagement surface** in the app. It must be fast, offline-tolerant, and satisfying to use.

### Screen Sections

```
┌─────────────────────────────────────┐
│  Workout Title        [End Session] │  ← Sticky header
│  Gold Rank · 00:34:22               │
├─────────────────────────────────────┤
│  Exercise 1: Bench Press            │  ← Current exercise block
│  Prev best: 80kg × 8               │
│  ┌──────┬──────┬──────┬──────────┐  │
│  │ Set  │  kg  │ Reps │ Log ✓    │  │  ← Set row (one per set)
│  └──────┴──────┴──────┴──────────┘  │
│  [+ Add set]                        │
├─────────────────────────────────────┤
│  🔴 Rest Timer: 01:30 / 90s        │  ← Auto-starts after logging
│  [Skip] [+30s]                      │
├─────────────────────────────────────┤
│  Exercise 2: Incline DB Press …     │
└─────────────────────────────────────┘
│  Live XP: ⚡ +47 XP so far         │  ← Sticky footer
```

### State Management (Zustand Store)

```js
// store/sessionStore.js
const useSessionStore = create((set) => ({
  sessionId: null,
  workoutId: null,
  exercises: [],         // loaded from workout_exercises
  sets: {},              // { exerciseId: [{ setNumber, weightKg, reps, isLogged, isPR }] }
  startedAt: null,
  elapsedSeconds: 0,
  restTimer: null,       // { running: bool, seconds: number, maxSeconds: number }
  liveXP: 0,
  prsHit: [],
  
  logSet: (exerciseId, setData) => set(state => ...),
  startRestTimer: (seconds) => set({ restTimer: { running: true, seconds, maxSeconds: seconds } }),
  tickTimer: () => set(state => ...),
  addLiveXP: (amount) => set(state => ({ liveXP: state.liveXP + amount })),
}))
```

### PR Detection Flow

```
User logs set (weightKg, reps)
  → Query personal_records for this exercise
  → Compare: is weightKg > record.weight_kg?
  → OR is reps > record.reps (at same weight)?
  → If YES → set is_pr = true
              → upsert personal_records
              → show PRToast with animation
              → queue +200 XP award
              → add to prsHit[] in Zustand store
```

### Session Resume Logic

If the user navigates away mid-session:
- Session row has `completed_at = NULL` and `started_at` is set
- On return to `/session/[id]`, detect existing open session
- `GET /api/session/[id]` returns session + all logged sets so far
- Zustand store is rehydrated from server state
- User sees a "Resume session" banner with elapsed time

### End Session Flow

```
User taps [End Session]
  → Confirm modal: "End workout? X sets logged."
  → POST /api/session/[id]/complete
      → completeSession() repository (sets completed_at, duration, volume)
      → processSessionCompletion() service:
          1. Award set-logged XP (+25 per set)
          2. Award PR bonuses (+200 each)
          3. Apply multipliers
          4. Award workout completion XP (+100 base or workout.xp_reward)
          5. check badges
          6. Recalculate rank
      → Return { xpBreakdown, prsHit, badgesEarned, rankChanged, newRank }
  → SessionSummaryModal shown:
      - Total XP earned breakdown
      - PRs set this session
      - Badges earned
      - Rank-up animation if applicable
      - [View full history] + [Return to workouts]
```

### Rest Timer Behavior

| Trigger | Default Duration | Source |
|---|---|---|
| Set logged | `workout_exercises.rest_sec` | From template |
| User manually starts | Last-used duration | Cached in localStorage |
| Overrides | `+30s` / `Skip` buttons | User input |

Rest timer uses `setInterval` in a Zustand subscription. Audio cue plays at 0 (web Audio API ping).

### Offline / Degraded State

- Sets are **buffered locally** in Zustand (no immediate DB write)
- A debounced flush writes to DB every 10 seconds via `POST /api/session/[id]/set`
- Visual indicator: "Syncing…" / "Saved" / "⚠️ Offline — will sync"
- On session complete, all remaining buffered sets are flushed before completing

---

## 20. Error Handling Strategy

### Server Action Errors

Server Actions return a `{ error, data }` shape — never throw to the client:

```js
export async function completeSessionAction(sessionId) {
  try {
    const result = await processSessionCompletion(userId, sessionId)
    return { data: result }
  } catch (err) {
    console.error('[completeSessionAction]', err)
    return { error: err.message ?? 'Something went wrong' }
  }
}
```

The client checks and displays errors inline:
```jsx
const { data, error } = await completeSessionAction(sessionId)
if (error) return toast.error(error)
```

### API Route Errors

All API routes return standard JSON error shapes:

```json
{
  "error": "User not found",
  "code": "USER_NOT_FOUND",
  "status": 404
}
```

HTTP status codes used: `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `422 Unprocessable`, `500 Internal Error`.

### Repository Error Handling

Repositories re-throw Supabase errors with context:

```js
if (error) {
  throw Object.assign(error, { context: 'getUserProfile', userId })
}
```

### Global Error Boundary

- `app/error.js` — Next.js 14 error boundary: catches unexpected render errors
- `app/not-found.js` — Custom 404 page
- `app/global-error.js` — Root-level fallback for layout errors

### Critical Invariants (Never Allowed)

| Invariant | Why |
|---|---|
| Client cannot call `fn_award_xp` directly | XP only via `security definer` RPC — enforced by RLS |
| `audit_log` rows cannot be deleted | Append-only via DB policy |
| `xp_events` rows cannot be modified after insert | Immutable ledger |
| Users cannot access workouts above their rank | Rank gate checked in `session.service.js` AND in DB trigger |
| Admin cannot promote to superadmin via UI | Only Supabase dashboard / SQL migration |

### Logging Strategy

| Environment | Tool |
|---|---|
| Development | `console.error` with structured context object |
| Production | Vercel Log Drains → future: Axiom / Sentry integration |
| DB errors | Supabase dashboard logs (query errors, RLS violations) |

---

## 21. Deployment & Operations

### Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://[project].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[anon_key]
SUPABASE_SERVICE_ROLE_KEY=[service_role_key]   # Server-only — never exposed

# Cron authentication
CRON_SECRET=[random-256-bit-secret]

# App
NEXT_PUBLIC_APP_URL=https://ironquest.gg
NODE_ENV=production
```

### Vercel Configuration

```json
// vercel.json
{
  "crons": [
    { "path": "/api/cron/weekly-snapshot",  "schedule": "1 0 * * 1" },
    { "path": "/api/cron/streak-decay",     "schedule": "0 0 * * *" },
    { "path": "/api/cron/expire-challenges","schedule": "0 * * * *" }
  ]
}
```

### Deployment Checklist

#### Pre-Deploy
- [ ] All `NEXT_PUBLIC_*` and server env vars set in Vercel dashboard
- [ ] `CRON_SECRET` set and matches cron route headers
- [ ] Supabase RLS policies verified (no open tables)
- [ ] `fn_award_xp`, `fn_update_streak`, `fn_handle_new_user` triggers confirmed active
- [ ] `v_leaderboard_weekly`, `v_leaderboard_alltime`, `v_user_summary`, `v_admin_users` views confirmed present
- [ ] Badge definitions seeded (15 rows in `badge_definitions`)
- [ ] System config defaults seeded (`system_config` table)
- [ ] One superadmin user created and role set manually in Supabase

#### Post-Deploy Smoke Test
- [ ] Signup flow → onboarding → dashboard load
- [ ] Log a workout session → sets logged → session complete → XP awarded
- [ ] Leaderboard loads with correct period/scope filters
- [ ] Admin panel loads, user table displays
- [ ] Superadmin config toggles persist
- [ ] Cron route returns 200 with correct secret, 401 without

### Supabase Project Settings

| Setting | Value |
|---|---|
| Auth Providers | Email/Password (enabled) · Google OAuth (Phase 2) |
| JWT Expiry | 3600s (1 hour) — refreshed by middleware |
| Email confirmation | Disabled in dev; enabled in production |
| Realtime | Enabled for `xp_events`, `user_badges` tables |
| Storage | Not used in v1 (avatars are initials-based) |
| Connection pooling | Supavisor (pooler=transaction mode for edge) |

### Performance Targets

| Metric | Target |
|---|---|
| Lighthouse Performance | ≥ 90 |
| First Contentful Paint | ≤ 1.5s |
| Time to Interactive | ≤ 3.0s |
| API route p95 latency | ≤ 300ms |
| Leaderboard query | ≤ 100ms (indexed views) |
| Session set log write | ≤ 50ms |

### Database Indexes (Critical)

```sql
-- Leaderboard performance
CREATE INDEX idx_xp_events_user_created ON xp_events(user_id, created_at DESC);
CREATE INDEX idx_profiles_total_xp ON profiles(total_xp DESC);
CREATE INDEX idx_profiles_rank_tier ON profiles(rank_tier);

-- Session queries
CREATE INDEX idx_sessions_user_id ON workout_sessions(user_id, started_at DESC);
CREATE INDEX idx_session_sets_session ON session_sets(session_id);

-- Follow graph
CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);

-- Leaderboard snapshot
CREATE INDEX idx_snapshots_week ON leaderboard_snapshots(week_start, xp_gained DESC);
```

### Scaling Considerations (Post-Launch)

| Concern | Mitigation |
|---|---|
| Leaderboard at scale | Materialized view refreshed every 5 min instead of live view |
| XP award contention | `fn_award_xp` uses `FOR UPDATE` lock on profile row |
| Feed query at scale | Limit follows to 500; paginate feed 30 items |
| Realtime channel limits | One user-scoped channel per session; no broadcast channels |
| Image storage | Add Supabase Storage bucket for avatar uploads in v2 |

---

*Last updated: April 2026 · IronQuest Planning Document v2.0*
