"use client";

import { WeekStrip } from "./week-strip";
import { useActiveWorkout } from "@/components/workout-mode/active-workout-context";
import { fetchTodaySession } from "@/src/lib/performance/today";
import { resolveTodayPrimaryAction } from "@/src/lib/performance/today-action";
import { fitnessImages } from "@/src/lib/visuals/fitness-images";
import { ArrowRight, ChevronRight, History } from "lucide-react";
import { PhotoHero } from "@/components/ui/photo-hero";
import Link from "next/link";
import { useEffect, useState } from "react";

export function Today() {
  const { activeSummary } = useActiveWorkout();
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchTodaySession>> | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let mounted = true;
    fetchTodaySession()
      .then(value => { if (mounted) setData(value); })
      .catch(() => { if (mounted) setError(true); });
    return () => { mounted = false; };
  }, []);

  const action = resolveTodayPrimaryAction({
    hasPlan: false,
    mission: null,
    latestWorkout: null,
    lastTrainedSessionDate: null,
    ...data,
    activeSession: activeSummary,
  });
  const type = data?.mission?.session.sessionType;
  const sessionPhoto = type === "Cardio" ? fitnessImages.trackTraining
    : type === "Yoga" || type === "Mobility" || type === "Recovery" ? fitnessImages.studioMobility
    : fitnessImages.strengthStillLife;
  const date = new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="assistant-page">
      <header className="mb-5 sm:mb-7">
        <p suppressHydrationWarning className="mb-1.5 text-sm font-medium text-muted">{date}</p>
        <h1 className="assistant-title">Today</h1>
      </header>
      <WeekStrip workouts={data?.weekWorkouts} />
      {data || activeSummary ? (
        <>
          <PhotoHero src={sessionPhoto} className="today-photo">
            <p className="mb-2.5 text-xs font-semibold tracking-wide text-[#ffd7c9]">{action.eyebrow}</p>
            <h2 className="max-w-md font-display text-[2.05rem] font-semibold leading-[.98] tracking-[-.055em] sm:text-[3.55rem]">{action.sessionTitle}</h2>
            <Link className="assistant-action mt-5 sm:mt-6" href={action.href}>
              {action.buttonLabel}<ArrowRight size={18} aria-hidden="true" />
            </Link>
          </PhotoHero>
          <section className="mt-3 flex items-center gap-3 rounded-[1.5rem] bg-card px-4 py-3.5 sm:mt-5 sm:px-6 sm:py-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f8e7e2] text-accent-strong" aria-hidden="true"><History size={18} /></span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">{action.detail}</h2>
              {action.meta && <p className="mt-0.5 text-xs text-muted sm:text-sm">{action.meta}</p>}
            </div>
          </section>
          <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
            <Link className="assistant-row" href={action.secondaryAction.href}>{action.secondaryAction.label}<ChevronRight size={16} aria-hidden="true" /></Link>
            {data?.latestWorkout && <Link className="assistant-row" href="/workouts#history">Workout history<ChevronRight size={16} aria-hidden="true" /></Link>}
          </div>
        </>
      ) : error ? (
        <p role="alert">Your plan could not be loaded. <Link className="underline" href="/workouts">Open Train</Link></p>
      ) : (
        <p role="status">Loading your next session…</p>
      )}
    </div>
  );
}
