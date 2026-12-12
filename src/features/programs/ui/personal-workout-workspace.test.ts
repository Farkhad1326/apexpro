import { createElement } from "react";
import { jsx } from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import {
  emptyPlan,
  emptyPrescription,
  type StoredPlan,
} from "@/features/programs/domain/contracts";
import { savedWorkoutProgram } from "@/features/workouts/domain/entry";

vi.mock("@/features/workouts/server/actions", () => ({
  issueWorkoutStartTicket: vi.fn(),
  startPersonalWorkout: vi.fn(),
  getWorkoutResume: vi.fn(),
}));
vi.mock("@/features/programs/server/actions", () => ({
  searchExercises: vi.fn(),
  submitProgram: vi.fn(),
  activatePersonalProgram: vi.fn(),
  duplicatePersonalProgram: vi.fn(),
  archivePersonalProgram: vi.fn(),
}));

import { PersonalWorkoutWorkspace } from "@/features/programs/ui/personal-workout-workspace";

function sampleStoredPlan(): StoredPlan {
  const dayId = "11111111-1111-4111-8111-111111111111";
  const entryId = "22222222-2222-4222-8222-222222222222";
  const exerciseId = "33333333-3333-4333-8333-333333333333";
  return {
    ...emptyPlan(),
    title: "Saved Push Program",
    days: [
      {
        id: dayId,
        name: "Push Day",
        nameAz: "",
        exercises: [
          {
            id: entryId,
            exerciseId,
            prescription: {
              ...emptyPrescription(),
              sets: 3,
              repsMin: 8,
              repsMax: 10,
            },
          },
        ],
      },
    ],
    snapshots: {
      [entryId]: {
        exerciseId,
        version: 1,
        tracking: "reps",
        names: { az: "Jim", en: "Push-up" },
      },
    },
    availability: { [entryId]: true },
  };
}

describe("PersonalWorkoutWorkspace coordination", () => {
  it.each(["az", "en"] as const)(
    "renders coordinated %s entry + editor with destination ready and clean Start enabled",
    (locale) => {
      const plan = sampleStoredPlan();
      const messages = locale === "az" ? az : en;
      const html = renderToStaticMarkup(
        jsx(NextIntlClientProvider, {
          locale,
          timeZone: "Asia/Baku",
          messages: {
            Programs: messages.Programs,
            Workouts: messages.Workouts,
          },
          children: createElement(PersonalWorkoutWorkspace, {
            editor: {
              locale,
              context: "a".repeat(64),
              initial: plan,
              target: { id: "program-1", version: 2 },
              editorial: false,
              slug: "",
            },
            entry: {
              locale,
              context: "a".repeat(64),
              program: savedWorkoutProgram("program-1", 2, "active", plan),
              initialResume: { ok: true, data: null },
            },
          }),
        }),
      );

      expect(html).toContain(messages.Workouts.entry.start);
      expect(html).not.toContain(
        messages.Workouts.entry.destinationUnavailable,
      );
      expect(html).toContain("Push Day");
      expect(html).toContain("Saved Push Program");
      expect(html).toContain(messages.Programs.save);
      expect(html).not.toContain(messages.Workouts.entry.dirty);
    },
  );

  it("renders enabled Resume alongside ProgramEditor when an unfinished workout exists", () => {
    const plan = sampleStoredPlan();
    const html = renderToStaticMarkup(
      jsx(NextIntlClientProvider, {
        locale: "en",
        timeZone: "Asia/Baku",
        messages: {
          Programs: en.Programs,
          Workouts: en.Workouts,
        },
        children: createElement(PersonalWorkoutWorkspace, {
          editor: {
            locale: "en",
            context: "a".repeat(64),
            initial: plan,
            target: { id: "program-1", version: 2 },
            editorial: false,
            slug: "",
          },
          entry: {
            locale: "en",
            context: "a".repeat(64),
            program: savedWorkoutProgram("program-1", 2, "active", plan),
            initialResume: {
              ok: true,
              data: { id: "workout-1", version: 1, state: "IN_PROGRESS" },
            },
          },
        }),
      }),
    );

    expect(html).toContain(en.Workouts.entry.resume);
    expect(html).toContain(en.Workouts.entry.existing);
    expect(html).toContain(en.Programs.save);
  });
});
