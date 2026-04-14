'use client';

/**
 * CLIENT COMPONENT EXAMPLE — app/(app)/dashboard/DashboardClient.js
 *
 * RULES:
 *   - 'use client' directive at the very top
 *   - Calls API Route Handlers via fetch() — NEVER imports supabase-server
 *   - Manages loading, error, and empty states explicitly
 *   - Uses optimistic updates where appropriate for snappy UX
 *   - Receives initial data as props (server-rendered) and syncs on mutation
 *   - All side-effect triggers (toast, animations) live here, not in services
 */

import { useState, useCallback } from 'react';
import QuestCard     from '@/components/features/QuestCard/QuestCard';
import ExpToast      from '@/components/ui/ExpToast/ExpToast';
import ErrorBanner   from '@/components/ui/ErrorBanner/ErrorBanner';
import WeeklyChart   from '@/components/features/WeeklyChart/WeeklyChart';
import styles        from './DashboardClient.module.css';

export default function DashboardClient({ userId, profile, weeklySummary }) {
  // ─── State ──────────────────────────────────────────────────────────────────
  const [exercises,   setExercises]   = useState([]);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState(null);
  const [toast,       setToast]       = useState(null);   // { expGain, leveledUp }
  const [localStats,  setLocalStats]  = useState(profile); // optimistic update target

  // ─── Load available exercises ────────────────────────────────────────────────
  const loadExercises = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/exercises');
      if (!res.ok) throw new Error(await res.text());
      const { exercises } = await res.json();
      setExercises(exercises);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // ─── Log a workout ─────────────────────────────────────────────────────────
  const handleLogWorkout = useCallback(async (exerciseId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/workouts', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ exerciseId }),
      });

      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error ?? 'Failed to log workout');
      }

      const { user: updatedUser, leveledUp, newAchievements } = await res.json();

      // Optimistic UI update — reflect new stats immediately
      setLocalStats(updatedUser);

      // Show EXP toast notification
      const expGain = updatedUser.total_exp - localStats.total_exp;
      setToast({ expGain, leveledUp, newAchievements });
      setTimeout(() => setToast(null), 3500);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [localStats]);

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <section className={styles.clientSection}>
      {/* Error state */}
      {error && (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      {/* EXP gain toast */}
      {toast && (
        <ExpToast
          expGain={toast.expGain}
          leveledUp={toast.leveledUp}
          achievements={toast.newAchievements}
        />
      )}

      {/* Weekly chart */}
      {weeklySummary && (
        <WeeklyChart
          byDay={weeklySummary.byDay}
          weeklyExp={weeklySummary.weeklyExp}
        />
      )}

      {/* Quest grid */}
      <div className={styles.questGrid}>
        {loading && <p className={styles.loadingText}>Loading quests...</p>}

        {!loading && exercises.length === 0 && (
          <button
            id="load-exercises-btn"
            className={styles.loadBtn}
            onClick={loadExercises}
          >
            Browse Quests
          </button>
        )}

        {exercises.map((exercise) => (
          <QuestCard
            key={exercise.id}
            exercise={exercise}
            userLevel={localStats?.level ?? 1}
            onAccept={() => handleLogWorkout(exercise.id)}
            disabled={loading}
          />
        ))}
      </div>
    </section>
  );
}
