"use client";

import { FitnessCard } from "@/components/ui/fitness-card";
import { DestinationGroup } from "@/components/ui/destination-group";
import { useActiveWorkout } from "@/components/workout-mode/active-workout-context";
import { fetchTodaySession } from "@/src/lib/performance/today";
import { buildLiveWorkoutHref } from "@/src/lib/performance/today-action";
import { RestTimer } from "@/components/workouts/rest-timer";
import {
  deleteWorkout,
  fetchWorkouts,
  type WorkoutListItem,
} from "@/src/lib/workouts/queries";
import {
  CalendarDays,
  ChevronDown,
  Clock,
  Dumbbell,
  History,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

export function WorkoutsList() {
  const [workouts, setWorkouts] = useState<WorkoutListItem[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);

  async function refreshWorkouts() {
    setError("");

    try {
      const data = await fetchWorkouts();
      setWorkouts(data);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load workouts."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    fetchWorkouts()
      .then((data) => {
        if (isMounted) {
          setWorkouts(data);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load workouts."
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

  const { activeSummary } = useActiveWorkout();
  const [plannedHref, setPlannedHref] = useState("/workouts/live");
  useEffect(() => {
    let mounted = true;
    fetchTodaySession().then(({ mission, level }) => {
      if (mounted && mission) setPlannedHref(buildLiveWorkoutHref(mission.goal, mission.sessionIndex, level));
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  const guidedHref = activeSummary ? buildLiveWorkoutHref(activeSummary.goal, activeSummary.sessionIndex, activeSummary.level) : plannedHref;


  async function handleDelete(workout: WorkoutListItem) {
    const confirmed = window.confirm(`Delete "${workout.title}"?`);

    if (!confirmed) {
      return;
    }

    setNotice("");
    setError("");
    setDeletingId(workout.id);

    try {
      await deleteWorkout(workout.id);
      setNotice("Workout deleted.");
      await refreshWorkouts();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete this workout."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="assistant-page space-y-5">
      <h1 className="assistant-title">Train</h1>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <DestinationGroup title="Log a session" links={[[activeSummary ? "Resume workout" : "Guided Workout Mode", guidedHref], ["Quick log", "/workouts/new"]]} />
        <DestinationGroup title="Plans & preparation" links={[[ "Training plans & templates", "/training-plan" ], [ "Running coach", "/running-plan" ], [ "Warm-up routines", "/warm-up" ]]} />
      </div>
      <details className="border-y border-line">
        <summary className="cursor-pointer py-4 font-bold">Rest timer</summary>
        <RestTimer />
      </details>
      {notice ? (
        <p className="rounded-[1.5rem] border border-accent/25 bg-accent/10 p-4 text-sm font-black text-soft-yellow">
          {notice}
        </p>
      ) : null}

      {error ? (
        <p className="rounded-[1.5rem] border border-red-100 bg-red-50 p-4 text-sm font-black text-red-700">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <FitnessCard>
          <p className="text-sm font-black text-muted">Loading workouts...</p>
        </FitnessCard>
      ) : workouts.length ? (
        <section id="history" aria-label="Logged workouts">
          <button
            type="button"
            onClick={() => setIsHistoryOpen((current) => !current)}
            aria-expanded={isHistoryOpen}
            aria-controls="mobile-workout-history"
            className="lf-press lf-panel flex min-h-16 w-full items-center gap-3 p-3 text-left sm:hidden"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent-strong">
              <History className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="font-display text-base font-black">
                  Workout history
                </span>
                <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[0.6rem] font-black text-muted">
                  {workouts.length}
                </span>
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted">
                Latest: {workouts[0]?.title} · {formatDate(workouts[0].workout_date)}
              </span>
            </span>
            <ChevronDown
              className={`size-5 shrink-0 text-muted transition-transform ${
                isHistoryOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <div className="mb-4 hidden items-end justify-between gap-3 sm:flex">
            <div>
              <p className="lf-eyebrow">Recent training</p>
              <h2 className="mt-1 font-display text-lg font-black sm:text-xl">
                Workout history
              </h2>
            </div>
            <span className="text-xs font-bold text-muted">
              {workouts.length} total
            </span>
          </div>

          <div
            id="mobile-workout-history"
            className={`${isHistoryOpen ? "mt-2 grid" : "hidden"} gap-2 sm:mt-0 sm:grid sm:gap-4 lg:grid-cols-3`}
          >
            {workouts.map((workout) => (
            <FitnessCard key={workout.id} className="!p-3 sm:!p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="hidden text-[0.65rem] font-black uppercase tracking-[0.2em] text-accent sm:block">
                    Workout
                  </p>
                  <h3 className="truncate font-display text-base font-black tracking-tight sm:mt-0.5 sm:text-xl">
                    {workout.title}
                  </h3>
                </div>
                <span className="shrink-0 text-[0.68rem] font-bold text-ink-dim sm:hidden">
                  {formatDate(workout.workout_date)}
                </span>
              </div>
              <p className="mt-2 hidden text-sm leading-6 text-muted sm:line-clamp-3">
                {workout.notes ?? "No notes for this session yet."}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[0.68rem] font-bold text-muted sm:mt-5 sm:gap-3 sm:text-sm">
                <span className="hidden items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1.5 sm:inline-flex sm:gap-2 sm:px-3 sm:py-2">
                  <CalendarDays className="size-4" />
                  {formatDate(workout.workout_date)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1.5 sm:gap-2 sm:px-3 sm:py-2">
                  <Clock className="size-4" />
                  {workout.duration_minutes ?? 0} min
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1.5 sm:gap-2 sm:px-3 sm:py-2">
                  <Dumbbell className="size-4" />
                  {workout.exercise_count} exercises
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2 sm:mt-5">
                <Link
                  href={`/workouts/${workout.id}`}
                  className="lf-press inline-flex min-h-11 items-center justify-center rounded-xl bg-stone-950 px-4 text-sm font-black text-white transition hover:bg-accent sm:rounded-2xl"
                >
                  View and edit
                </Link>
                <button
                  type="button"
                  onClick={() => void handleDelete(workout)}
                  disabled={deletingId === workout.id}
                  aria-label={`Delete ${workout.title}`}
                  className="lf-press inline-flex size-11 items-center justify-center rounded-xl border border-strain/25 bg-red-50 text-strain transition sm:w-auto sm:gap-2 sm:rounded-2xl sm:px-4 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Trash2 className="size-4" />
                  <span className="hidden sm:inline">
                    {deletingId === workout.id ? "Deleting..." : "Delete"}
                  </span>
                </button>
              </div>
            </FitnessCard>
            ))}
          </div>

          {isHistoryOpen ? (
            <button
              type="button"
              onClick={() => setIsHistoryOpen(false)}
              className="lf-press mt-2 min-h-10 w-full rounded-xl text-xs font-black text-muted sm:hidden"
            >
              Collapse history
            </button>
          ) : null}
        </section>
      ) : (
        <FitnessCard>
          <div className="rounded-[1.5rem] border border-accent/25 bg-accent/10 p-6">
            <p className="font-display text-xl font-black">
              No workouts logged yet.
            </p>
            <p className="mt-2 text-sm leading-6 text-muted">
              Start with a quick workout or choose a suggested training plan.
            </p>

          </div>
        </FitnessCard>
      )}
    </div>
  );
}
