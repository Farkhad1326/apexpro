import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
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
  getLocale: async () => "en",
  getMessages: async () => en,
  getTranslations: async (namespace?: string) => {
    const scope =
      namespace === "Workouts"
        ? en.Workouts
        : namespace === "Workouts.shell"
          ? en.Workouts.shell
          : namespace === "AppShell"
            ? en.AppShell
            : namespace === "Auth"
              ? en.Auth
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
vi.mock("@/server/auth/runtime", () => ({
  currentActor: mocks.actor,
  safeCurrentActor: async () => {
    try {
      return { ok: true, actor: await mocks.actor() };
    } catch {
      return { ok: false, code: "DEPENDENCY_UNAVAILABLE" as const };
    }
  },
}));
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
    chrome = "full",
    children,
  }: {
    context: string;
    chrome?: "full" | "minimal";
    children?: ReactNode;
  }) =>
    createElement(
      "main",
      { "data-private-context": context, "data-chrome": chrome },
      children,
    ),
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
import {
  createWorkoutEditorController,
  isSetDraftDirty,
  type DraftSet,
} from "@/features/workouts/ui/editor-controller";
import {
  ConflictReviewBanner,
  WorkoutWorkspace,
} from "@/features/workouts/ui/workout-editor";
import {
  computeCockpitProgress,
  computeWorkoutVolume,
  formatOrdinalIndex,
  formatVolumeValue,
  stepNumericInputValue,
} from "@/features/workouts/ui/workout-presentation";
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
    expect(unauthHtml).toContain(
      'href="/en/sign-in?returnTo=%2Fen%2Fmy-workouts%2F8b70c69a-29fd-4f7c-b0d4-617f53a2a121"',
    );
    expect(unauthHtml).not.toContain('href="/en/my-programs"');
    expect(unauthHtml).toContain('data-chrome="full"');

    mocks.actor.mockResolvedValue({ userId: "owner", sessionId: "s" });
    const badIdHtml = renderToStaticMarkup(
      await PrivateWorkoutPage({ locale: "en", id: "not-a-uuid" }),
    );
    expect(badIdHtml).toContain(en.Workouts.detail.unavailable);
    expect(badIdHtml).toContain('href="/en/my-programs"');
    expect(badIdHtml).toContain('data-chrome="full"');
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
    expect(missingHtml).toContain('data-chrome="full"');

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
    expect(activeHtml).toContain('data-chrome="minimal"');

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
    expect(terminalHtml).toContain('data-chrome="full"');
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

  it.each(["az", "en"] as const)(
    "renders %s Obsidian Carbon cockpit chrome with 3px progress bar, 48px steppers, tabular telemetry, and zero glassmorphism",
    (locale) => {
      const base = sampleWorkout("IN_PROGRESS");
      const withCompletedSet: WorkoutView = {
        ...base,
        exercises: [
          {
            ...base.exercises[0]!,
            sets: [
              {
                ...base.exercises[0]!.sets[0]!,
                status: "COMPLETED",
                load: "72.5",
                reps: 8,
                loadUnit: "kg",
              },
              base.exercises[0]!.sets[1]!,
            ],
          },
          base.exercises[1]!,
        ],
      };
      const html = renderWorkspace(locale, withCompletedSet);
      const copy = (locale === "az" ? az : en).Workouts;

      // Top 3px Kinetic Lime progress bar (1 of 3 sets = 33%) & responsive stickiness
      expect(html).toContain('role="progressbar"');
      expect(html).toContain('data-slot="cockpit-progress-bar"');
      expect(html).toContain('aria-valuenow="33"');
      expect(html).toContain("sticky top-0 z-40 h-[3px]");
      expect(html).toContain("bg-primary");
      expect(html).toContain("lg:sticky lg:top-[3px]");
      expect(html).toContain("lg:top-48");

      // Tactile 48px gym ergonomics & localized stepper aria-labels
      expect(html).toContain("min-h-12");
      expect(html).toContain("min-w-12");
      expect(html).toContain("tabular-nums");
      expect(html).toContain(
        `aria-label="${copy.editor.decreaseLoad.replace("{ordinal}", "1")}"`,
      );
      expect(html).toContain(
        `aria-label="${copy.editor.increaseLoad.replace("{ordinal}", "1")}"`,
      );
      expect(html).toContain(
        `aria-label="${copy.editor.decreaseReps.replace("{ordinal}", "1")}"`,
      );
      expect(html).toContain(
        `aria-label="${copy.editor.increaseReps.replace("{ordinal}", "1")}"`,
      );

      // Real computed volume readout (72.5 * 8 = 580 kg) & queue labels
      expect(html).toContain(copy.editor.sessionQueue);
      expect(html).toContain(copy.editor.volumeLabel);
      expect(html).toContain("580 kg");
      expect(html).toContain(`href="/${locale}/my-workouts"`);

      // Zero glassmorphism in cockpit content
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
    },
  );

  it.each(["az", "en"] as const)(
    "renders %s terminal dossier with summary telemetry tiles, timestamps, and zero glassmorphism",
    (locale) => {
      const completed = sampleWorkout("COMPLETED");
      const html = renderWorkspace(locale, completed);
      const copy = (locale === "az" ? az : en).Workouts;

      expect(html).toContain('data-slot="workout-terminal-dossier"');
      expect(html).toContain(copy.detail.dossierEyebrow);
      expect(html).toContain(copy.detail.completedSetsLabel);
      expect(html).toContain(copy.detail.skippedSetsLabel);
      expect(html).toContain(copy.detail.exercisesCountLabel);
      expect(html).toContain(copy.detail.volumeLabel);
      expect(html).toContain("560 kg");
      expect(html).toContain("tabular-nums");
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
    },
  );

  it("conceals private cockpit payload inside PrivateBoundary and omits Liquid Glass in real minimal WorkoutShell", async () => {
    const actualShell = await vi.importActual<
      typeof import("@/features/workouts/ui/shell")
    >("@/features/workouts/ui/shell");
    const resolveAsyncTree = async (node: ReactNode): Promise<ReactNode> => {
      if (
        node &&
        typeof node === "object" &&
        "type" in node &&
        typeof node.type === "function" &&
        node.type.constructor.name === "AsyncFunction"
      ) {
        const candidate = node as {
          type: (props: Record<string, unknown>) => Promise<ReactNode>;
          props: Record<string, unknown>;
        };
        return resolveAsyncTree(await candidate.type(candidate.props));
      }
      return node;
    };

    const secretPayload = "PRIVATE_WORKOUT_COCKPIT_PAYLOAD_142_5_KG";
    const element = await resolveAsyncTree(
      await actualShell.WorkoutShell({
        context: "f".repeat(64),
        path: "/my-workouts/8b70c69a-29fd-4f7c-b0d4-617f53a2a121",
        chrome: "minimal",
        children: createElement("p", null, secretPayload),
      }),
    );
    const html = renderToStaticMarkup(element);

    expect(html).toContain('data-chrome="minimal"');
    expect(html).toContain('id="main-content"');
    expect(html).toContain("env(safe-area-inset-bottom)");
    expect(html).not.toContain("liquid-glass-capsule");
    expect(html).not.toContain("<footer");
    expect(html).toContain("data-private-skeleton");
    expect(html).toContain("data-private-content");
    const concealedIndex = html.indexOf("data-private-content");
    const secretIndex = html.indexOf(secretPayload);
    expect(secretIndex).toBeGreaterThan(concealedIndex);
  });

  it("computes cockpit progress, volume, and numeric steppers deterministically with zero float drift", () => {
    const empty = computeCockpitProgress({ exercises: [] });
    expect(empty).toEqual({
      done: 0,
      total: 0,
      completedCount: 0,
      skippedCount: 0,
      pendingCount: 0,
      percent: 0,
    });

    const completed = sampleWorkout("COMPLETED");
    expect(computeCockpitProgress(completed)).toEqual({
      done: 2,
      total: 3,
      completedCount: 1,
      skippedCount: 1,
      pendingCount: 1,
      percent: 67,
    });

    const pendingWorkout = sampleWorkout("IN_PROGRESS");
    expect(computeWorkoutVolume(pendingWorkout)).toEqual({
      kg: 0,
      lb: 0,
      hasKg: false,
      hasLb: false,
      hasVolume: false,
    });

    expect(computeWorkoutVolume(completed)).toEqual({
      kg: 560,
      lb: 0,
      hasKg: true,
      hasLb: false,
      hasVolume: true,
    });

    const explicitZeroLb: WorkoutView = {
      ...completed,
      exercises: [
        {
          ...completed.exercises[0]!,
          planned: {
            ...emptyPrescription(),
            sets: 1,
            repsMin: 8,
            repsMax: 10,
            load: 45,
            loadUnit: "lb",
          },
          sets: [
            {
              ...completed.exercises[0]!.sets[0]!,
              status: "COMPLETED",
              load: "0",
              reps: 10,
              loadUnit: "lb",
            },
          ],
        },
      ],
    };
    expect(computeWorkoutVolume(explicitZeroLb)).toEqual({
      kg: 0,
      lb: 0,
      hasKg: false,
      hasLb: true,
      hasVolume: true,
    });

    const zeroLbActiveHtml = renderWorkspace("en", {
      ...explicitZeroLb,
      state: "IN_PROGRESS",
      endedAt: null,
    });
    expect(zeroLbActiveHtml).toContain(">0 lb</p>");
    expect(zeroLbActiveHtml).not.toContain(">0 kg</p>");

    const zeroLbTerminalHtml = renderWorkspace("en", explicitZeroLb);
    expect(zeroLbTerminalHtml).toContain(">0 lb</p>");
    expect(zeroLbTerminalHtml).not.toContain(">0 kg</p>");

    const mixedUnits: WorkoutView = {
      ...completed,
      exercises: [
        {
          ...completed.exercises[0]!,
          sets: [
            {
              ...completed.exercises[0]!.sets[0]!,
              status: "COMPLETED",
              load: "17.5",
              reps: 8,
              loadUnit: "kg",
            },
            {
              ...completed.exercises[0]!.sets[1]!,
              status: "COMPLETED",
              load: "45.5",
              reps: 10,
              loadUnit: "lb",
            },
          ],
        },
      ],
    };
    expect(computeWorkoutVolume(mixedUnits)).toEqual({
      kg: 140,
      lb: 455,
      hasKg: true,
      hasLb: true,
      hasVolume: true,
    });
    expect(formatVolumeValue(3420)).toBe("3,420");
    expect(formatVolumeValue(1425.5)).toBe("1,425.5");
    expect(formatOrdinalIndex(3)).toBe("03");

    // Weight ±2.5 stepping, comma support, non-negative floor, max cap, exact micro-math
    expect(stepNumericInputValue("", 2.5, { min: 0, max: 2000 })).toBe("2.5");
    expect(stepNumericInputValue("", -2.5, { min: 0, max: 2000 })).toBe("0");
    expect(stepNumericInputValue("70", 2.5, { min: 0, max: 2000 })).toBe(
      "72.5",
    );
    expect(stepNumericInputValue("72,5", -2.5, { min: 0, max: 2000 })).toBe(
      "70",
    );
    expect(stepNumericInputValue("1.25", -2.5, { min: 0, max: 2000 })).toBe(
      "0",
    );
    expect(stepNumericInputValue("1999", 2.5, { min: 0, max: 2000 })).toBe(
      "2000",
    );
    expect(stepNumericInputValue("0.1", 0.2, { min: 0, max: 2000 })).toBe(
      "0.3",
    );
    expect(stepNumericInputValue("abc", 2.5, { min: 0, max: 2000 })).toBe(
      "abc",
    );

    // Reps ±1 integer stepping & duration min 1s clamping
    expect(
      stepNumericInputValue("", 1, { min: 0, max: 1000, integer: true }),
    ).toBe("1");
    expect(
      stepNumericInputValue("0", -1, { min: 0, max: 1000, integer: true }),
    ).toBe("0");
    expect(
      stepNumericInputValue("8", 1, { min: 0, max: 1000, integer: true }),
    ).toBe("9");
    expect(
      stepNumericInputValue("", -5, { min: 1, max: 86400, integer: true }),
    ).toBe("1");
  });

  it("evaluates shared isSetDraftDirty using controller normalization and status rules", () => {
    const completedBase: DraftSet = {
      setOrdinal: 1,
      status: "COMPLETED",
      reps: "8",
      load: "80",
      assistance: "",
      loadUnit: "kg",
      durationSeconds: "",
      distanceMeters: "",
    };
    const skippedBase: DraftSet = {
      ...completedBase,
      status: "SKIPPED",
      reps: "",
      load: "",
    };
    const pendingBase: DraftSet = {
      ...completedBase,
      status: "PENDING",
      reps: "",
      load: "",
    };

    // SKIPPED sets ignore residual metric text
    expect(
      isSetDraftDirty(
        "load_reps",
        { ...skippedBase, load: "80", reps: "8", loadUnit: "lb" },
        skippedBase,
      ),
    ).toBe(false);

    // Equivalent decimal representations ("80" vs "80.0" / "80,0") are clean
    expect(
      isSetDraftDirty(
        "load_reps",
        { ...completedBase, load: "80.0" },
        completedBase,
      ),
    ).toBe(false);
    expect(
      isSetDraftDirty(
        "load_reps",
        { ...completedBase, load: "80,0" },
        completedBase,
      ),
    ).toBe(false);

    // PENDING set unit toggle with empty metrics stays clean
    expect(
      isSetDraftDirty(
        "load_reps",
        { ...pendingBase, loadUnit: "lb" },
        pendingBase,
      ),
    ).toBe(false);
    expect(
      isSetDraftDirty("load_reps", { ...pendingBase, load: "60" }, pendingBase),
    ).toBe(true);

    // Genuine numeric or unit change on COMPLETED set is dirty
    expect(
      isSetDraftDirty(
        "load_reps",
        { ...completedBase, load: "82.5" },
        completedBase,
      ),
    ).toBe(true);
    expect(
      isSetDraftDirty(
        "load_reps",
        { ...completedBase, loadUnit: "lb" },
        completedBase,
      ),
    ).toBe(true);
    expect(isSetDraftDirty("load_reps", completedBase, undefined)).toBe(true);
  });

  it("renders mobile unsaved indicator with aria-hidden dot and sr-only text instead of aria-label on a generic span", () => {
    const workout = sampleWorkout("IN_PROGRESS");
    const dirtyController = createWorkoutEditorController({
      context: "a".repeat(64),
      initialWorkout: workout,
      issueSave: vi.fn(),
      saveExercise: vi.fn(),
      issueComplete: vi.fn(),
      completeWorkout: vi.fn(),
      issueCancel: vi.fn(),
      cancelWorkout: vi.fn(),
      loadView: vi.fn(),
      livenessKey: () => "auth-1",
      authKey: () => "auth-1",
      canReveal: () => true,
    });
    dirtyController.updateSet(workout.exercises[0]!.plannedEntryId, 1, {
      status: "COMPLETED",
      load: "75",
      reps: "8",
    });

    mocks.editorControllerFactory = () => dirtyController;
    const html = renderWorkspace("en", workout);
    expect(html).toContain(
      `<span aria-hidden="true" class="size-2 shrink-0 rounded-full bg-warning"></span><span class="sr-only">${en.Workouts.editor.unsavedBadge}</span>`,
    );
    expect(html).not.toContain(
      `<span aria-label="${en.Workouts.editor.unsavedBadge}"`,
    );
  });

  it("enforces zero browser storage, zero client router Link, and zero glassmorphism across all workout source files", () => {
    const collectFiles = (dir: string): string[] => {
      const files: string[] = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...collectFiles(full));
        } else if (
          /\.(ts|tsx)$/.test(entry.name) &&
          !entry.name.endsWith(".test.ts") &&
          !entry.name.endsWith(".test.tsx")
        ) {
          files.push(full);
        }
      }
      return files;
    };

    const targets = [
      ...collectFiles(resolve(process.cwd(), "src/features/workouts")),
      ...collectFiles(resolve(process.cwd(), "src/app/[locale]/my-workouts")),
    ];
    expect(targets.length).toBeGreaterThan(5);

    const forbiddenStorage =
      /\b(localStorage|sessionStorage|indexedDB|IndexedDB)\b/;
    for (const file of targets) {
      const source = readFileSync(file, "utf8");
      expect(
        forbiddenStorage.test(source),
        `Forbidden storage API in ${file}`,
      ).toBe(false);
      expect(source, `next/link forbidden in ${file}`).not.toContain(
        "next/link",
      );
      expect(
        source,
        `@/i18n/navigation Link forbidden in ${file}`,
      ).not.toContain("@/i18n/navigation");
      expect(source, `Glassmorphism forbidden in ${file}`).not.toContain(
        "backdrop-blur",
      );
      expect(source, `Liquid Glass forbidden in ${file}`).not.toContain(
        "liquid-glass",
      );
    }
  });
});
