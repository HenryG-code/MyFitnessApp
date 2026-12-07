import { describe, expect, it } from "vitest";
import { buildTodayMission } from "./mission";
import { resolveTodayPrimaryAction } from "./today-action";

const mission = buildTodayMission({ selectedGoal: "Get fit", todayDate: "2026-12-07", workoutsThisWeek: [] });
const input = { hasPlan: true, mission, lastTrainedSessionDate: "2026-12-06", latestWorkout: null, activeSession: null, todayDate: "2026-12-07" };

describe("Today primary action", () => {
  it("resumes the actual active session ahead of the plan", () => {
    const action = resolveTodayPrimaryAction({ ...input, activeSession: { goal: "Get fit", sessionIndex: 2, sessionTitle: "Session three", loggedSets: 1, completedExercises: 0, totalExercises: 4 } });
    expect(action).toMatchObject({ state: "active", buttonLabel: "Resume workout", href: "/workouts/live?goal=Get+fit&session=2", sessionTitle: "Session three" });
  });
  it("starts the planned session directly", () => {
    expect(resolveTodayPrimaryAction(input)).toMatchObject({ state: "planned", buttonLabel: "Start today's workout", href: "/workouts/live?goal=Get+fit&session=0", detail: "Last trained yesterday" });
  });
  it("opens Quick log without a saved plan, even with a default mission", () => {
    expect(resolveTodayPrimaryAction({ ...input, hasPlan: false })).toMatchObject({ state: "no-plan", buttonLabel: "Start a workout", href: "/workouts/new" });
  });
});
