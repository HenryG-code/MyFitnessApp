import { WorkoutForm } from "@/components/forms/workout-form";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function NewWorkoutPage({
  searchParams,
}: {
  searchParams?: Promise<{ exercise?: string | string[] }>;
}) {
  const params = await searchParams;
  const exerciseValue = Array.isArray(params?.exercise)
    ? params.exercise[0]
    : params?.exercise;
  const initialExercise = exerciseValue?.trim().slice(0, 80) ?? "";

  return (
    <div className="assistant-page space-y-6">
      <header>
        <Link href="/workouts" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted"><ArrowLeft size={16} />Train</Link>
        <h1 className="assistant-title">Quick log</h1>
      </header>
      <WorkoutForm initialExercise={initialExercise} />
    </div>
  );
}
