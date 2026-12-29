import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { jsx } from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import type { Locale } from "@/i18n/locales";
import type { WorkoutHistoryPage } from "@/features/workouts/domain/contracts";
import type {
  createWorkoutHistoryController as CreateWorkoutHistoryController,
  HistoryDependencies,
} from "@/features/workouts/ui/history-controller";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  readWorkoutHistory: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  setRequestLocale: vi.fn(),
  historyControllerFactory: null as
    | ((
        deps: HistoryDependencies,
      ) => ReturnType<typeof CreateWorkoutHistoryController>)
    | null,
}));

vi.mock("@/features/workouts/server/actions", () => ({
  getWorkoutHistory: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  usePathname: () => "/en/my-workouts",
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
  readWorkoutHistory: mocks.readWorkoutHistory,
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
vi.mock("@/features/workouts/ui/history-controller", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/features/workouts/ui/history-controller")
    >();
  return {
    ...actual,
    createWorkoutHistoryController: (deps: HistoryDependencies) =>
      mocks.historyControllerFactory
        ? mocks.historyControllerFactory(deps)
        : actual.createWorkoutHistoryController(deps),
  };
});

import { createWorkoutHistoryController } from "@/features/workouts/ui/history-controller";
import { WorkoutHistory } from "@/features/workouts/ui/workout-history";
import { PrivateHistoryPage } from "@/features/workouts/ui/private-history-page";
import {
  formatWorkoutTimestamp,
  formatWorkoutTimestampUtc,
} from "@/features/workouts/ui/workout-timestamp";

function samplePage(): WorkoutHistoryPage {
  return {
    activeWorkout: {
      id: "11111111-1111-4111-8111-111111111111",
      version: 2,
      state: "IN_PROGRESS",
      startedAt: "2026-10-26T09:00:00.123456Z",
      programTitle: "Active Strength Plan",
      dayName: "Upper Active EN",
      dayNameAz: "Yuxarı Aktiv AZ",
      completedSetsCount: 2,
      skippedSetsCount: 0,
      pendingSetsCount: 4,
      totalSetsCount: 6,
    },
    items: [
      {
        id: "22222222-2222-4222-8222-222222222222",
        state: "COMPLETED",
        startedAt: "2026-10-25T10:00:00.123456Z",
        endedAt: "2026-10-25T10:45:00.654321Z",
        programTitle: "Frozen Strength Block",
        dayName: "Upper Day EN",
        dayNameAz: "Yuxarı Gün AZ",
        completedSetsCount: 5,
        skippedSetsCount: 1,
        pendingSetsCount: 0,
        totalSetsCount: 6,
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        state: "CANCELLED",
        startedAt: "2026-10-24T08:30:00.000000Z",
        endedAt: "2026-10-24T08:40:00.000000Z",
        programTitle: "Conditioning Plan",
        dayName: "Run Day EN",
        dayNameAz: "Qaçış Günü AZ",
        completedSetsCount: 1,
        skippedSetsCount: 0,
        pendingSetsCount: 2,
        totalSetsCount: 3,
      },
    ],
    nextCursor:
      "eyJzIjoiMjAyNi0xMC0yNFQwODozMDowMC4wMDAwMDBaIiwiaSI6IjMzMzMzMzMzLTMzMzMtNDMzMy04MzMzLTMzMzMzMzMzMzMzMyJ9",
  };
}

function renderHistory(locale: Locale, page: WorkoutHistoryPage) {
  return renderToStaticMarkup(
    jsx(NextIntlClientProvider, {
      locale,
      timeZone: "Asia/Baku",
      messages: { Workouts: (locale === "az" ? az : en).Workouts },
      children: createElement(WorkoutHistory, {
        locale,
        context: "a".repeat(64),
        initialPage: page,
      }),
    }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.historyControllerFactory = null;
});

describe("workout history SSR, timestamps, and storage hygiene", () => {
  it.each(["az", "en"] as const)(
    "renders %s history with active resume banner, chronological items, formatted timestamps, and pagination",
    (locale) => {
      const page = samplePage();
      const html = renderHistory(locale, page);
      const copy = (locale === "az" ? az : en).Workouts;

      expect(html).toContain(copy.history.title);
      expect(html).toContain(copy.history.activeHeading);
      expect(html).toContain(copy.history.resumeAction);
      expect(html).toContain("Active Strength Plan");
      expect(html).toContain("Frozen Strength Block");
      expect(html).toContain(
        locale === "az" ? "Yuxarı Gün AZ" : "Upper Day EN",
      );
      expect(html).toContain(copy.states.COMPLETED);
      expect(html).toContain(copy.states.CANCELLED);
      expect(html).toContain(
        `href="/${locale}/my-workouts/11111111-1111-4111-8111-111111111111"`,
      );
      expect(html).toContain(
        `href="/${locale}/my-workouts/22222222-2222-4222-8222-222222222222"`,
      );
      expect(html).toContain(
        '<time dateTime="2026-10-25T10:00:00.123456Z">2026-10-25 10:00 UTC</time>',
      );
      expect(html).toContain(copy.history.nextPage);
      expect(html).toContain(copy.history.previousPage);

      // Phase 3B-2 Obsidian Carbon history contracts
      expect(html).toContain('data-slot="active-workout-banner"');
      expect(html).toContain("border-l-primary");
      expect(html).toContain("min-h-12");
      expect(html).toContain(`aria-label="${copy.history.filterLabel}"`);
      expect(html).toContain(copy.history.filterAll);
      expect(html).toContain("tabular-nums");
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
    },
  );

  it.each(["az", "en"] as const)(
    "renders %s empty state linking to My programs when no workouts exist",
    (locale) => {
      const html = renderHistory(locale, {
        items: [],
        nextCursor: null,
        activeWorkout: null,
      });
      const copy = (locale === "az" ? az : en).Workouts;
      expect(html).toContain('data-slot="empty-state"');
      expect(html).toContain(copy.history.emptyTitle);
      expect(html).toContain(copy.history.emptyDescription);
      expect(html).toContain(copy.history.emptyAction);
      expect(html).toContain(`href="/${locale}/my-programs"`);
    },
  );

  it("formats timestamps deterministically in UTC for SSR and supports local/named timezones", () => {
    expect(formatWorkoutTimestampUtc("2026-10-25T10:00:00.123456Z")).toBe(
      "2026-10-25 10:00 UTC",
    );
    expect(formatWorkoutTimestampUtc("2026-10-25T14:30:00+04:00")).toBe(
      "2026-10-25 10:30 UTC",
    );
    expect(formatWorkoutTimestampUtc("not-a-date")).toBe("not-a-date");

    const utcEn = formatWorkoutTimestamp(
      "2026-10-25T10:00:00.000000Z",
      "en",
      "UTC",
    );
    const bakuEn = formatWorkoutTimestamp(
      "2026-10-25T10:00:00.000000Z",
      "en",
      "Asia/Baku",
    );
    expect(utcEn).toContain("UTC");
    expect(bakuEn).not.toEqual(utcEn);
    expect(formatWorkoutTimestamp("not-a-date", "en", "UTC")).toBe(
      "not-a-date",
    );
  });

  it.each(["az", "en"] as const)(
    "still renders %s pagination nav when pageIndex > 0 even if items is empty",
    (locale) => {
      const copy = (locale === "az" ? az : en).Workouts;
      const baseController = createWorkoutHistoryController({
        context: "a".repeat(64),
        initialPage: {
          items: [],
          nextCursor: null,
          activeWorkout: null,
        },
        loadPage: vi.fn(),
        livenessKey: () => "auth-1",
        authKey: () => "auth-1",
        canReveal: () => true,
      });
      mocks.historyControllerFactory = () => ({
        ...baseController,
        getSnapshot: () => ({
          ...baseController.getSnapshot(),
          items: [],
          nextCursor: null,
          cursorStack: [null, "cursor-page-2"],
          pageIndex: 1,
        }),
      });
      const html = renderHistory(locale, {
        items: [],
        nextCursor: null,
        activeWorkout: null,
      });
      expect(html).toContain(`<nav aria-label="${copy.history.pagination}"`);
      expect(html).toContain(copy.history.previousPage);
      expect(html).toContain(copy.history.nextPage);
    },
  );

  it("renders unauthenticated, error, and populated states via PrivateHistoryPage", async () => {
    mocks.actor.mockResolvedValueOnce(null);
    const unauthHtml = renderToStaticMarkup(
      await PrivateHistoryPage({ locale: "en" }),
    );
    expect(unauthHtml).toContain(en.Workouts.detail.unauthenticated);
    expect(unauthHtml).toContain(
      'href="/en/sign-in?returnTo=%2Fen%2Fmy-workouts"',
    );
    expect(unauthHtml).not.toContain('href="/en/my-programs"');

    mocks.actor.mockResolvedValue({ userId: "owner", sessionId: "s" });
    mocks.readWorkoutHistory.mockResolvedValueOnce({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    const errorHtml = renderToStaticMarkup(
      await PrivateHistoryPage({ locale: "en" }),
    );
    expect(errorHtml).toContain(en.Workouts.errors.dependency);

    mocks.readWorkoutHistory.mockResolvedValueOnce({
      ok: true,
      data: samplePage(),
    });
    const okHtml = renderToStaticMarkup(
      await PrivateHistoryPage({ locale: "en" }),
    );
    expect(okHtml).toContain("Frozen Strength Block");
    expect(okHtml).toContain(en.Workouts.history.activeHeading);
  });

  it("contains zero browser-storage or URL-cursor persistence in S6-F4/S6-F5 workout UI modules", () => {
    const files = [
      "src/features/workouts/ui/lifecycle-dialog.tsx",
      "src/features/workouts/ui/workout-timestamp.tsx",
      "src/features/workouts/ui/editor-controller.ts",
      "src/features/workouts/ui/workout-editor.tsx",
      "src/features/workouts/ui/terminal-controller.ts",
      "src/features/workouts/ui/workout-terminal-view.tsx",
      "src/features/workouts/ui/history-controller.ts",
      "src/features/workouts/ui/workout-history.tsx",
    ];
    for (const rel of files) {
      const source = readFileSync(resolve(process.cwd(), rel), "utf8");
      expect(source).not.toMatch(/\blocalStorage\b/);
      expect(source).not.toMatch(/\bsessionStorage\b/);
      expect(source).not.toMatch(/\bindexedDB\b/i);
      expect(source).not.toMatch(/history\.(pushState|replaceState)/);
    }
  });
});
