"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useTranslations } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { authEpoch } from "@/lib/auth-transition";
import { Button } from "@/components/ui/button";
import type { Result } from "@/lib/result";
import type { WorkoutTarget } from "@/features/workouts/domain/contracts";
import {
  workoutDestinationReady,
  workoutDocumentHref,
  type SavedWorkoutProgram,
} from "@/features/workouts/domain/entry";
import { createEntryController } from "@/features/workouts/ui/entry-controller";
import {
  issueWorkoutStartTicket,
  startPersonalWorkout,
  getWorkoutResume,
} from "@/features/workouts/server/actions";

export type ProgramWorkoutEntryProps = {
  locale: Locale;
  context: string;
  program: SavedWorkoutProgram;
  initialResume: Result<WorkoutTarget | null>;
  dirty: boolean;
  onPendingChange?: (pending: boolean) => void;
};
export function ProgramWorkoutEntry({
  locale,
  context,
  program,
  initialResume,
  dirty,
  onPendingChange,
}: ProgramWorkoutEntryProps) {
  const t = useTranslations("Workouts.entry");
  const [dayId, setDayId] = useState(
    program.days.find((day) => day.eligible)?.id ?? "",
  );
  const [pending, startTransition] = useTransition();
  const [controller] = useState(() =>
    createEntryController({
      context,
      program,
      initialResume,
      destinationReady: workoutDestinationReady,
      issue: issueWorkoutStartTicket,
      start: startPersonalWorkout,
      resume: getWorkoutResume,
      // Full document navigation follows PrivateLink's private-page convention; no router prefetch.
      navigate: (target) =>
        window.location.assign(workoutDocumentHref(locale, target)),
      livenessKey: () => {
        const boundary = document.querySelector<HTMLElement>(
          "[data-private-content]",
        );
        return boundary &&
          !boundary.hidden &&
          !boundary.inert &&
          boundary.dataset.privateInvalidated !== "true" &&
          document.visibilityState !== "hidden"
          ? authEpoch()
          : null;
      },
    }),
  );
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  const perform = (work: () => Promise<void>) =>
    startTransition(async () => {
      onPendingChange?.(true);
      try {
        await work();
      } finally {
        onPendingChange?.(false);
      }
    });
  const selected = program.days.find((day) => day.id === dayId);
  const disabled = pending || dirty || !workoutDestinationReady;
  return (
    <section
      className="my-8 border-y py-6"
      aria-labelledby="workout-entry-title"
      aria-busy={pending}
    >
      <h2 id="workout-entry-title" className="text-xl font-semibold">
        {t("title")}
      </h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">{t("savedHelp")}</p>
      {!workoutDestinationReady && (
        <p id="workout-entry-availability" className="mt-3">
          {t("destinationUnavailable")}
        </p>
      )}
      {dirty && (
        <p id="workout-entry-dirty" role="status" className="mt-3 font-medium">
          {t("dirty")}
        </p>
      )}
      {state.target ? (
        <div className="mt-5 space-y-3">
          <p role="status">{t("existing")}</p>
          <Button
            className="min-h-11"
            disabled={disabled}
            aria-describedby={
              dirty
                ? "workout-entry-dirty"
                : !workoutDestinationReady
                  ? "workout-entry-availability"
                  : undefined
            }
            onClick={() => perform(() => controller.resume(dirty))}
          >
            {t("resume")}
          </Button>
        </div>
      ) : (
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            perform(() => controller.start(dayId, dirty));
          }}
        >
          <label className="block max-w-xl" htmlFor="workout-day">
            {t("day")}
          </label>
          <select
            id="workout-day"
            name="dayId"
            className="min-h-11 w-full max-w-xl rounded-md border border-border-strong bg-background px-3 py-2"
            value={dayId}
            disabled={pending || dirty || !program.active}
            aria-describedby="workout-day-help"
            onChange={(event) => setDayId(event.target.value)}
          >
            <option value="">{t("chooseDay")}</option>
            {program.days.map((day) => (
              <option key={day.id} value={day.id} disabled={!day.eligible}>
                {day.name}
                {!day.eligible ? ` — ${t("dayUnavailable")}` : ""}
              </option>
            ))}
          </select>
          <p id="workout-day-help" className="text-sm text-muted-foreground">
            {!program.active
              ? t("inactive")
              : selected
                ? t("exerciseCount", { count: selected.exerciseCount })
                : t("noDay")}
          </p>
          <Button
            type="submit"
            className="min-h-11 w-full sm:w-auto"
            disabled={
              disabled ||
              !program.active ||
              !selected?.eligible ||
              state.mustReconcile
            }
            aria-describedby={
              dirty
                ? "workout-entry-dirty"
                : !workoutDestinationReady
                  ? "workout-entry-availability"
                  : undefined
            }
          >
            {pending ? t("pending") : t("start")}
          </Button>
        </form>
      )}
      {state.error && (
        <div className="mt-4 space-y-3">
          <p role="alert">{t(`errors.${state.error}`)}</p>
          <a
            className="inline-flex min-h-11 items-center underline"
            href={`/${locale}/my-programs/${encodeURIComponent(program.id)}`}
          >
            {t("reload")}
          </a>
        </div>
      )}
      <p role="status" className="mt-3 text-sm">
        {pending
          ? t("pending")
          : state.phase === "idle" && !state.mustReconcile
            ? t("noActive")
            : ""}
      </p>
      {state.mustReconcile && (
        <Button
          type="button"
          variant="outline"
          className="mt-3 min-h-11"
          disabled={pending}
          onClick={() => perform(controller.check)}
        >
          {t("check")}
        </Button>
      )}
    </section>
  );
}
