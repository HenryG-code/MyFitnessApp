import { DestinationGroup } from "@/components/ui/destination-group";

export default function MorePage() {
  return <div className="assistant-page">
    <h1 className="assistant-title mb-7">More</h1>
    <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <DestinationGroup title="Nutrition" links={[[ "Recipes", "/recipes" ], [ "Meal planner", "/meal-planner" ], [ "Grocery list", "/grocery-list" ]]} />
      <DestinationGroup title="Habits & Recovery" links={[[ "Habits", "/habits" ], [ "Muscle recovery", "/body" ], [ "Warm-up routines", "/warm-up" ]]} />
      <DestinationGroup title="Settings & Connected Health" links={[[ "Settings", "/settings" ], [ "Connected Health", "/settings#connected-health" ], [ "Training preferences", "/onboarding" ]]} />
    </div>
  </div>;
}
