import { getLocale, getTranslations } from "next-intl/server";
import {
  FloatingNav,
  type FloatingNavSection,
} from "@/components/app-shell/floating-nav";
import { LiquidGlassFilter } from "@/components/app-shell/liquid-glass-filter";
import { PrivateBoundary } from "@/components/private-boundary";
import { resolveLocale, type Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

export type AppShellChrome = "full" | "minimal";
export type AppShellNavSection = FloatingNavSection;

const maxWidthClass = {
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
} as const;

function sanitizeFooterPath(path: string): string {
  const withoutQuery = (path.split(/[?#]/)[0] ?? "/").trim();
  if (!withoutQuery || withoutQuery === "/") return "";
  return withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
}

export async function AppShell({
  children,
  locale: explicitLocale,
  path = "/",
  activeNav,
  context,
  chrome = "full",
  maxWidth = "6xl",
  fullBleed = false,
  subNav,
}: {
  children: React.ReactNode;
  locale?: Locale;
  path?: string;
  activeNav?: AppShellNavSection;
  context?: string;
  chrome?: AppShellChrome;
  maxWidth?: keyof typeof maxWidthClass;
  fullBleed?: boolean;
  subNav?: React.ReactNode;
}) {
  const locale = explicitLocale ?? resolveLocale(await getLocale());
  const t = await getTranslations("AppShell");
  const safePath = sanitizeFooterPath(path);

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
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      {chrome === "full" && (
        <>
          <LiquidGlassFilter />
          <FloatingNav
            locale={locale}
            path={path}
            {...(activeNav ? { activeNav } : {})}
            labels={{
              brand: t("brand"),
              primaryNavigation: t("primaryNavigation"),
              mobileNavigation: t("mobileNavigation"),
              languageSwitch: t("languageSwitch"),
              exercises: t("nav.exercises"),
              programs: t("nav.programs"),
              myPrograms: t("nav.myPrograms"),
              workouts: t("nav.workouts"),
              profile: t("nav.profile"),
              editorial: t("nav.editorial"),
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
                  ? "pt-6 pb-28 sm:pt-8 md:pt-24 md:pb-14"
                  : "py-6 sm:py-8",
              ),
        )}
      >
        {context ? (
          <PrivateBoundary
            key={context}
            context={context}
            loadingLabel={t("loadingPrivate")}
          >
            {mainBody}
          </PrivateBoundary>
        ) : (
          mainBody
        )}
      </main>

      {chrome === "full" && (
        <footer className="border-t border-border bg-background/80 pb-24 md:pb-0">
          <div
            className={cn(
              "mx-auto flex w-full flex-col gap-5 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8",
              maxWidthClass[maxWidth],
            )}
          >
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`/${locale}`}
                data-full-document-link="true"
                className="font-display font-bold tracking-[-0.03em] text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
              >
                {t("brand")}
              </a>
              <span aria-hidden="true" className="text-border-strong">
                /
              </span>
              <p className="text-xs text-muted-foreground">{t("tagline")}</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <a
                href={`/${locale}/exercises`}
                data-full-document-link="true"
                className="inline-flex min-h-9 items-center transition-colors duration-(--motion-fast) hover:text-foreground"
              >
                {t("nav.exercises")}
              </a>
              <a
                href={`/${locale}/programs`}
                data-full-document-link="true"
                className="inline-flex min-h-9 items-center transition-colors duration-(--motion-fast) hover:text-foreground"
              >
                {t("nav.programs")}
              </a>
              <a
                href={`/${locale}/sign-in`}
                data-full-document-link="true"
                className="inline-flex min-h-9 items-center transition-colors duration-(--motion-fast) hover:text-foreground"
              >
                {t("signIn")}
              </a>
              <span aria-hidden="true" className="text-border-strong">
                ·
              </span>
              <a
                href={`/az${safePath}`}
                lang="az"
                hrefLang="az"
                data-full-document-link="true"
                className={cn(
                  "inline-flex min-h-9 items-center font-mono transition-colors duration-(--motion-fast)",
                  locale === "az"
                    ? "font-semibold text-foreground"
                    : "hover:text-foreground",
                )}
              >
                {t("azShort")}
              </a>
              <a
                href={`/en${safePath}`}
                lang="en"
                hrefLang="en"
                data-full-document-link="true"
                className={cn(
                  "inline-flex min-h-9 items-center font-mono transition-colors duration-(--motion-fast)",
                  locale === "en"
                    ? "font-semibold text-foreground"
                    : "hover:text-foreground",
                )}
              >
                {t("enShort")}
              </a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
