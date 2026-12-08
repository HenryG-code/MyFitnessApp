"use client";

import { getDateInputValue } from "@/src/lib/habits/queries";
import { formatTrainingTime, getTrainingWeek, type TrainingActivity } from "@/src/lib/performance/training-week";
import Link from "next/link";
import { useState } from "react";

const dayShort = new Intl.DateTimeFormat("en", { weekday: "short" });
const dayFull = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" });

export function WeekStrip({ workouts }: { workouts?: TrainingActivity[] }) {
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const today = getDateInputValue();
  const week = getTrainingWeek(workouts ?? []);
  const expanded = week.find(day => day.key === expandedDay);

  return (
    <div className="mb-4 sm:mb-6">
      <div className="week-strip" role="group" aria-label="This week">
        {week.map(day => (
          <button
            key={day.key}
            type="button"
            disabled={day.key > today || !workouts}
            aria-current={day.key === today ? "date" : undefined}
            aria-expanded={day.key === expandedDay}
            aria-controls="day-workouts"
            aria-label={`${dayFull.format(day.date)}${day.sessions.length ? `, ${day.sessions.length} logged` : ""}`}
            onClick={() => setExpandedDay(current => current === day.key ? null : day.key)}
          >
            <span className="text-[0.65rem] font-medium sm:text-xs">{dayShort.format(day.date)}</span>
            <span className="lf-num font-display text-lg font-semibold leading-none sm:text-xl">{day.date.getDate()}</span>
            <span className={`week-dot ${day.sessions.length ? "has-workout" : ""}`} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div id="day-workouts" hidden={!expanded} className="mt-2 rounded-2xl bg-card px-4 py-3.5">
        {expanded && (
          <>
            <p className="text-sm font-semibold">{dayFull.format(expanded.date)}</p>
            {expanded.sessions.length ? (
              <ul className="mt-1">
                {expanded.sessions.map(workout => (
                  <li key={workout.id}>
                    <Link href={`/workouts/${workout.id}`} className="assistant-row">
                      {workout.title}
                      {workout.duration_minutes !== null && (
                        <span className="shrink-0 text-xs text-muted">{formatTrainingTime(workout.duration_minutes)}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-1 text-sm text-muted">No workouts logged</p>}
          </>
        )}
      </div>
    </div>
  );
}
