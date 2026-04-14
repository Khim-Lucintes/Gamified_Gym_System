/**
 * SERVER COMPONENT PAGE EXAMPLE — app/(app)/dashboard/page.js
 *
 * RULES:
 *   - No 'use client' directive — this stays a React Server Component
 *   - Session check at the very top — redirect() before any data work
 *   - Do ALL initial data fetching server-side for fast first paint
 *   - Pass data to Client Components as plain props (must be serializable)
 *   - Use Suspense boundaries for any slow/optional data
 *   - Export metadata for SEO
 */

import { redirect }          from 'next/navigation';
import { Suspense }          from 'react';
import { createServerClient } from '@/lib/supabase/server';
import { getWorkoutHistory }  from '@/lib/services/workoutService';
import { getWeeklySummary }   from '@/lib/services/workoutService';
import DashboardClient        from './DashboardClient';
import LevelProgress          from '@/components/features/LevelProgress/LevelProgress';
import RecentWorkouts         from '@/components/features/RecentWorkouts/RecentWorkouts';
import styles                 from './dashboard.module.css';

// ─── SEO ─────────────────────────────────────────────────────────────────────
export const metadata = {
  title:       'Dashboard | FitQuest',
  description: 'Your personal gamified fitness dashboard. Track EXP, streaks, and progress.',
};

// ─── PAGE ─────────────────────────────────────────────────────────────────────
export default async function DashboardPage() {
  // 1. Auth guard — must be first
  const supabase = await createServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect('/login');

  // 2. Fetch user profile
  const { data: profile } = await supabase
    .from('users')
    .select('name, level, current_exp, total_exp, weekly_exp, streak, character_class')
    .eq('id', user.id)
    .single();

  // 3. Fetch initial page data (parallel for speed)
  const [historyResult, weeklyResult] = await Promise.allSettled([
    getWorkoutHistory(supabase, user.id, { limit: 5 }),
    getWeeklySummary(supabase, user.id),
  ]);

  const recentWorkouts = historyResult.status === 'fulfilled'
    ? historyResult.value.logs
    : [];

  const weeklySummary = weeklyResult.status === 'fulfilled'
    ? weeklyResult.value
    : null;

  // 4. Render — hand serializable data to client components
  return (
    <main className={styles.dashboard}>
      <h1 className={styles.greeting}>
        Welcome back, {profile?.name ?? 'Hero'} ⚔️
      </h1>

      {/* Level progress bar — pure UI, receives props */}
      <LevelProgress
        level={profile?.level ?? 1}
        currentExp={profile?.current_exp ?? 0}
        totalExp={profile?.total_exp ?? 0}
      />

      {/* Interactive section — client component handles logging */}
      <Suspense fallback={<div className={styles.skeleton} />}>
        <DashboardClient
          userId={user.id}
          profile={profile}
          weeklySummary={weeklySummary}
        />
      </Suspense>

      {/* Recent workouts — static render */}
      <RecentWorkouts workouts={recentWorkouts} />
    </main>
  );
}
