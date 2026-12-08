import { getDateInputValue } from "@/src/lib/habits/queries";
import { getTrainingWeek, type TrainingActivity } from "@/src/lib/performance/training-week";

const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const fullWeekday = new Intl.DateTimeFormat("en", { weekday: "long" });
const shortWeekday = new Intl.DateTimeFormat("en", { weekday: "short" });

export function TrainingCalendar({ workouts }: { workouts: TrainingActivity[] }) {
  const now = new Date();
  const today = getDateInputValue(now);
  const weeks = Array.from({ length: 8 }, (_, index) => getTrainingWeek(workouts, now, 7 - index));

  return (
    <div className="mt-5">
      <table className="training-calendar">
        <caption className="mb-3 text-left font-semibold">Workout days · last 8 weeks</caption>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">Week starting</span></th>
            {weeks[0].map(day => (
              <th key={day.key} scope="col" aria-label={fullWeekday.format(day.date)}>{shortWeekday.format(day.date)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map(week => (
            <tr key={week[0].key}>
              <th scope="row">{shortDate.format(week[0].date)}</th>
              {week.map(day => {
                const count = day.sessions.length;
                const future = day.key > today;
                const label = future ? "Upcoming" : `${count} ${count === 1 ? "workout" : "workouts"}`;
                return (
                  <td key={day.key} title={`${shortDate.format(day.date)} · ${label}`}>
                    <span aria-hidden="true" className={`calendar-cell ${future ? "future" : count ? "trained" : ""}`} />
                    <span className="sr-only">{label}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden="true">
        <span className="flex items-center gap-1.5"><span className="calendar-cell trained" />Workout logged</span>
        <span className="flex items-center gap-1.5"><span className="calendar-cell" />No workout</span>
      </div>
    </div>
  );
}
