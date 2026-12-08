"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSyncExternalStore } from "react";

export type HabitCompletionPoint = {
  date: string;
  dayLabel: string;
  displayDate: string;
  percentage: number;
  completed: number;
  total: number;
};

export function HabitCompletionChart({
  data,
  compact = false,
}: {
  data: HabitCompletionPoint[];
  compact?: boolean;
}) {
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div
        className={`${compact ? "h-36" : "h-56 sm:h-64"} w-full min-w-0 max-w-full rounded-xl bg-surface sm:rounded-[1.5rem]`}
      />
    );
  }

  return (
    <div
      className={`${compact ? "h-36" : "h-56 sm:h-64"} w-full min-w-0 max-w-full overflow-hidden`}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="4 6" vertical={false} />
          <XAxis
            dataKey="dayLabel"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12, fontWeight: 700 }}
          />
          <YAxis
            axisLine={false}
            domain={[0, 100]}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12, fontWeight: 700 }}
            unit="%"
          />
          <Tooltip
            cursor={{ fill: "rgba(220, 38, 38, 0.12)" }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as
                | HabitCompletionPoint
                | undefined;

              if (!active || !point) {
                return null;
              }

              return (
                <div className="rounded-[1.1rem] border border-line bg-card px-4 py-3 text-sm shadow-lg">
                  <p className="font-black text-white">
                    {point.displayDate}: {point.percentage}% complete
                  </p>
                  <p className="mt-1 font-bold text-muted">
                    {point.total
                      ? `${point.completed} of ${point.total} habits`
                      : "No active habits"}
                  </p>
                </div>
              );
            }}
            contentStyle={{
              background: "var(--card)",
              color: "var(--foreground)",
              border: "1px solid var(--line)",
              borderRadius: "18px",
              boxShadow: "0 18px 50px rgba(43,27,22,.12)",
            }}
          />
          <Bar
            dataKey="percentage"
            fill="var(--accent)"
            name="Completion"
            radius={[10, 10, 0, 0]}
            unit="%"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
