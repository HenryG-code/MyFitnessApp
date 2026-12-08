import { ProgressJourney } from "@/components/progress/progress-journey";
import { CommandCenter } from "@/components/dashboard/command-center";
import { DestinationGroup } from "@/components/ui/destination-group";

export default function ProgressPage() {
  return <div className="assistant-page space-y-6">
    <h1 className="assistant-title">Progress</h1>
    <ProgressJourney shortcuts={(
      <div className="grid gap-4 sm:grid-cols-2">
        <DestinationGroup title="Training" links={[[ "Body & muscle map", "/body" ], [ "Weekly report", "/report" ]]} />
        <DestinationGroup title="History & trends" links={[[ "Weight tracker", "/weight" ], [ "Workout history", "/workouts#history" ]]} />
      </div>
    )} />
    <CommandCenter />
  </div>;
}
