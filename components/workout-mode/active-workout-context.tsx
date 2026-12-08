"use client";

import type { ActiveWorkoutSummary } from "@/src/lib/performance/today-action";
import type { TrainingGoal, TrainingLevel } from "@/src/lib/training-plans/types";
import type { QueueExercise } from "@/src/lib/workouts/session-queue";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type ActiveWorkoutSession = {
  goal: TrainingGoal | null;
  sessionIndex: number;
  sessionTitle: string;
  queue: QueueExercise[];
  exerciseIndex: number;
  startedAt: number;
  level: TrainingLevel;
  weight: number;
  reps: number;
  restUntil: number | null;
  finished: boolean;
};

type ActiveWorkoutContextValue = {
  activeSession: ActiveWorkoutSession | null;
  activeSummary: ActiveWorkoutSummary | null;
  setActiveSession: (session: ActiveWorkoutSession) => void;
  clearActiveSession: () => void;
};

const ActiveWorkoutContext = createContext<ActiveWorkoutContextValue | null>(
  null
);

export function summarizeActiveWorkout(
  session: ActiveWorkoutSession | null
): ActiveWorkoutSummary | null {
  if (!session) {
    return null;
  }

  const loggedSets = session.queue.reduce(
    (sum, exercise) => sum + exercise.logged.length,
    0
  );
  const completedExercises = session.queue.filter(
    (exercise) =>
      exercise.skipped || exercise.logged.length >= exercise.targetSets
  ).length;

  return {
    goal: session.goal,
    level: session.level,
    sessionIndex: session.sessionIndex,
    sessionTitle: session.sessionTitle,
    loggedSets,
    completedExercises,
    totalExercises: session.queue.length,
  };
}

export function ActiveWorkoutProvider({ children }: { children: ReactNode }) {
  const [activeSession, setActiveSessionState] =
    useState<ActiveWorkoutSession | null>(null);

  const setActiveSession = useCallback((session: ActiveWorkoutSession) => {
    setActiveSessionState(session);
  }, []);

  const clearActiveSession = useCallback(() => {
    setActiveSessionState(null);
  }, []);

  const activeSummary = useMemo(
    () => summarizeActiveWorkout(activeSession),
    [activeSession]
  );

  const value = useMemo(
    () => ({
      activeSession,
      activeSummary,
      setActiveSession,
      clearActiveSession,
    }),
    [activeSession, activeSummary, setActiveSession, clearActiveSession]
  );

  return (
    <ActiveWorkoutContext.Provider value={value}>
      {children}
    </ActiveWorkoutContext.Provider>
  );
}

export function useActiveWorkout() {
  const context = useContext(ActiveWorkoutContext);

  if (!context) {
    throw new Error(
      "useActiveWorkout must be used within an ActiveWorkoutProvider."
    );
  }

  return context;
}
