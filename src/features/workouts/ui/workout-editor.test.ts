import { randomUUID } from "node:crypto";
import { createElement, type ReactNode } from "react";
import { jsx } from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { emptyPrescription } from "@/features/programs/domain/contracts";
import type { WorkoutView } from "@/features/workouts/domain/contracts";
import type {
  createWorkoutEditorController as CreateWorkoutEditorController,
  EditorDependencies,
} from "@/features/workouts/ui/editor-controller";
import type { Locale } from "@/i18n/locales";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  readWorkoutView: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  setRequestLocale: vi.fn(),
  editorControllerFactory: null as
    | ((
        deps: EditorDependencies,
      ) => ReturnType<typeof CreateWorkoutEditorController>)
    | null,
}));

vi.mock("@/features/workouts/server/actions", () => ({
  issueWorkoutSaveTicket: vi.fn(),
  savePersonalWorkoutExercise: vi.fn(),
  issueWorkoutCompleteTicket: vi.fn(),
  completePersonalWorkout: vi.fn(),
  issueWorkoutCancelTicket: vi.fn(),
  cancelPersonalWorkout: vi.fn(),
  issueWorkoutDeleteTicket: vi.fn(),
  deletePersonalWorkout: vi.fn(),
  getWorkoutView: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  usePathname: () => "/en/my-workouts/id",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("next-intl/server", () => ({
  setRequestLocale: mocks.setRequestLocale,
  getMessages: async () => en,
  getTranslations: async (namespace?: string) => {
    const scope =
      namespace === "Workouts"
        ? en.Workouts
        : namespace === "Workouts.shell"
          ? en.Workouts.shell
          : en;
    return (key: string) => {
      const parts = key.split(".");
      let current: unknown = scope;
      for (const part of parts) {
        if (current && typeof current === "object" && part in current) {
          current = (current as Record<string, unknown>)[part];
        } else {
          return key;
        }
      }
      return typeof current === "string" ? current : key;
    };
  },
}));
vi.mock("@/db/client", () => ({ database: () => "database" }));
vi.mock("@/server/auth/runtime", () => ({ currentActor: mocks.actor }));
vi.mock("@/server/auth/render-context", () => ({
  renderContext: (actor: { userId: string } | null) =>
    actor ? "a".repeat(64) : "b".repeat(64),
}));
vi.mock("@/features/workouts/server/service", () => ({
  readWorkoutView: mocks.readWorkoutView,
}));
vi.mock("@/components/private-link", () => ({
  PrivateLink: ({
    href,
    locale = "en",
    children,
    ...props
  }: {
    href: string;
    locale?: string;
    children?: ReactNode;
    className?: string;
  }) =>
    createElement(
      "a",
      { ...props, href: `/${locale}${href === "/" ? "" : href}` },
      children,
    ),
}));
vi.mock("@/features/workouts/ui/shell", () => ({
  WorkoutShell: ({
    context,
    children,
  }: {
    context: string;
    children?: ReactNode;
  }) => createElement("main", { "data-private-context": context }, children),
}));
vi.mock("@/features/workouts/ui/editor-controller", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/features/workouts/ui/editor-controller")
    >();
  return {
    ...actual,
    createWorkoutEditorController: (deps: EditorDependencies) =>
      mocks.editorControllerFactory
        ? mocks.editorControllerFactory(deps)
        : actual.createWorkoutEditorController(deps),
  };
});

import nextConfig from "@/../next.config";
import { createWorkoutEditorController } from "@/features/workouts/ui/editor-controller";
import {
  ConflictReviewBanner,
  WorkoutWorkspace,
} from "@/features/workouts/ui/workout-editor";
import { PrivateWorkoutPage } from "@/features/workouts/ui/private-workout-page";

function sampleWorkout(state: WorkoutView["state"]): WorkoutView {
  return {
    id: "8b70c69a-29fd-4f7c-b0d4-617f53a2a121",
    version: state === "IN_PROGRESS" ? 1 : 3,
    state,
    programId: randomUUID(),
    revisionId: randomUUID(),
    dayId: randomUUID(),
    title: "Frozen Strength Block",
    dayName: "Upper Day EN",
    dayNameAz: "Yuxarı Gün AZ",
    startedAt: "2026-10-25T10:00:00.000Z",
    updatedAt: "2026-10-25T10:25:00.000Z",
    endedAt: state === "IN_PROGRESS" ? null : "2026-10-25T10:25:00.000Z",
    skippedSetsAcknowledged: state === "COMPLETED",
    exercises: [
      {
        plannedEntryId: "11111111-1111-4111-8111-111111111111",
        position: 1,
        exerciseId: randomUUID(),
        exerciseVersion: 2,
        names: { az: "Ştanqla press AZ", en: "Barbell Press EN" },
        tracking: "load_reps",
        planned: {
          ...emptyPrescription(),
          sets: 2,
          repsMin: 6,
          repsMax: 8,
          load: 70,
          loadUnit: "kg",
        },
        sets: [
          {
            setOrdinal: 1,
            status: state === "IN_PROGRESS" ? "PENDING" : "COMPLETED",
            reps: state === "IN_PROGRESS" ? null : 8,
            load: state === "IN_PROGRESS" ? null : "70",
            assistance: null,
            loadUnit: state === "IN_PROGRESS" ? null : "kg",
            durationSeconds: null,
            distanceMeters: null,
            updatedAt: "2026-10-25T10:10:00.000Z",
          },
          {
            setOrdinal: 2,
            status: state === "IN_PROGRESS" ? "PENDING" : "SKIPPED",
            reps: null,
            load: null,
            assistance: null,
            loadUnit: null,
            durationSeconds: null,
            distanceMeters: null,
            updatedAt: "2026-10-25T10:12:00.000Z",
          },
        ],
      },
      {
        plannedEntryId: "22222222-2222-4222-8222-222222222222",
        position: 2,
        exerciseId: randomUUID(),
        exerciseVersion: 1,
        names: { az: "Plank AZ", en: "Plank EN" },
        tracking: "duration",
        planned: {
          ...emptyPrescription(),
          sets: 1,
          durationSeconds: 45,
        },
        sets: [
          {
            setOrdinal: 1,
            status: "PENDING",
            reps: null,
            load: null,
            assistance: null,
            loadUnit: null,
            durationSeconds: null,
            distanceMeters: null,
            updatedAt: "2026-10-25T10:00:00.000Z",
          },
        ],
      },
    ],
  };
}

function renderWorkspace(locale: Locale, workout: WorkoutView) {
  return renderToStaticMarkup(
    jsx(NextIntlClientProvider, {
      locale,
      timeZone: "Asia/Baku",
      messages: { Workouts: (locale === "az" ? az : en).Workouts },
      children: createElement(WorkoutWorkspace, {
        locale,
        context: "a".repeat(64),
        initialWorkout: workout,
      }),
    }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.editorControllerFactory = null;
});

describe("workout editor SSR and route contracts", () => {
  it.each(["az", "en"] as const)(
    "renders %s focused IN_PROGRESS editor with only the active exercise inputs mounted",
    (locale) => {
      const workout = sampleWorkout("IN_PROGRESS");
      const html = renderWorkspace(locale, workout);
      const copy = (locale === "az" ? az : en).Workouts;

      expect(html).toContain("Frozen Strength Block");
      expect(html).toContain(
        locale === "az" ? "Yuxarı Gün AZ" : "Upper Day EN",
      );
      expect(html).toContain(
        locale === "az" ? "Ştanqla press AZ" : "Barbell Press EN",
      );
      expect(html).toContain(copy.editor.draftNotice);
      expect(html).toContain(copy.editor.saveExercise);
      expect(html).toContain(copy.editor.previousExercise);
      expect(html).toContain(copy.editor.nextExercise);
      expect(html).toContain(copy.editor.completeAction);
      expect(html).toContain(copy.editor.cancelAction);
      expect(html).toContain(copy.editor.lifecycleHeading);
      expect(html).not.toContain(copy.detail.deleteAction);
      expect(html).toContain('role="status"');
      expect(html).toContain("<fieldset");
      expect(html).toContain("<legend");
      expect(html).toContain("min-h-11");

      // Only active exercise 1 inputs are mounted; exercise 2 inputs must NOT be mounted simultaneously
      expect(html).toContain("set-11111111-1111-4111-8111-111111111111-1-load");
      expect(html).toContain("set-11111111-1111-4111-8111-111111111111-2-reps");
      expect(html).not.toContain(
        "set-22222222-2222-4222-8222-222222222222-1-duration",
      );

      // Planned values are guidance only, never prefilled into actual inputs
      expect(html).not.toContain('value="70"');
      expect(html).not.toContain('value="6"');
    },
  );

  it.each(["COMPLETED", "CANCELLED"] as const)(
    "renders read-only terminal view for %s sessions with delete trigger, formatted timestamps, and no editing controls",
    (state) => {
      const workout = sampleWorkout(state);
      const html = renderWorkspace("en", workout);
      expect(html).toContain(en.Workouts.states[state]);
      expect(html).toContain(en.Workouts.detail.readOnlyNotice);
      expect(html).toContain(en.Workouts.detail.deleteAction);
      expect(html).toContain(en.Workouts.detail.backToHistory);
      expect(html).toContain('href="/en/my-workouts"');
      expect(html).toContain('href="/en/my-programs"');
      expect(html).toContain(`<time dateTime="${workout.startedAt}"`);
      expect(html).toContain(">2026-10-25 10:00 UTC</time>");
      expect(html).toContain("Barbell Press EN");
      expect(html).toContain("70 kg");
      expect(html).not.toContain("<form");
      expect(html).not.toContain("<input");
      expect(html).not.toContain(en.Workouts.editor.saveExercise);
      if (state === "COMPLETED") {
        expect(html).toContain(en.Workouts.detail.skippedAcknowledged);
      }
    },
  );

  it("renders unauthenticated, NOT_FOUND, active, and terminal states via PrivateWorkoutPage", async () => {
    mocks.actor.mockResolvedValueOnce(null);
    const unauthHtml = renderToStaticMarkup(
      await PrivateWorkoutPage({
        locale: "en",
        id: "8b70c69a-29fd-4f7c-b0d4-617f53a2a121",
      }),
    );
    expect(unauthHtml).toContain(en.Workouts.detail.unauthenticated);
    expect(unauthHtml).toContain('href="/en/my-programs"');

    mocks.actor.mockResolvedValue({ userId: "owner", sessionId: "s" });
    const badIdHtml = renderToStaticMarkup(
      await PrivateWorkoutPage({ locale: "en", id: "not-a-uuid" }),
    );
    expect(badIdHtml).toContain(en.Workouts.detail.unavailable);
    expect(badIdHtml).toContain('href="/en/my-programs"');
    expect(mocks.readWorkoutView).not.toHaveBeenCalled();

    mocks.readWorkoutView.mockResolvedValueOnce({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    const missingHtml = renderToStaticMarkup(
      await PrivateWorkoutPage({
        locale: "en",
        id: "8b70c69a-29fd-4f7c-b0d4-617f53a2a121",
      }),
    );
    expect(missingHtml).toContain(en.Workouts.detail.unavailable);

    mocks.readWorkoutView.mockResolvedValueOnce({
      ok: true,
      data: sampleWorkout("IN_PROGRESS"),
    });
    const activeHtml = renderToStaticMarkup(
      await PrivateWorkoutPage({
        locale: "en",
        id: "8b70c69a-29fd-4f7c-b0d4-617f53a2a121",
      }),
    );
    expect(activeHtml).toContain(en.Workouts.editor.saveExercise);

    mocks.readWorkoutView.mockResolvedValueOnce({
      ok: true,
      data: sampleWorkout("COMPLETED"),
    });
    const terminalHtml = renderToStaticMarkup(
      await PrivateWorkoutPage({
        locale: "en",
        id: "8b70c69a-29fd-4f7c-b0d4-617f53a2a121",
      }),
    );
    expect(terminalHtml).toContain(en.Workouts.detail.readOnlyNotice);
    expect(terminalHtml).toContain(en.Workouts.detail.deleteAction);
    expect(terminalHtml).not.toContain(en.Workouts.editor.saveExercise);
  });

  it("configures private, no-store, max-age=0 Cache-Control headers on all private routes", async () => {
    const rules = await nextConfig.headers?.();
    expect(rules).toBeDefined();
    for (const source of [
      "/:locale/profile/:path*",
      "/:locale/my-programs",
      "/:locale/my-programs/:id",
      "/:locale/my-workouts",
      "/:locale/my-workouts/:path*",
      "/:locale/admin/:path*",
    ]) {
      const rule = rules?.find((entry) => entry.source === source);
      expect(rule?.headers).toContainEqual({
        key: "Cache-Control",
        value: "private, no-store, max-age=0",
      });
    }
  });

  it("renders all populated server observation fields in conflict review across tracking modes", () => {
    const renderConflict = (
      locale: Locale,
      exercise: WorkoutView["exercises"][number],
    ) =>
      renderToStaticMarkup(
        jsx(NextIntlClientProvider, {
          locale,
          timeZone: "Asia/Baku",
          messages: { Workouts: (locale === "az" ? az : en).Workouts },
          children: createElement(ConflictReviewBanner, {
            exercise,
            onKeepDraft: () => undefined,
            onDiscardDraft: () => undefined,
          }),
        }),
      );

    const loadRepsHtml = renderConflict("en", {
      plannedEntryId: "11111111-1111-4111-8111-111111111111",
      position: 1,
      exerciseId: randomUUID(),
      exerciseVersion: 1,
      names: { az: "Press AZ", en: "Press EN" },
      tracking: "load_reps",
      planned: {
        ...emptyPrescription(),
        sets: 2,
        repsMin: 6,
        repsMax: 8,
        load: 70,
        loadUnit: "kg",
      },
      sets: [
        {
          setOrdinal: 1,
          status: "COMPLETED",
          reps: 8,
          load: "72.5",
          assistance: null,
          loadUnit: "kg",
          durationSeconds: null,
          distanceMeters: null,
          updatedAt: "2026-10-25T10:05:00.000Z",
        },
        {
          setOrdinal: 2,
          status: "SKIPPED",
          reps: null,
          load: null,
          assistance: null,
          loadUnit: null,
          durationSeconds: null,
          distanceMeters: null,
          updatedAt: "2026-10-25T10:05:00.000Z",
        },
      ],
    });
    expect(loadRepsHtml).toContain("Set 1: Completed · 72.5 kg · 8 reps");
    expect(loadRepsHtml).toContain("Set 2: Skipped");

    const assistedHtml = renderConflict("en", {
      plannedEntryId: "22222222-2222-4222-8222-222222222222",
      position: 2,
      exerciseId: randomUUID(),
      exerciseVersion: 1,
      names: { az: "Dartınma AZ", en: "Assisted Pull-up" },
      tracking: "assisted_reps",
      planned: {
        ...emptyPrescription(),
        sets: 1,
        repsMin: 8,
        repsMax: 10,
        assistance: 20,
        loadUnit: "lb",
      },
      sets: [
        {
          setOrdinal: 1,
          status: "COMPLETED",
          reps: 10,
          load: null,
          assistance: "15",
          loadUnit: "lb",
          durationSeconds: null,
          distanceMeters: null,
          updatedAt: "2026-10-25T10:05:00.000Z",
        },
      ],
    });
    expect(assistedHtml).toContain("Set 1: Completed · 15 lb · 10 reps");

    const distanceDurationHtml = renderConflict("az", {
      plannedEntryId: "33333333-3333-4333-8333-333333333333",
      position: 3,
      exerciseId: randomUUID(),
      exerciseVersion: 1,
      names: { az: "Qaçış AZ", en: "Run EN" },
      tracking: "distance_duration",
      planned: {
        ...emptyPrescription(),
        sets: 2,
        distanceMeters: 400,
        durationSeconds: 90,
      },
      sets: [
        {
          setOrdinal: 1,
          status: "COMPLETED",
          reps: null,
          load: null,
          assistance: null,
          loadUnit: null,
          durationSeconds: 88,
          distanceMeters: "400",
          updatedAt: "2026-10-25T10:05:00.000Z",
        },
        {
          setOrdinal: 2,
          status: "PENDING",
          reps: null,
          load: null,
          assistance: null,
          loadUnit: null,
          durationSeconds: null,
          distanceMeters: null,
          updatedAt: "2026-10-25T10:05:00.000Z",
        },
      ],
    });
    expect(distanceDurationHtml).toContain(
      "Set 1: Tamamlandı · 400 m · 88 san",
    );
    expect(distanceDurationHtml).toContain("Set 2: Gözləyir");
  });

  it.each(["az", "en"] as const)(
    "renders %s editor unavailable view with links to both my-workouts and my-programs",
    async (locale) => {
      const workout = sampleWorkout("IN_PROGRESS");
      const copy = (locale === "az" ? az : en).Workouts;
      const unavailableController = createWorkoutEditorController({
        context: "a".repeat(64),
        initialWorkout: workout,
        issueSave: vi.fn(),
        saveExercise: vi.fn(),
        issueComplete: vi.fn(),
        completeWorkout: vi.fn(),
        issueCancel: vi.fn(),
        cancelWorkout: vi.fn(),
        loadView: vi.fn(async () => ({
          ok: false as const,
          error: { code: "NOT_FOUND" as const },
        })),
        livenessKey: () => "auth-1",
        authKey: () => "auth-1",
        canReveal: () => true,
      });
      await unavailableController.revalidate();
      expect(unavailableController.getSnapshot().phase).toBe("unavailable");

      mocks.editorControllerFactory = () => unavailableController;
      const html = renderWorkspace(locale, workout);
      expect(html).toContain(copy.detail.unavailable);
      expect(html).toContain(`href="/${locale}/my-workouts"`);
      expect(html).toContain(copy.detail.backToHistory);
      expect(html).toContain(`href="/${locale}/my-programs"`);
      expect(html).toContain(copy.detail.backToPrograms);
    },
  );
});
