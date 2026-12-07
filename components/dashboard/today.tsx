"use client";

import { useActiveWorkout } from "@/components/workout-mode/active-workout-context";
import { fetchTodaySession } from "@/src/lib/performance/today";
import { resolveTodayPrimaryAction } from "@/src/lib/performance/today-action";
import { ArrowUpRight, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export function Today() {
  const { activeSummary } = useActiveWorkout();
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchTodaySession>> | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let mounted = true;
    fetchTodaySession().then(value => { if (mounted) setData(value); })
      .catch(() => { if (mounted) setError(true); });
    return () => { mounted = false; };
  }, []);
  const action = resolveTodayPrimaryAction({
    hasPlan: false, mission: null, latestWorkout: null, lastTrainedSessionDate: null, ...data, activeSession: activeSummary,
  });
  return (
    <div className="assistant-page">
      <header className="mb-6">
        <p className="lf-eyebrow mb-2">{new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="assistant-title">Today</h1>
      </header>
      {data || activeSummary ? <>
        <section className="relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-[2rem] bg-card p-5 sm:min-h-80 sm:p-9">
          <Image fill priority src="/images/fitness/strength-training.jpg" alt="" sizes="(max-width: 680px) 100vw, 864px" className="-z-20 object-cover object-center sepia-[.48] saturate-[.65]" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#291a15] via-[#452d22]/65 to-transparent" />
          <p className="mb-2 text-xs font-bold uppercase tracking-[.15em] text-white/85">{action.eyebrow}</p>
          <h2 className="max-w-lg font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">{action.sessionTitle}</h2>
          <Link className="assistant-action mt-6 self-start" href={action.href}><Play size={17} aria-hidden="true" />{action.buttonLabel}</Link>
        </section>
        <section className="assistant-directory mt-4">
          <h2 className="text-sm">{activeSummary ? "This session" : "Up next"}</h2>
          <p className="mt-2 text-xl font-bold">{action.meta}</p>
          <p className="mt-1 text-sm text-[#67534a]">{action.detail}</p>
          <Link className="assistant-row mt-3" href={action.secondaryAction.href}>{action.secondaryAction.label}<ArrowUpRight size={18} /></Link>
          {data?.latestWorkout && <Link className="assistant-row" href="/workouts">Workout history<ArrowUpRight size={18} /></Link>}
        </section>
      </> : error ? <p role="alert">Your plan could not be loaded. <Link className="underline" href="/workouts">Open Train</Link></p> : <p role="status">Loading your next session…</p>}
    </div>
  );
}
