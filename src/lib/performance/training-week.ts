import { getDateInputValue } from "@/src/lib/habits/queries";

export type TrainingActivity = {
  id: string;
  title: string;
  workout_date: string;
  duration_minutes: number | null;
};

export function getTrainingWeek(workouts: TrainingActivity[], reference = new Date(), weeksAgo = 0) {
  const monday = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7 - weeksAgo * 7);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(date.getDate() + index);
    const key = getDateInputValue(date);
    const sessions = workouts.filter(workout => workout.workout_date === key);
    return {
      date,
      key,
      sessions,
      minutes: sessions.reduce((total, workout) => total + (workout.duration_minutes ?? 0), 0),
    };
  });
}

export function formatTrainingTime(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const remainder = minutes % 60;
  return `${Math.floor(minutes / 60)} h${remainder ? ` ${remainder} min` : ""}`;
}
