"use client";

import type { WorkoutFormValues } from "@/src/lib/workouts/form";
import { Minus, Plus } from "lucide-react";
import {
  useWatch,
  type Control,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";

export type StepperName =
  | `exercises.${number}.sets`
  | `exercises.${number}.reps`
  | `exercises.${number}.weight`;

/** Compact registered numeric input with tap-friendly adjustment controls. */
export function StepperField({
  label,
  name,
  step,
  control,
  register,
  setValue,
  error,
}: {
  label: string;
  name: StepperName;
  step: number;
  control: Control<WorkoutFormValues>;
  register: UseFormRegister<WorkoutFormValues>;
  setValue: UseFormSetValue<WorkoutFormValues>;
  error?: string;
}) {
  const raw = useWatch({ control, name }) ?? "";

  function adjust(direction: 1 | -1) {
    const current = Number(String(raw).trim()) || 0;
    const next = Math.max(0, Math.round((current + direction * step) * 10) / 10);
    setValue(name, next ? String(next) : "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  return (
    <div className="flex min-w-0 items-center justify-between rounded-xl sm:block border border-line bg-background p-1.5 sm:p-2">
      <p className="text-center text-[0.58rem] font-black uppercase tracking-[0.14em] text-ink-dim sm:text-[0.62rem]">
        {label}
      </p>
      <div className="grid w-36 grid-cols-[44px_minmax(0,1fr)_44px] items-center sm:w-full">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => adjust(-1)}
          className="lf-press grid size-11 place-items-center rounded-lg bg-surface text-muted transition hover:bg-white/[0.06] hover:text-foreground"
        >
          <Minus className="size-3.5" />
        </button>
        <input
          inputMode={step === 1 ? "numeric" : "decimal"}
          aria-label={label}
          placeholder="—"
          className="lf-num min-h-10 w-full min-w-0 border-0 bg-transparent px-0.5 text-center text-lg font-black outline-none transition placeholder:text-muted focus:text-accent-strong sm:text-base"
          {...register(name)}
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => adjust(1)}
          className="lf-press grid size-11 place-items-center rounded-lg bg-surface text-muted transition hover:bg-white/[0.06] hover:text-foreground"
        >
          <Plus className="size-3.5" />
        </button>
      </div>
      {error ? (
        <p className="mt-1 text-xs font-medium text-strain">{error}</p>
      ) : null}
    </div>
  );
}
