import { describe, expect, it } from "vitest";
import { formatTrainingTime, getTrainingWeek } from "./training-week";

describe("training week", () => {
  it("starts Monday even when viewed on Sunday across a month boundary", () => {
    expect(getTrainingWeek([], new Date(2026, 10, 1)).map(day => day.key)).toEqual([
      "2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29",
      "2026-10-30", "2026-10-31", "2026-11-01",
    ]);
  });

  it("keeps sessions without duration and sums only logged minutes", () => {
    const session = { id: "a", title: "Strength", workout_date: "2026-12-03", duration_minutes: 45 };
    const week = getTrainingWeek([session, { ...session, id: "b", duration_minutes: null }], new Date(2026, 11, 7), 1);
    expect(week[3]).toMatchObject({ key: "2026-12-03", minutes: 45 });
    expect(week[3].sessions).toHaveLength(2);
    expect(formatTrainingTime(95)).toBe("1 h 35 min");
  });
});
