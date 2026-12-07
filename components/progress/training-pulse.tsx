"use client";

import { getDateInputValue } from "@/src/lib/habits/queries";
import { formatTrainingTime, getTrainingWeek, type TrainingActivity } from "@/src/lib/performance/training-week";
import { useState } from "react";

const weekday = new Intl.DateTimeFormat("en", { weekday: "short" });
const fullDate = new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" });
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const tileCount = 9;

export function TrainingPulse({ workouts }: { workouts: TrainingActivity[] }) {
  const [previousWeek, setPreviousWeek] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const now = new Date();
  const today = getDateInputValue(now);
  const thisWeek = getTrainingWeek(workouts, now);
  const lastWeek = getTrainingWeek(workouts, now, 1);
  const week = previousWeek ? lastWeek : thisWeek;
  const total = week.reduce((sum, day) => sum + day.minutes, 0);
  const sessions = week.reduce((sum, day) => sum + day.sessions.length, 0);
  const maxMinutes = Math.max(0, ...[...thisWeek, ...lastWeek].map(day => day.minutes));
  const minutesPerTile = Math.max(5, Math.ceil(maxMinutes / (tileCount * 5)) * 5);
  const selectedDay = week.find(day => day.key === selected);
  const period = `${shortDate.format(week[0].date)} – ${shortDate.format(week[6].date)}`;
  const describeSessions = (count: number) => `${count} ${count === 1 ? "workout" : "workouts"}`;

  return (
    <section className="training-pulse rounded-[1.65rem] bg-card p-4 sm:p-6" aria-labelledby="training-pulse-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="training-pulse-title" className="font-display text-xl font-semibold tracking-tight">Training time</h2>
          <p className="mt-1 text-xs text-muted">{period}</p>
        </div>
        <div className="week-switch" role="group" aria-label="Week shown">
          {([{ label: "This week", previous: false }, { label: "Last week", previous: true }]).map(option => (
            <button key={option.label} type="button" aria-pressed={previousWeek === option.previous}
              onClick={() => { setPreviousWeek(option.previous); setSelected(null); }}>
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="training-pulse-layout mt-4">
        <div className="min-w-0" aria-live="polite">
          <p className="lf-num font-display text-[2.65rem] font-semibold leading-none tracking-tight sm:text-[3.5rem]">
            {formatTrainingTime(selectedDay?.minutes ?? total)}
          </p>
          <p className="mt-2 text-sm text-muted">
            {selectedDay && `${fullDate.format(selectedDay.date)} · `}
            {describeSessions(selectedDay?.sessions.length ?? sessions)}
          </p>
          {sessions > 0 && total === 0 && <p className="mt-1 text-xs text-muted">No durations logged</p>}
        </div>
        <div>
          <div className="training-matrix" role="group" aria-label="Daily training time">
            {week.map(day => {
              const filled = Math.ceil(day.minutes / minutesPerTile);
              return (
                <button key={day.key} type="button" disabled={day.key > today}
                  aria-pressed={selected === day.key}
                  onClick={() => setSelected(current => current === day.key ? null : day.key)}
                  aria-label={`${fullDate.format(day.date)}, ${formatTrainingTime(day.minutes)}, ${describeSessions(day.sessions.length)}`}>
                  <span className="training-stack" aria-hidden="true">
                    {Array.from({ length: tileCount }, (_, index) => (
                      <span className={index < filled ? "filled" : undefined} key={index} />
                    ))}
                  </span>
                  <span className="text-[0.65rem] font-medium sm:text-xs">{weekday.format(day.date)}</span>
                </button>
              );
            })}
          </div>
          {maxMinutes > 0 && <p className="mt-1 text-right text-[0.65rem] text-muted">1 tile ≈ {minutesPerTile} min</p>}
        </div>
      </div>
    </section>
  );
}
