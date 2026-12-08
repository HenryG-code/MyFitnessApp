import { getStartOfWeekDate } from "@/src/lib/dashboard/queries";
import { getDateInputValue } from "@/src/lib/habits/queries";
import { getTrainingWeek } from "./training-week";
import { buildTodayMission } from "./mission";
import { getAuthenticatedUserId } from "@/src/lib/workouts/queries";
import { hasSavedTrainingGoalInStorage, isTrainingGoal, isTrainingLevel, loadTrainingLevelFromStorage } from "@/src/lib/training-plans/storage";

export async function fetchTodaySession() {
  const { supabase, userId } = await getAuthenticatedUserId();
  const now = new Date();
  const today = getDateInputValue(now);
  const missionStart = getStartOfWeekDate();
  const calendarStart = getTrainingWeek([], now)[0].key;
  const workoutQueryStart = missionStart < calendarStart ? missionStart : calendarStart;
  const workouts = () => supabase.from("workouts").select("id, title, workout_date, duration_minutes").eq("user_id", userId)
    .lte("workout_date", today).order("workout_date", { ascending: false }).order("created_at", { ascending: false });
  const [prefs, week, latest] = await Promise.all([
    supabase.from("user_preferences").select("selected_training_goal, selected_training_level").eq("user_id", userId).maybeSingle(),
    workouts().gte("workout_date", workoutQueryStart),
    workouts().limit(1).maybeSingle(),
  ]);
  for (const result of [prefs, week, latest]) {
    if (result.error) throw new Error(result.error.message);
  }
  const goal = prefs.data?.selected_training_goal;
  const level = isTrainingLevel(prefs.data?.selected_training_level) ? prefs.data.selected_training_level : loadTrainingLevelFromStorage();
  const hasPlan = isTrainingGoal(goal) || hasSavedTrainingGoalInStorage();
  const weekWorkouts = week.data ?? [];
  const mission = hasPlan ? buildTodayMission({
    selectedGoal: isTrainingGoal(goal) ? goal : null,
    level,
    workoutsThisWeek: weekWorkouts.filter(workout => workout.workout_date >= missionStart),
    todayDate: today,
  }) : null;
  const last = mission ? await workouts().eq("title", mission.session.title).limit(1).maybeSingle() : null;
  if (last?.error) throw new Error(last.error.message);
  return { level, hasPlan, mission, weekWorkouts, latestWorkout: latest.data, lastTrainedSessionDate: last?.data?.workout_date ?? null };
}
