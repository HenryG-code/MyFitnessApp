import { getDateInputValue } from "@/src/lib/habits/queries";
import type { TodayMission } from "@/src/lib/performance/mission";
import type { Workout } from "@/src/lib/supabase/database.types";
import type { TrainingGoal, TrainingLevel } from "@/src/lib/training-plans/types";

export type ActiveWorkoutSummary = {
  level?: TrainingLevel;
  goal: TrainingGoal | null;
  sessionIndex: number;
  sessionTitle: string;
  loggedSets: number;
  completedExercises: number;
  totalExercises: number;
};

export type TodayPrimaryActionState = "active" | "planned" | "no-plan";

export type TodayPrimaryAction = {
  state: TodayPrimaryActionState;
  eyebrow: string;
  buttonLabel: string;
  href: string;
  sessionTitle: string;
  detail: string;
  meta: string;
  secondaryAction: {
    label: string;
    href: string;
  };
};

function parseDateUtc(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) {
    return null;
  }
  return Date.UTC(year, month - 1, day);
}

export function formatLastTrainedDetail(
  lastTrainedDate: string | null,
  todayDate = getDateInputValue(),
  prefix = "Last trained"
) {
  if (!lastTrainedDate) {
    return "No previous session logged";
  }

  const lastUtc = parseDateUtc(lastTrainedDate);
  const todayUtc = parseDateUtc(todayDate);

  if (lastUtc === null || todayUtc === null) {
    return `${prefix} ${lastTrainedDate}`;
  }

  const diffDays = Math.max(0, Math.round((todayUtc - lastUtc) / 86_400_000));

  if (diffDays === 0) {
    return `${prefix} today`;
  }

  if (diffDays === 1) {
    return `${prefix} yesterday`;
  }

  if (diffDays <= 14) {
    return `${prefix} ${diffDays} days ago`;
  }

  const formatted = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(lastUtc));

  return `${prefix} ${formatted}`;
}

export function buildLiveWorkoutHref(
  goal: TrainingGoal | null,
  sessionIndex: number,
  level?: TrainingLevel
) {
  const params = new URLSearchParams();
  if (level) params.set("level", level);
  if (goal) {
    params.set("goal", goal);
  }
  params.set("session", String(Math.max(0, sessionIndex)));
  return `/workouts/live?${params.toString()}`;
}

/**
 * Resolves the single dominant action on Today using existing session state,
 * the user's saved training plan, and recent workout history.
 */
export function resolveTodayPrimaryAction(input: {
  activeSession: ActiveWorkoutSummary | null;
  level?: TrainingLevel;
  hasPlan: boolean;
  mission: TodayMission | null;
  lastTrainedSessionDate: string | null;
  latestWorkout: Pick<Workout, "title" | "workout_date"> | null;
  todayDate?: string;
}): TodayPrimaryAction {
  const todayDate = input.todayDate ?? getDateInputValue();

  if (input.activeSession) {
    const setsLabel =
      input.activeSession.loggedSets === 1 ? "set" : "sets";

    return {
      state: "active",
      eyebrow: "Session in progress",
      buttonLabel: "Resume workout",
      href: buildLiveWorkoutHref(
        input.activeSession.goal,
        input.activeSession.sessionIndex, input.activeSession.level
      ),
      sessionTitle: input.activeSession.sessionTitle,
      detail: `${input.activeSession.loggedSets} ${setsLabel} logged · ${input.activeSession.completedExercises} of ${input.activeSession.totalExercises} exercises`,
      meta: "Available while this tab stays open",
      secondaryAction: {
        label: "Open Train",
        href: "/workouts",
      },
    };
  }

  if (input.hasPlan && input.mission) {
    const { mission } = input;

    return {
      state: "planned",
      eyebrow: mission.alreadyTrainedToday
        ? "Trained today · Up next"
        : `${mission.goal} · ${mission.session.dayLabel}`,
      buttonLabel: "Start today's workout",
      href: buildLiveWorkoutHref(mission.goal, mission.sessionIndex, input.level),
      sessionTitle: mission.session.title,
      detail: formatLastTrainedDetail(input.lastTrainedSessionDate, todayDate),
      meta: `${mission.session.durationMinutes} min · ${mission.session.exercises.length} exercises · ${mission.session.intensity}`,
      secondaryAction: {
        label: "Quick log",
        href: "/workouts/new",
      },
    };
  }

  if (input.latestWorkout) {
    return {
      state: "no-plan",
      eyebrow: "Ready to train",
      buttonLabel: "Start a workout",
      href: "/workouts/new",
      sessionTitle: "Quick workout session",
      detail: `${input.latestWorkout.title} · ${formatLastTrainedDetail(
        input.latestWorkout.workout_date,
        todayDate,
        "Last workout"
      )}`,
      meta: "Log sets fast or choose a training plan",
      secondaryAction: {
        label: "Choose a training plan",
        href: "/training-plan",
      },
    };
  }

  return {
    state: "no-plan",
    eyebrow: "Ready to start",
    buttonLabel: "Start a workout",
    href: "/workouts/new",
    sessionTitle: "Your first workout",
    detail: "Add your first exercise in Quick log.",
    meta: "Quick log",
    secondaryAction: {
      label: "Choose a training plan",
      href: "/training-plan",
    },
  };
}
