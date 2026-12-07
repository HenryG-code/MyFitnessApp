"use client";

import { useActiveWorkout } from "@/components/workout-mode/active-workout-context";
import { fetchTodaySession } from "@/src/lib/performance/today";
import { resolveTodayPrimaryAction } from "@/src/lib/performance/today-action";
import { ArrowRight, ChevronRight, History } from "lucide-react";
import Image from "next/image";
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
  const date = new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="assistant-page">
      <header className="mb-5 sm:mb-7">
        <p suppressHydrationWarning className="mb-1.5 text-sm font-medium text-muted">{date}</p>
        <h1 className="assistant-title">Today</h1>
      </header>
      {data || activeSummary ? (
        <>
          <section className="grid overflow-hidden rounded-[1.75rem] border border-line bg-card sm:grid-cols-[1.15fr_1fr]">
            <div className="relative aspect-[2.25] overflow-hidden bg-[#d9baab] sm:order-last sm:aspect-auto">
              <Image fill priority src="/images/fitness/strength-training.jpg" alt="" sizes="(max-width: 639px) 100vw, 420px" className="object-cover object-[center_42%] sepia-[.23] saturate-[.78]" />
            </div>
            <div className="flex flex-col items-start justify-center p-5 sm:min-h-[20rem] sm:p-9">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-accent-strong">{action.eyebrow}</p>
              <h2 className="max-w-sm font-display text-[1.85rem] font-semibold leading-none tracking-[-.045em] sm:text-[2.9rem]">{action.sessionTitle}</h2>
              <Link className="assistant-action mt-5 sm:mt-7" href={action.href}>{action.buttonLabel}<ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </section>
          <section className="mt-4 rounded-[1.5rem] border border-line bg-[#efe5dc] p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-accent" aria-hidden="true"><History size={18} /></span>
              <div className="min-w-0">
                <h2 className="text-base font-semibold">{activeSummary ? "Workout in progress" : "Session details"}</h2>
                <p className="mt-0.5 text-sm font-medium text-muted">{action.detail}</p>
                {action.meta && <p className="mt-1 text-sm text-muted">{action.meta}</p>}
              </div>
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
