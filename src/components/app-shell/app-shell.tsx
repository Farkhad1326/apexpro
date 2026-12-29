import { getLocale, getTranslations } from "next-intl/server";
import {
  FloatingNav,
  type FloatingNavSection,
  type FloatingNavVariant,
} from "@/components/app-shell/floating-nav";
import { SiteFooter } from "@/components/app-shell/footer";
import { LiquidGlassFilter } from "@/components/app-shell/liquid-glass-filter";
import { PrivateBoundary } from "@/components/private-boundary";
import { resolveLocale, type Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

export type AppShellChrome = "full" | "minimal";
export type AppShellNavSection = FloatingNavSection;
export type AppShellNavVariant = FloatingNavVariant;

const maxWidthClass = {
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
} as const;

export async function AppShell({
  children,
  locale: explicitLocale,
  path = "/",
  activeNav,
  navVariant = "workspace",
  context,
  privateContext,
  chrome = "full",
  maxWidth = "6xl",
  fullBleed = false,
  subNav,
}: {
  children: React.ReactNode;
  locale?: Locale;
  path?: string;
  activeNav?: AppShellNavSection;
  navVariant?: AppShellNavVariant;
  context?: string;
  privateContext?: string;
  chrome?: AppShellChrome;
  maxWidth?: keyof typeof maxWidthClass;
  fullBleed?: boolean;
  subNav?: React.ReactNode;
}) {
  const locale = explicitLocale ?? resolveLocale(await getLocale());
  const t = await getTranslations("AppShell");
  const resolvedContext = context ?? privateContext;

  const mainBody = (
    <>
      {subNav}
      {children}
    </>
  );

  return (
    <div
      data-slot="app-shell"
      data-chrome={chrome}
      data-nav-variant={navVariant}
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      {chrome === "full" && (
        <>
          <LiquidGlassFilter />
          <FloatingNav
            locale={locale}
            path={path}
            navVariant={navVariant}
            {...(activeNav ? { activeNav } : {})}
            labels={{
              brand: t("brand"),
              primaryNavigation: t("primaryNavigation"),
              mobileNavigation: t("mobileNavigation"),
              languageSwitch: t("languageSwitch"),
              exercises: t("nav.exercises"),
              programs: t("nav.programs"),
              liveCockpit: t("nav.liveCockpit"),
              builder: t("nav.builder"),
              myPrograms: t("nav.myPrograms"),
              workouts: t("nav.workouts"),
              profile: t("nav.profile"),
              editorial: t("nav.editorial"),
              mobileHome: t("mobileNav.home"),
              mobileExercises: t("mobileNav.exercises"),
              mobilePrograms: t("mobileNav.programs"),
              mobileMyPrograms: t("mobileNav.myPrograms"),
              mobileWorkouts: t("mobileNav.workouts"),
              mobileProfile: t("mobileNav.profile"),
              signIn: t("signIn"),
              azShort: t("azShort"),
              enShort: t("enShort"),
              azLabel: t("azLabel"),
              enLabel: t("enLabel"),
            }}
          />
        </>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          fullBleed
            ? cn("w-full flex-1", chrome === "minimal" && "pb-24 md:pb-0")
            : cn(
                "mx-auto w-full flex-1 px-4 sm:px-8",
                maxWidthClass[maxWidth],
                chrome === "full"
                  ? "pt-20 pb-28 sm:pt-22 md:pt-24 md:pb-14"
                  : "py-6 sm:py-8",
              ),
        )}
      >
        {resolvedContext ? (
          <PrivateBoundary
            key={resolvedContext}
            context={resolvedContext}
            loadingLabel={t("loadingPrivate")}
          >
            {mainBody}
          </PrivateBoundary>
        ) : (
          mainBody
        )}
      </main>

      {chrome === "full" && (
        <SiteFooter
          locale={locale}
          path={path}
          navVariant={navVariant}
          labels={{
            brand: t("brand"),
            statement: t("footer.statement"),
            chassisStamp: t("footer.chassisStamp"),
            navigationLabel: t("footer.navigationLabel"),
            languageSwitch: t("languageSwitch"),
            azShort: t("azShort"),
            enShort: t("enShort"),
            copyright: t("footer.copyright"),
            backToTop: t("footer.backToTop"),
            columns: {
              platform: t("footer.columns.platform"),
              workspace: t("footer.columns.workspace"),
              index: t("footer.columns.index"),
            },
            links: {
              exerciseAtlas: t("footer.links.exerciseAtlas"),
              programs: t("footer.links.programs"),
              routineBuilder: t("footer.links.routineBuilder"),
              workouts: t("footer.links.workouts"),
              profile: t("footer.links.profile"),
              signIn: t("footer.links.signIn"),
              systemAccess: t("footer.links.systemAccess"),
              specifications: t("footer.links.specifications"),
              loadTheBar: t("footer.links.loadTheBar"),
            },
          }}
        />
      )}
    </div>
  );
}
