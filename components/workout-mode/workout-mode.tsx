"use client";

import { getDateInputValue } from "@/src/lib/habits/queries";
import {
  fetchLastPerformanceMap,
  normalizeExerciseName,
  type ExercisePerformance,
} from "@/src/lib/performance/history";
import { createWorkout } from "@/src/lib/workouts/queries";
import { getTrainingPlanByGoal } from "@/src/lib/training-plans/data";
import { useActiveWorkout } from "./active-workout-context";
import { isTrainingLevel, loadTrainingLevelFromStorage, isTrainingGoal } from "@/src/lib/training-plans/storage";
import { defaultTrainingGoal } from "@/src/lib/training-plans/types";
import {
  buildQueue,
  formatClock,
  selectRepresentativeLoggedSet,
  type LoggedSet,
  type QueueExercise,
} from "@/src/lib/workouts/session-queue";
import { Stepper } from "@/components/workout-mode/stepper";
import { Check, ChevronRight, Pause } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export function WorkoutMode() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { activeSession, setActiveSession, clearActiveSession } = useActiveWorkout();
  // Capture the draft once so edits to it do not reinitialize the mounted logger.
  const [draft] = useState(activeSession);
  const { session, goal, sessionIndex, level } = useMemo(() => {
    const goalParam = searchParams.get("goal");
    const resolvedGoal = isTrainingGoal(goalParam)
      ? goalParam
      : defaultTrainingGoal;
    const requestedLevel = searchParams.get("level");
    const level = draft?.level ?? (isTrainingLevel(requestedLevel) ? requestedLevel : loadTrainingLevelFromStorage());
    const goal = draft?.goal ?? resolvedGoal;
    const plan = getTrainingPlanByGoal(goal, level);
    const index = Math.min(
      Math.max(draft?.sessionIndex ?? (Math.trunc(Number(searchParams.get("session"))) || 0), 0),
      plan.days.length - 1
    );

    return { session: plan.days[index], goal, level, sessionIndex: index };
  }, [searchParams, draft]);

  const [queue, setQueue] = useState<QueueExercise[]>(() =>
    draft?.queue ?? buildQueue(session)
  );
  const [exerciseIndex, setExerciseIndex] = useState(draft?.exerciseIndex ?? 0);
  const [weight, setWeight] = useState(draft?.weight ?? 20);
  const [reps, setReps] = useState(draft?.reps ?? 8);
  const [restUntil, setRestUntil] = useState<number | null>(draft?.restUntil ?? null);
  const resting = restUntil !== null;
  const [restRemaining, setRestRemaining] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(draft?.finished ?? false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [previousMap, setPreviousMap] = useState<Map<
    string,
    ExercisePerformance
  > | null>(null);
  const [startedAt] = useState(() => draft?.startedAt ?? Date.now());
  const initializedRef = useRef<number | null>(draft?.exerciseIndex ?? null);

  const current = queue[exerciseIndex] as QueueExercise | undefined;
  const previous = current
    ? (previousMap?.get(normalizeExerciseName(current.name)) ?? null)
    : null;

  // Elapsed session clock.
  useEffect(() => {

    const id = window.setInterval(() => {
      setElapsed(
        Math.floor((Date.now() - startedAt) / 1000)
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  useEffect(() => {
    setActiveSession({ goal, level, sessionIndex, sessionTitle: session.title, queue, exerciseIndex, startedAt, weight, reps, restUntil, finished });
  }, [goal, level, sessionIndex, session.title, queue, exerciseIndex, startedAt, weight, reps, restUntil, finished, setActiveSession]);

  // Rest countdown.
  useEffect(() => {
    if (restUntil === null) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((restUntil - Date.now()) / 1000));
      setRestRemaining(remaining);
      if (!remaining) setRestUntil(null);
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [restUntil]);

  // Previous performance.
  useEffect(() => {
    fetchLastPerformanceMap()
      .then(setPreviousMap)
      .catch(() => setPreviousMap(new Map()));
  }, []);

  // Seed steppers when the exercise changes (once per exercise, after history loads).
  useEffect(() => {
    if (!current || initializedRef.current === exerciseIndex || !previousMap) {
      return;
    }

    initializedRef.current = exerciseIndex;
    const prior = previousMap.get(normalizeExerciseName(current.name));
    setWeight(prior?.weight ?? 20);
    setReps(prior?.reps ?? current.targetReps ?? 8);
  }, [current, exerciseIndex, previousMap]);

  const advance = useCallback(
    (nextQueue: QueueExercise[]) => {
      const nextIndex = nextQueue.findIndex(
        (exercise, index) =>
          index > exerciseIndex &&
          !exercise.skipped &&
          exercise.logged.length < exercise.targetSets
      );

      if (nextIndex === -1) {
        setFinished(true);
      } else {
        setExerciseIndex(nextIndex);
      }
    },
    [exerciseIndex]
  );

  function logSet() {
    if (!current) {
      return;
    }

    const entry: LoggedSet = current.timed
      ? { weight: null, reps: null }
      : { weight, reps };
    const nextQueue = queue.map((exercise, index) =>
      index === exerciseIndex
        ? { ...exercise, logged: [...exercise.logged, entry] }
        : exercise
    );
    setQueue(nextQueue);

    // Progress feedback vs previous session.
    if (!current.timed && previous?.weight && weight > 0) {
      const delta = ((weight - previous.weight) / previous.weight) * 100;
      if (Math.abs(delta) >= 0.5) {
        setFlash(
          `${delta > 0 ? "+" : ""}${delta.toFixed(1)}% vs last session`
        );
      } else {
        setFlash("Matched last session");
      }
      window.setTimeout(() => setFlash(null), 1500);
    }

    const done = nextQueue[exerciseIndex].logged.length;

    if (done >= current.targetSets) {
      advance(nextQueue);
    } else if (!current.timed) {
      setRestRemaining(current.restSeconds);
      setRestUntil(Date.now() + current.restSeconds * 1000);
    }
  }

  function skipExercise() {
    const nextQueue = queue.map((exercise, index) =>
      index === exerciseIndex ? { ...exercise, skipped: true } : exercise
    );
    setQueue(nextQueue);
    setRestUntil(null);
    advance(nextQueue);
  }

  async function saveWorkout() {
    setSaving(true);
    setSaveError("");

    const performed = queue.filter((exercise) => exercise.logged.length > 0);

    try {
      const saved = await createWorkout({
        title: session.title,
        workout_date: getDateInputValue(),
        duration_minutes: Math.max(1, Math.round(elapsed / 60)),
        notes: `LogFit Workout Mode — ${goal} plan.`,
        exercises: performed.map((exercise) => {
          const representativeSet = selectRepresentativeLoggedSet(
            exercise.logged
          );
          const breakdown = exercise.logged
            .map((set) =>
              set.weight !== null && set.reps !== null
                ? `${set.weight}kg×${set.reps}`
                : "done"
            )
            .join(", ");

          return {
            exercise_name: exercise.name,
            sets: exercise.logged.length,
            reps:
              representativeSet?.reps && representativeSet.reps > 0
                ? representativeSet.reps
                : null,
            weight:
              representativeSet?.weight && representativeSet.weight > 0
                ? representativeSet.weight
                : null,
            distance_km: null,
            duration_minutes: exercise.timed ? exercise.durationMinutes : null,
            notes: exercise.timed ? null : `Sets: ${breakdown}`,
          };
        }),
      });

      clearActiveSession();
      router.replace(`/workouts/${saved.id}`);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Could not save the workout."
      );
      setSaving(false);
    }
  }

  const totalSetsLogged = queue.reduce(
    (sum, exercise) => sum + exercise.logged.length,
    0
  );
  const totalVolume = Math.round(
    queue.reduce(
      (sum, exercise) =>
        sum +
        exercise.logged.reduce(
          (setSum, set) => setSum + (set.weight ?? 0) * (set.reps ?? 0),
          0
        ),
      0
    )
  );

  function updateLoggedSet(exerciseIdx: number, setIdx: number, field: "weight" | "reps", value: number) {
    setQueue(rows => rows.map((row, i) => i !== exerciseIdx ? row : { ...row,
      logged: row.logged.map((set, j) => j !== setIdx ? set : { ...set, [field]: value }),
    }));
  }

  const loggedSets = totalSetsLogged > 0 && (
    <details className="my-3 border-y border-line">
      <summary className="cursor-pointer py-3 text-sm font-bold">Review and edit sets ({totalSetsLogged})</summary>
      {queue.map((row, i) => row.logged.length > 0 && <fieldset key={i} className="mb-4">
        <legend className="mb-2 font-bold">{row.name}</legend>
        {row.logged.map((set, j) => <div key={j} className="mb-2 flex items-center gap-3 text-sm">
          <span>Set {j + 1}</span>
          {row.timed ? "Complete" : (["weight", "reps"] as const).map(field =>
            <label key={field} className="flex items-center gap-1">
              <input type="number" min="0" step={field === "weight" ? "any" : 1}
                aria-label={`${row.name} set ${j + 1} ${field}`} defaultValue={set[field] ?? 0}
                onBlur={event => {
                  const input = event.currentTarget;
                  if (input.validity.valid && Number.isFinite(input.valueAsNumber)) updateLoggedSet(i, j, field, input.valueAsNumber);
                  else input.value = String(set[field] ?? 0);
                }} className="lf-num h-11 w-16 rounded-xl border border-line bg-card px-2" />
              {field === "weight" ? "kg" : "reps"}
            </label>)}
        </div>)}
      </fieldset>)}
    </details>
  );

  // ——— Finish screen ———
  if (finished) {
    return (
      <div className="workout-screen fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background">
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-8">
          <div className="lf-rise text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-full border border-ready/30 bg-ready/10 text-ready">
              <Check className="size-8" />
            </span>
            <h1 className="mt-4 font-display text-3xl font-black tracking-tight">
              Session complete
            </h1>
            <p className="mt-1 text-sm text-muted">{session.title}</p>
          </div>
          <div className="lf-rise lf-rise-1 mt-6 grid grid-cols-3 gap-2">
            {[
              { label: "Time", value: formatClock(elapsed) },
              { label: "Sets", value: `${totalSetsLogged}` },
              {
                label: "Volume",
                value: totalVolume > 0 ? `${totalVolume} kg` : "—",
              },
            ].map((stat) => (
              <div key={stat.label} className="lf-inset p-3 text-center">
                <p className="lf-eyebrow !text-[0.6rem]">{stat.label}</p>
                <p className="lf-num mt-1 font-display text-xl font-black">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
          {loggedSets}
          {saveError ? (
            <p className="mt-4 rounded-xl border border-strain/30 bg-strain/10 p-3 text-sm font-bold text-strain">
              {saveError}
            </p>
          ) : null}
          <div className="lf-rise lf-rise-2 mt-6 space-y-2">
            <button
              type="button"
              disabled={saving || totalSetsLogged === 0}
              onClick={saveWorkout}
              className="assistant-action w-full disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save workout"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => { clearActiveSession(); router.replace("/dashboard"); }}
              className="lf-press w-full rounded-xl py-3 text-sm font-bold text-muted transition hover:text-foreground"
            >
              Discard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!current) {
    return null;
  }

  const setNumber = current.logged.length + 1;

  return (
    <div className="workout-screen fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background">
      {/* Top bar */}
      <div className="mx-auto flex w-full max-w-xl items-center justify-between px-4 pb-1 pt-4">
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          aria-label="Pause workout"
          className="lf-press flex min-h-11 items-center gap-2 px-3 text-sm font-bold rounded-xl border border-line text-muted transition hover:text-foreground"
        >
          <Pause className="size-4" /> Pause
        </button>
        <div className="flex items-center gap-1.5" aria-label="Exercise progress">
          {queue.map((exercise, index) => (
            <span
              key={`${exercise.name}-${index}`}
              className={`h-1 rounded-full transition-all ${
                index === exerciseIndex
                  ? "w-6 bg-accent"
                  : exercise.logged.length >= exercise.targetSets ||
                      exercise.skipped
                    ? "w-2.5 bg-ready/70"
                    : "w-2.5 bg-white/[0.12]"
              }`}
            />
          ))}
        </div>
        <p className="lf-num w-14 text-right text-sm font-bold text-muted">
          {formatClock(elapsed)}
        </p>
      </div>

      {/* Core */}
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-between px-4 pb-4">
        <div className="pt-3">
          <p className="lf-eyebrow text-accent-strong">
            {current.timed
              ? (current.durationMinutes ? `${current.durationMinutes} min block` : "Timed block")
              : `Set ${setNumber} of ${current.targetSets}`}
          </p>
          <h1 className="mt-1 font-display text-[1.7rem] font-black leading-tight tracking-tight sm:text-3xl">
            {current.name}
          </h1>
          {current.notes ? (
            <p className="mt-1 text-xs font-semibold text-muted">
              {current.notes}
            </p>
          ) : null}

          {loggedSets}
          {/* Set dots */}
          {!current.timed ? (
            <div className="mt-3 flex items-center gap-1.5">
              {Array.from({ length: current.targetSets }).map((_item, index) => (
                <span
                  key={index}
                  className={`grid size-7 place-items-center rounded-full text-[0.65rem] font-black transition ${
                    index < current.logged.length
                      ? "lf-tick bg-ready/15 text-ready"
                      : index === current.logged.length
                        ? "border border-accent/60 text-accent-strong"
                        : "border border-line text-ink-dim"
                  }`}
                >
                  {index < current.logged.length ? (
                    <Check className="size-3.5" />
                  ) : (
                    index + 1
                  )}
                </span>
              ))}
            </div>
          ) : null}

          {/* Previous / Target */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="lf-inset p-3">
              <p className="lf-eyebrow !text-[0.6rem]">Last session</p>
              <p className="lf-num mt-1 text-sm font-black">
                {previous
                  ? [previous.weight != null && `${previous.weight} kg`, previous.reps != null && `${previous.reps} reps`].filter(Boolean).join(" × ") || previous.workoutDate
                  : previousMap
                    ? "No recent log"
                    : "…"}
              </p>
            </div>
            <div className="lf-inset p-3">
              <p className="lf-eyebrow !text-[0.6rem]">Target</p>
              <p className="lf-num mt-1 text-sm font-black">
                {current.timed
                  ? (current.durationMinutes ? `${current.durationMinutes} min` : "Complete")
                  : `${current.targetSets} × ${current.targetReps ?? "—"}`}
              </p>
            </div>
          </div>
        </div>

        {/* Action zone */}
        <div className="relative">
          {flash ? (
            <p
              className={`lf-flash pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-xs font-black ${
                flash.startsWith("+")
                  ? "bg-ready/15 text-ready"
                  : "bg-white/[0.08] text-foreground"
              }`}
              role="status"
            >
              {flash}
            </p>
          ) : null}

          {resting ? (
            <div className="lf-fade lf-panel p-4 text-center">
              <p className="lf-eyebrow">Rest</p>
              <p className="lf-num mt-1 font-display text-5xl font-black tabular-nums">
                {formatClock(restRemaining)}
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-1000 ease-linear"
                  style={{
                    width: `${(restRemaining / Math.max(current.restSeconds, 1)) * 100}%`,
                  }}
                />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRestUntil((value) => (value ?? Date.now()) + 15_000)}
                  className="lf-press rounded-xl border border-line py-3 text-sm font-bold text-muted transition hover:text-foreground"
                >
                  +15s
                </button>
                <button
                  type="button"
                  onClick={() => setRestUntil(null)}
                  className="lf-press rounded-xl bg-white/[0.08] py-3 text-sm font-black transition hover:bg-white/[0.14]"
                >
                  Skip rest
                </button>
              </div>
            </div>
          ) : (
            <>
              {!current.timed ? (
                <div className="grid gap-2 min-[400px]:grid-cols-2">
                  <Stepper
                    label="Weight · kg"
                    value={weight}
                    display={
                      weight % 1 === 0 ? String(weight) : weight.toFixed(1)
                    }
                    onChange={setWeight}
                    step={2.5}
                    inputMode="decimal"
                  />
                  <Stepper
                    label="Reps"
                    value={reps}
                    display={String(reps)}
                    onChange={(next) => setReps(Math.round(next))}
                    step={1}
                    inputMode="numeric"
                  />
                </div>
              ) : null}

              <button
                type="button"
                onClick={logSet}
                className="assistant-action lf-press mt-2 flex h-[3.5rem] w-full items-center justify-center gap-2 rounded-xl text-base font-bold transition hover:bg-accent-strong"
              >
                {current.timed ? "Mark done" : "Log set"}
              </button>
            </>
          )}

          <div className="mt-2 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={skipExercise}
              className="lf-press min-h-11 py-2 text-xs font-bold text-muted transition hover:text-foreground"
            >
              Skip exercise
            </button>
            <button
              type="button"
              onClick={() => setFinished(true)}
              className="lf-press flex min-h-11 items-center gap-1 py-2 text-xs font-bold text-muted transition hover:text-foreground"
            >
              Finish workout
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
