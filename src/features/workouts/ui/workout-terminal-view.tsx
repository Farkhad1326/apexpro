"use client";

import { useTranslations } from "next-intl";
import { Check, Circle, SkipForward } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import type { WorkoutView } from "@/features/workouts/domain/contracts";
import type { ExerciseSet } from "@/features/workouts/domain/observations";
import {
  formatRecordedSetMetrics,
  localizedDayName,
  localizedExerciseName,
  workoutProgress,
} from "@/features/workouts/ui/workout-presentation";

function StatusBadge({
  status,
  label,
}: {
  status: ExerciseSet["status"];
  label: string;
}) {
  const Icon =
    status === "COMPLETED"
      ? Check
      : status === "SKIPPED"
        ? SkipForward
        : Circle;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium">
      <Icon aria-hidden="true" className="size-3.5" />
      <span>{label}</span>
    </span>
  );
}

export function WorkoutTerminalView({
  locale,
  workout,
}: {
  locale: Locale;
  workout: WorkoutView;
}) {
  const t = useTranslations("Workouts");
  const progress = workoutProgress(workout);

  const formatRecorded = (
    set: ExerciseSet,
    tracking: WorkoutView["exercises"][number]["tracking"],
  ): string => {
    const parts = formatRecordedSetMetrics(set, tracking, {
      unit: (unit) => t(`units.${unit}`),
      reps: (count) => t("prescription.repsExact", { count }),
      distanceMeters: (meters) => t("prescription.distanceMeters", { meters }),
      durationSeconds: (seconds) =>
        t("prescription.durationSeconds", { seconds }),
    });
    return parts.join(" · ") || t("detail.noRecordedValues");
  };

  return (
    <section aria-labelledby="workout-terminal-title" className="space-y-6">
      <header className="space-y-2 border-b pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1
            id="workout-terminal-title"
            className="text-2xl font-bold sm:text-3xl"
          >
            {workout.title}
          </h1>
          <span className="rounded-md border px-2.5 py-1 text-xs font-semibold">
            {t(`states.${workout.state}`)}
          </span>
        </div>
        <p className="text-base font-medium text-muted-foreground">
          {localizedDayName(workout, locale)}
        </p>
        <p role="status" className="text-sm text-muted-foreground">
          {t("detail.readOnlyNotice")}{" "}
          {t("editor.savedProgress", {
            done: progress.done,
            total: progress.total,
          })}
        </p>
        {workout.skippedSetsAcknowledged && (
          <p className="text-sm text-muted-foreground">
            {t("detail.skippedAcknowledged")}
          </p>
        )}
        <dl className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
          <div>
            <dt className="inline font-medium">{t("detail.startedLabel")}: </dt>
            <dd className="inline">{workout.startedAt}</dd>
          </div>
          {workout.endedAt && (
            <div>
              <dt className="inline font-medium">{t("detail.endedLabel")}: </dt>
              <dd className="inline">{workout.endedAt}</dd>
            </div>
          )}
        </dl>
      </header>

      <ol className="space-y-5">
        {workout.exercises.map((exercise, index) => (
          <li
            key={exercise.plannedEntryId}
            className="rounded-md border bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {index + 1}. {localizedExerciseName(exercise, locale)}
              </h2>
              <span className="text-xs text-muted-foreground">
                {t(`trackingModes.${exercise.tracking}`)}
              </span>
            </div>
            <ul className="mt-4 divide-y">
              {exercise.sets.map((set) => (
                <li
                  key={set.setOrdinal}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-medium">
                      {t("detail.setRow", { ordinal: set.setOrdinal })}
                    </span>
                    <StatusBadge
                      status={set.status}
                      label={t(`setStatuses.${set.status}`)}
                    />
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {formatRecorded(set, exercise.tracking)}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>

      <div>
        <a
          href={`/${locale}/my-programs`}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {t("detail.backToPrograms")}
        </a>
      </div>
    </section>
  );
}
