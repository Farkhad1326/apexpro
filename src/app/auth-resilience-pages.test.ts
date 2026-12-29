import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Locale } from "@/i18n/locales";
import type { Actor } from "@/lib/identity";
import { failure, success } from "@/lib/result";
import type { ActorLookupResult } from "@/server/auth/actor";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";

const mocks = vi.hoisted(() => ({
  activeLocale: "en" as Locale,
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  safeCurrentActor: vi.fn<() => Promise<ActorLookupResult>>(),
  publicExercises: vi.fn(),
  publicExercise: vi.fn(),
  publicTaxonomy: vi.fn(),
  adminExercises: vi.fn(),
  adminExercise: vi.fn(),
  publicPrograms: vi.fn(),
  publicProgram: vi.fn(),
  programs: vi.fn(),
  program: vi.fn(),
  getProfile: vi.fn(),
  getHistory: vi.fn(),
  getObservation: vi.fn(),
  getAccountSecurityState: vi.fn(),
  readWorkoutHistory: vi.fn(),
  readWorkoutView: vi.fn(),
  workoutResume: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
}));

vi.mock("next-intl", () => ({
  NextIntlClientProvider: ({ children }: { children?: ReactNode }) =>
    createElement("div", { "data-intl": "true" }, children),
}));

vi.mock("next-intl/server", () => ({
  setRequestLocale: (locale: Locale) => {
    mocks.activeLocale = locale;
  },
  getLocale: async () => mocks.activeLocale,
  getMessages: async () => (mocks.activeLocale === "az" ? az : en),
  getTranslations: async (
    arg?: string | { locale: Locale; namespace?: string },
  ) => {
    const locale =
      typeof arg === "object" && arg !== null ? arg.locale : mocks.activeLocale;
    const namespace =
      typeof arg === "string" ? arg : arg ? arg.namespace : undefined;
    const root: Record<string, unknown> = locale === "az" ? az : en;
    const scope = namespace
      ? namespace.split(".").reduce<unknown>((current, part) => {
          if (current && typeof current === "object" && part in current) {
            return (current as Record<string, unknown>)[part];
          }
          return {};
        }, root)
      : root;
    return (key: string) => {
      const resolved = key.split(".").reduce<unknown>((current, part) => {
        if (current && typeof current === "object" && part in current) {
          return (current as Record<string, unknown>)[part];
        }
        return key;
      }, scope);
      return typeof resolved === "string" ? resolved : key;
    };
  },
}));

vi.mock("@/db/client", () => ({
  database: () => ({}),
}));

vi.mock("@/server/auth/render-context", () => ({
  renderContext: (actor: Actor | null) =>
    actor ? `ctx:${actor.userId}` : "ctx:anonymous",
}));

vi.mock("@/server/auth/runtime", () => ({
  safeCurrentActor: mocks.safeCurrentActor,
}));

vi.mock("@/components/private-link", () => ({
  PrivateLink: ({
    href,
    locale,
    children,
    ...props
  }: {
    href: string;
    locale?: string;
    children?: ReactNode;
    className?: string;
  }) => {
    const language = locale ?? mocks.activeLocale;
    return createElement(
      "a",
      {
        ...props,
        href: `/${language}${href === "/" ? "" : href}`,
        "data-full-document-link": "true",
      },
      children,
    );
  },
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    locale,
    children,
    ...props
  }: {
    href: string;
    locale?: string;
    children?: ReactNode;
    className?: string;
  }) => {
    const language = locale ?? mocks.activeLocale;
    return createElement(
      "a",
      {
        ...props,
        href: `/${language}${href === "/" ? "" : href}`,
      },
      children,
    );
  },
}));

vi.mock("@/features/profile/ui/shell", () => ({
  ProfileShell: ({ children }: { children?: ReactNode }) =>
    createElement("main", { "data-shell": "profile" }, children),
}));

vi.mock("@/features/exercises/ui/shell", () => ({
  CatalogShell: ({ children }: { children?: ReactNode }) =>
    createElement("main", { "data-shell": "catalog" }, children),
}));

vi.mock("@/features/programs/ui/shell", () => ({
  ProgramShell: ({ children }: { children?: ReactNode }) =>
    createElement("main", { "data-shell": "program" }, children),
}));

vi.mock("@/features/workouts/ui/shell", () => ({
  WorkoutShell: ({ children }: { children?: ReactNode }) =>
    createElement("main", { "data-shell": "workout" }, children),
}));

vi.mock("@/features/programs/ui/editorial-mfa", () => ({
  EditorialMfa: () => createElement("div", { "data-editorial-mfa": "true" }),
}));

vi.mock("@/features/programs/ui/plan-detail", () => ({
  PlanDetail: () => createElement("section", { "data-plan-detail": "true" }),
}));

vi.mock("@/features/programs/ui/editor", () => ({
  ProgramEditor: () => createElement("div", { "data-program-editor": "true" }),
  ProgramActions: () =>
    createElement("div", { "data-program-actions": "true" }),
}));

vi.mock("@/features/exercises/server/service", () => ({
  publicExercises: mocks.publicExercises,
  publicExercise: mocks.publicExercise,
  publicTaxonomy: mocks.publicTaxonomy,
  adminExercises: mocks.adminExercises,
  adminExercise: mocks.adminExercise,
}));

vi.mock("@/features/programs/server/service", () => ({
  publicPrograms: mocks.publicPrograms,
  publicProgram: mocks.publicProgram,
  programs: mocks.programs,
  program: mocks.program,
}));

vi.mock("@/features/profile/server/service", () => ({
  getProfile: mocks.getProfile,
  getHistory: mocks.getHistory,
  getObservation: mocks.getObservation,
}));

vi.mock("@/features/auth/server/security-state", () => ({
  getAccountSecurityState: mocks.getAccountSecurityState,
}));

vi.mock("@/features/workouts/server/service", () => ({
  readWorkoutHistory: mocks.readWorkoutHistory,
  readWorkoutView: mocks.readWorkoutView,
  workoutResume: mocks.workoutResume,
}));

import ProfilePage from "@/app/[locale]/profile/page";
import MeasurementsPage from "@/app/[locale]/profile/measurements/page";
import MeasurementDetailPage from "@/app/[locale]/profile/measurements/[id]/page";
import ProfileSecurityPage from "@/app/[locale]/profile/security/page";
import AdminExercisesPage from "@/app/[locale]/admin/exercises/page";
import AdminExerciseDetailPage from "@/app/[locale]/admin/exercises/[id]/page";
import ExerciseLibraryPage from "@/app/[locale]/exercises/page";
import ExerciseDetailPage, {
  generateMetadata as generateExerciseMetadata,
} from "@/app/[locale]/exercises/[slug]/page";
import ProgramsLibraryPage from "@/app/[locale]/programs/page";
import ProgramDetailPage, {
  generateMetadata as generateProgramMetadata,
} from "@/app/[locale]/programs/[slug]/page";
import {
  PrivateProgramPage,
  PrivateProgramsPage,
} from "@/features/programs/ui/private-pages";
import { PrivateHistoryPage } from "@/features/workouts/ui/private-history-page";
import { PrivateWorkoutPage } from "@/features/workouts/ui/private-workout-page";

const samplePublishedProgram = {
  id: "00000000-0000-4000-8000-000000000101",
  revisionId: "00000000-0000-4000-8000-000000000102",
  version: 2,
  reviewedBy: "00000000-0000-4000-8000-000000000103",
  publishedAt: "2026-01-01T00:00:00.000Z",
  plan: {
    title: "Strength Block",
    description: "Structured strength foundation",
    objective: "strength" as const,
    provenance: "Editorial review",
    translations: {
      az: {
        name: "Güc bloku",
        description: "Strukturlaşdırılmış güc əsası",
        audience: "Orta səviyyə",
        limitations: "Ağrı olduqda dayandırın",
        reviewNotes: "Yoxlanılıb",
      },
      en: {
        name: "Strength Block",
        description: "Structured strength foundation",
        audience: "Intermediate",
        limitations: "Stop if pain occurs",
        reviewNotes: "Reviewed",
      },
    },
    days: [],
    snapshots: {},
    availability: {},
  },
};

const staffActorStaleMfa: Actor = {
  userId: "00000000-0000-4000-8000-000000000010",
  sessionId: "00000000-0000-4000-8000-000000000011",
  roles: ["ADMIN"],
  permissions: ["exercises.read", "exercises.write", "programs.write"],
  status: "ACTIVE",
  emailVerified: true,
  authenticatedAt: new Date("2026-01-01T00:00:00.000Z"),
  mfaVerifiedAt: null,
};

const ordinaryActor: Actor = {
  userId: "00000000-0000-4000-8000-000000000020",
  sessionId: "00000000-0000-4000-8000-000000000021",
  roles: ["USER"],
  permissions: [],
  status: "ACTIVE",
  emailVerified: true,
  authenticatedAt: new Date("2026-01-01T00:00:00.000Z"),
  mfaVerifiedAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.safeCurrentActor.mockResolvedValue({ ok: true, actor: null });
  mocks.getProfile.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.getHistory.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.getObservation.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.getAccountSecurityState.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.programs.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.program.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.adminExercises.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.adminExercise.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.readWorkoutHistory.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.readWorkoutView.mockResolvedValue(failure("UNAUTHENTICATED"));
  mocks.publicProgram.mockResolvedValue(success(samplePublishedProgram));
  mocks.publicPrograms.mockResolvedValue(
    success({ items: [], hasNext: false }),
  );
  mocks.publicExercises.mockResolvedValue(success({ items: [], total: 0 }));
  mocks.publicTaxonomy.mockResolvedValue(
    success({ muscles: [], equipment: [] }),
  );
});

describe.each(["az", "en"] as const)(
  "unauthenticated sign-in returnTo CTAs (%s)",
  (locale) => {
    const signInText = (locale === "az" ? az : en).Auth.common.goToSignIn;

    it("renders locale-preserving sign-in returnTo links across all protected and semi-public routes", async () => {
      const cases: Array<{
        name: string;
        expectedReturnTo: string;
        render: () => Promise<ReactNode>;
        forbidMyProgramsLink?: boolean;
      }> = [
        {
          name: "/profile",
          expectedReturnTo: `/${locale}/profile`,
          render: () =>
            ProfilePage({
              params: Promise.resolve({ locale }),
              searchParams: Promise.resolve({}),
            }),
        },
        {
          name: "/profile/measurements",
          expectedReturnTo: `/${locale}/profile/measurements`,
          render: () =>
            MeasurementsPage({
              params: Promise.resolve({ locale }),
              searchParams: Promise.resolve({}),
            }),
        },
        {
          name: "/profile/measurements/new",
          expectedReturnTo: `/${locale}/profile/measurements/new`,
          render: () =>
            MeasurementDetailPage({
              params: Promise.resolve({ locale, id: "new" }),
            }),
        },
        {
          name: "/profile/security",
          expectedReturnTo: `/${locale}/profile/security`,
          render: () =>
            ProfileSecurityPage({
              params: Promise.resolve({ locale }),
            }),
        },
        {
          name: "/my-programs",
          expectedReturnTo: `/${locale}/my-programs`,
          render: () => PrivateProgramsPage({ locale }),
        },
        {
          name: "/my-programs/[id]",
          expectedReturnTo: `/${locale}/my-programs/prog-42`,
          render: () => PrivateProgramPage({ locale, id: "prog-42" }),
        },
        {
          name: "/my-workouts",
          expectedReturnTo: `/${locale}/my-workouts`,
          render: () => PrivateHistoryPage({ locale }),
          forbidMyProgramsLink: true,
        },
        {
          name: "/my-workouts/[id]",
          expectedReturnTo: `/${locale}/my-workouts/session-99`,
          render: () => PrivateWorkoutPage({ locale, id: "session-99" }),
          forbidMyProgramsLink: true,
        },
        {
          name: "/admin/exercises",
          expectedReturnTo: `/${locale}/admin/exercises`,
          render: () =>
            AdminExercisesPage({
              params: Promise.resolve({ locale }),
              searchParams: Promise.resolve({}),
            }),
        },
        {
          name: "/admin/exercises/[id]",
          expectedReturnTo: `/${locale}/admin/exercises/new`,
          render: () =>
            AdminExerciseDetailPage({
              params: Promise.resolve({ locale, id: "new" }),
              searchParams: Promise.resolve({}),
            }),
        },
        {
          name: "/admin/programs",
          expectedReturnTo: `/${locale}/admin/programs`,
          render: () => PrivateProgramsPage({ locale, editorial: true }),
        },
        {
          name: "/programs/[slug]",
          expectedReturnTo: `/${locale}/programs/strength-block`,
          render: () =>
            ProgramDetailPage({
              params: Promise.resolve({ locale, slug: "strength-block" }),
            }),
        },
      ];

      for (const entry of cases) {
        const html = renderToStaticMarkup(await entry.render());
        const expectedHref = `/${locale}/sign-in?returnTo=${encodeURIComponent(entry.expectedReturnTo)}`;
        expect(html, entry.name).toContain(`href="${expectedHref}"`);
        expect(html, entry.name).toContain('data-full-document-link="true"');
        expect(html, entry.name).toContain(signInText);
        if (entry.forbidMyProgramsLink) {
          expect(html, entry.name).not.toContain(`/${locale}/my-programs`);
        }
      }
    });
  },
);

describe("admin authorization states (staff MFA vs ordinary forbidden)", () => {
  it("links to /{locale}/profile/security when staff lacks recent MFA, but not for ordinary users", async () => {
    mocks.adminExercises.mockResolvedValue(failure("FORBIDDEN"));
    mocks.programs.mockResolvedValue(failure("FORBIDDEN"));

    mocks.safeCurrentActor.mockResolvedValue({
      ok: true,
      actor: staffActorStaleMfa,
    });
    const staffExercisesHtml = renderToStaticMarkup(
      await AdminExercisesPage({
        params: Promise.resolve({ locale: "az" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(staffExercisesHtml).toContain(az.Catalog.errors.FORBIDDEN);
    expect(staffExercisesHtml).toContain('href="/az/profile/security"');
    expect(staffExercisesHtml).not.toContain("/az/sign-in");

    const staffProgramsHtml = renderToStaticMarkup(
      await PrivateProgramsPage({ locale: "en", editorial: true }),
    );
    expect(staffProgramsHtml).toContain(en.Programs.errors.FORBIDDEN);
    expect(staffProgramsHtml).toContain('data-editorial-mfa="true"');
    expect(staffProgramsHtml).toContain('href="/en/profile/security"');

    mocks.safeCurrentActor.mockResolvedValue({
      ok: true,
      actor: ordinaryActor,
    });
    const userExercisesHtml = renderToStaticMarkup(
      await AdminExercisesPage({
        params: Promise.resolve({ locale: "en" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(userExercisesHtml).toContain(en.Catalog.errors.FORBIDDEN);
    expect(userExercisesHtml).not.toContain("/en/profile/security");
    expect(userExercisesHtml).not.toContain("/en/sign-in");
  });
});

describe("fail-closed DB outage handling across private and public RSC pages", () => {
  it("renders localized DEPENDENCY_UNAVAILABLE alerts without sign-in CTAs when safeCurrentActor fails", async () => {
    mocks.safeCurrentActor.mockResolvedValue({
      ok: false,
      code: "DEPENDENCY_UNAVAILABLE",
    });

    const pages: Array<{
      name: string;
      expectedText: string;
      render: () => Promise<ReactNode>;
    }> = [
      {
        name: "profile",
        expectedText: en.Profile.errors.DEPENDENCY_UNAVAILABLE,
        render: () =>
          ProfilePage({
            params: Promise.resolve({ locale: "en" }),
            searchParams: Promise.resolve({}),
          }),
      },
      {
        name: "profile/measurements",
        expectedText: az.Profile.errors.DEPENDENCY_UNAVAILABLE,
        render: () =>
          MeasurementsPage({
            params: Promise.resolve({ locale: "az" }),
            searchParams: Promise.resolve({}),
          }),
      },
      {
        name: "profile/measurements/[id]",
        expectedText: en.Profile.errors.DEPENDENCY_UNAVAILABLE,
        render: () =>
          MeasurementDetailPage({
            params: Promise.resolve({ locale: "en", id: "new" }),
          }),
      },
      {
        name: "profile/security",
        expectedText: az.Auth.security.unavailable,
        render: () =>
          ProfileSecurityPage({
            params: Promise.resolve({ locale: "az" }),
          }),
      },
      {
        name: "my-programs",
        expectedText: en.Programs.errors.DEPENDENCY_UNAVAILABLE,
        render: () => PrivateProgramsPage({ locale: "en" }),
      },
      {
        name: "my-programs/[id]",
        expectedText: az.Programs.errors.DEPENDENCY_UNAVAILABLE,
        render: () => PrivateProgramPage({ locale: "az", id: "prog-1" }),
      },
      {
        name: "my-workouts",
        expectedText: en.Workouts.errors.dependency,
        render: () => PrivateHistoryPage({ locale: "en" }),
      },
      {
        name: "my-workouts/[id]",
        expectedText: az.Workouts.errors.dependency,
        render: () => PrivateWorkoutPage({ locale: "az", id: "w-1" }),
      },
      {
        name: "admin/exercises",
        expectedText: en.Catalog.errors.DEPENDENCY_UNAVAILABLE,
        render: () =>
          AdminExercisesPage({
            params: Promise.resolve({ locale: "en" }),
            searchParams: Promise.resolve({}),
          }),
      },
      {
        name: "admin/exercises/[id]",
        expectedText: az.Catalog.errors.DEPENDENCY_UNAVAILABLE,
        render: () =>
          AdminExerciseDetailPage({
            params: Promise.resolve({ locale: "az", id: "new" }),
            searchParams: Promise.resolve({}),
          }),
      },
      {
        name: "programs/[slug] actor lookup",
        expectedText: en.Programs.errors.DEPENDENCY_UNAVAILABLE,
        render: () =>
          ProgramDetailPage({
            params: Promise.resolve({ locale: "en", slug: "strength-block" }),
          }),
      },
    ];

    for (const page of pages) {
      const html = renderToStaticMarkup(await page.render());
      expect(html, page.name).toContain('role="alert"');
      expect(html, page.name).toContain(page.expectedText);
      expect(html, page.name).not.toContain("/sign-in");
      expect(html, page.name).not.toContain("data-program-actions");
    }

    expect(mocks.getProfile).not.toHaveBeenCalled();
    expect(mocks.getHistory).not.toHaveBeenCalled();
    expect(mocks.getAccountSecurityState).not.toHaveBeenCalled();
    expect(mocks.programs).not.toHaveBeenCalled();
    expect(mocks.readWorkoutHistory).not.toHaveBeenCalled();
    expect(mocks.adminExercises).not.toHaveBeenCalled();
  });

  it("renders localized unavailable banners on public catalog pages and keeps NOT_FOUND distinct", async () => {
    mocks.publicExercises.mockResolvedValue(failure("DEPENDENCY_UNAVAILABLE"));
    const exercisesHtml = renderToStaticMarkup(
      await ExerciseLibraryPage({
        params: Promise.resolve({ locale: "az" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(exercisesHtml).toContain('role="alert"');
    expect(exercisesHtml).toContain(az.Catalog.errors.DEPENDENCY_UNAVAILABLE);

    mocks.publicExercise.mockResolvedValue(failure("DEPENDENCY_UNAVAILABLE"));
    const exerciseMeta = await generateExerciseMetadata({
      params: Promise.resolve({ locale: "en", slug: "back-squat" }),
    });
    expect(exerciseMeta.robots).toEqual({ index: false, follow: false });
    const exerciseDetailHtml = renderToStaticMarkup(
      await ExerciseDetailPage({
        params: Promise.resolve({ locale: "en", slug: "back-squat" }),
      }),
    );
    expect(exerciseDetailHtml).toContain(
      en.Catalog.errors.DEPENDENCY_UNAVAILABLE,
    );
    expect(mocks.notFound).not.toHaveBeenCalled();

    mocks.publicExercise.mockResolvedValue(failure("NOT_FOUND"));
    await expect(
      ExerciseDetailPage({
        params: Promise.resolve({ locale: "en", slug: "missing" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);

    mocks.notFound.mockClear();
    mocks.publicPrograms.mockResolvedValue(failure("DEPENDENCY_UNAVAILABLE"));
    const programsHtml = renderToStaticMarkup(
      await ProgramsLibraryPage({
        params: Promise.resolve({ locale: "en" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(programsHtml).toContain('role="alert"');
    expect(programsHtml).toContain(en.Programs.errors.DEPENDENCY_UNAVAILABLE);

    mocks.publicProgram.mockResolvedValue(failure("DEPENDENCY_UNAVAILABLE"));
    const programMeta = await generateProgramMetadata({
      params: Promise.resolve({ locale: "az", slug: "strength-block" }),
    });
    expect(programMeta.robots).toEqual({ index: false, follow: false });
    const programDetailHtml = renderToStaticMarkup(
      await ProgramDetailPage({
        params: Promise.resolve({ locale: "az", slug: "strength-block" }),
      }),
    );
    expect(programDetailHtml).toContain(
      az.Programs.errors.DEPENDENCY_UNAVAILABLE,
    );
    expect(mocks.notFound).not.toHaveBeenCalled();

    mocks.publicProgram.mockResolvedValue(failure("NOT_FOUND"));
    await expect(
      ProgramDetailPage({
        params: Promise.resolve({ locale: "az", slug: "missing" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });
});
