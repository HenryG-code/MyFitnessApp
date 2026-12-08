"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSyncExternalStore } from "react";

type WeeklyProgressPoint = {
  day: string;
  consistencyScore: number;
  habitScore: number;
  workoutScore: number;
  weightScore: number;
};

export function WeeklyProgressChart({
  data,
}: {
  data: WeeklyProgressPoint[];
}) {
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );

  if (!mounted) {
    return <div className="h-64 w-full rounded-[1.5rem] bg-surface" />;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: -28, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="4 6" vertical={false} />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12, fontWeight: 700 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            domain={[0, 100]}
            tick={{ fill: "var(--muted)", fontSize: 12, fontWeight: 700 }}
            unit="%"
          />
          <Tooltip
            cursor={{ fill: "rgba(220, 38, 38, 0.12)" }}
            contentStyle={{
              background: "var(--card)",
              color: "var(--foreground)",
              border: "1px solid var(--line)",
              borderRadius: "18px",
              boxShadow: "0 18px 50px rgba(43,27,22,.12)",
            }}
          />
          <Bar
            dataKey="consistencyScore"
            fill="var(--accent)"
            radius={[10, 10, 0, 0]}
            name="Consistency"
            unit="%"
          />
          <Line
            type="monotone"
            dataKey="habitScore"
            stroke="var(--sun)"
            strokeWidth={3}
            dot={{ fill: "var(--sun)", strokeWidth: 0, r: 4 }}
            activeDot={{ r: 6 }}
            name="Habits"
            unit="%"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
