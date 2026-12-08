"use client";

import { getWeeklyCoachMessage } from "@/src/lib/dashboard/motivation";
import { CommandSkeleton } from "@/components/dashboard/command-skeleton";
import { CommandTabs } from "@/components/dashboard/command-tabs";
import { AchievementShelf } from "@/components/dashboard/achievement-shelf";
import { MetricStrip, type WeightTrend } from "@/components/dashboard/metric-strip";
import { ReadinessPanel } from "@/components/dashboard/readiness-panel";
import {
  buildWeeklyConsistencyData,
  calculateWeeklyWorkoutStats,
  calculateWeightProgress,
  fetchDashboardData,
  type DashboardData,
} from "@/src/lib/dashboard/queries";
import {
  emptyHealthSummary,
  fetchHealthSummary,
  type HealthSummary,
} from "@/src/lib/health/queries";
import {
  hasPlannedMeals,
  loadMealPlanFromStorage,
} from "@/src/lib/meal-planner/storage";
import {
  calculateReadiness,
  calculateTrainingStreak,
  classifyWeeklyLoad,
} from "@/src/lib/performance/readiness";
import { buildAchievements } from "@/src/lib/performance/achievements";
import { useEffect, useMemo, useState } from "react";

export function CommandCenter() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [health, setHealth] = useState<HealthSummary>(emptyHealthSummary);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // Health data is optional context — it fails soft to an empty summary.
    fetchHealthSummary().then((summary) => {
      if (isMounted) {
        setHealth(summary);
      }
    });

    fetchDashboardData()
      .then((dashboardData) => {
        if (isMounted) {
          const localMealPlan = loadMealPlanFromStorage();
          const shouldUseLocalPlan =
            !hasPlannedMeals(dashboardData.mealPlan) &&
            hasPlannedMeals(localMealPlan);

          setData(
            shouldUseLocalPlan
              ? { ...dashboardData, mealPlan: localMealPlan }
              : dashboardData
          );
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your day."
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const derived = useMemo(() => {
    if (!data) {
      return null;
    }

    const readiness = calculateReadiness({
      ...data,
      healthToday: health.today,
      healthRecent: health.recent,
    });
    const load = classifyWeeklyLoad(data.workoutsLastSevenDays);
    const streak = calculateTrainingStreak({
      workoutDates: data.workoutsLastSevenDays.map(
        (workout) => workout.workout_date
      ),
      habitDefinitions: data.habitDefinitions,
      habitCompletions: data.recentHabitCompletions,
    });
    const weight = calculateWeightProgress(data);
    const weekly = buildWeeklyConsistencyData(data);
    const workoutStats = calculateWeeklyWorkoutStats(
      data.workoutsLastSevenDays
    );

    return { readiness, load, streak, weight, weekly, workoutStats };
  }, [data, health]);

  if (isLoading) {
    return <CommandSkeleton />;
  }

  if (error || !data || !derived) {
    return (
      <div className="lf-panel p-5">
        <p className="text-sm font-bold text-strain">
          {error || "Could not load your day."}
        </p>
      </div>
    );
  }

  const { readiness, load, streak, weight } = derived;
  const weightTrend: WeightTrend =
    weight.totalChange === null || Math.abs(weight.totalChange) < 0.05
      ? "flat"
      : weight.totalChange > 0
        ? "up"
        : "down";
  const perfectHabitDays = data.recentHabits.filter(
    (day) => day.total > 0 && day.completed === day.total
  ).length;
  const bestDailySteps = health.recent.reduce(
    (best, day) => Math.max(best, day.steps ?? 0),
    health.today?.steps ?? 0
  );
  const achievements = buildAchievements({
    bestDailySteps,
    perfectHabitDays,
    weeklyWorkoutsCompleted: data.todayMission.completedThisWeek,
    weeklyWorkoutTarget: data.todayMission.totalSessions,
    streakDays: streak,
  });

  return (
    <div className="mx-auto min-w-0 max-w-4xl space-y-3 overflow-x-clip sm:space-y-4">
      <h2 className="font-display text-2xl font-bold">Recovery & consistency</h2>
      <p className="text-sm text-muted">{getWeeklyCoachMessage(new Date(), data.profile?.full_name?.split(" ")[0] ?? "")}</p>
      <div className="recovery-summary">
        <div className="recovery-layout grid gap-3">
          <ReadinessPanel readiness={readiness} health={health} />
          <MetricStrip health={health} streak={streak} load={load} weight={weight} weightTrend={weightTrend} todayHabits={data.todayHabits} />
        </div>
      </div>
      <AchievementShelf achievements={achievements} />

      <CommandTabs
        data={data}
        weekly={derived.weekly}
        workoutStats={derived.workoutStats}
      />
    </div>
  );
}
