"use client";

import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import {
  Activity,
  Dumbbell,
  FolderKanban,
  Layers,
  Shield,
  User,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

export type FloatingNavLabels = {
  brand: string;
  primaryNavigation: string;
  mobileNavigation: string;
  languageSwitch: string;
  exercises: string;
  programs: string;
  myPrograms: string;
  workouts: string;
  profile: string;
  editorial: string;
  mobileExercises: string;
  mobilePrograms: string;
  mobileMyPrograms: string;
  mobileWorkouts: string;
  mobileProfile: string;
  signIn: string;
  azShort: string;
  enShort: string;
  azLabel: string;
  enLabel: string;
};

export type FloatingNavSection =
  | "home"
  | "exercises"
  | "programs"
  | "my-programs"
  | "my-workouts"
  | "profile"
  | "admin";

type NavIconName =
  "dumbbell" | "layers" | "folder" | "activity" | "user" | "shield";

type NavItem = {
  id: Exclude<FloatingNavSection, "home">;
  href: string;
  label: string;
  mobileLabel: string;
  icon: NavIconName;
};

function NavIcon({
  name,
  className,
}: {
  name: NavIconName;
  className?: string;
}) {
  switch (name) {
    case "dumbbell":
      return <Dumbbell className={className} aria-hidden="true" />;
    case "layers":
      return <Layers className={className} aria-hidden="true" />;
    case "folder":
      return <FolderKanban className={className} aria-hidden="true" />;
    case "activity":
      return <Activity className={className} aria-hidden="true" />;
    case "user":
      return <User className={className} aria-hidden="true" />;
    case "shield":
      return <Shield className={className} aria-hidden="true" />;
  }
}

function sanitizeShellPath(path: string): string {
  const withoutQuery = (path.split(/[?#]/)[0] ?? "/").trim();
  if (!withoutQuery || withoutQuery === "/") return "";
  return withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
}

function isRouteActive(
  cleanPath: string,
  item: Pick<NavItem, "id" | "href">,
  activeNav?: FloatingNavSection,
): boolean {
  if (activeNav) return activeNav === item.id;
  if (!cleanPath) return false;
  return cleanPath === item.href || cleanPath.startsWith(`${item.href}/`);
}

export function FloatingNav({
  locale,
  path,
  activeNav,
  labels,
}: {
  locale: Locale;
  path: string;
  activeNav?: FloatingNavSection;
  labels: FloatingNavLabels;
}) {
  const prefersReducedMotion = useReducedMotion();
  const safePath = sanitizeShellPath(path);
  const homeActive = activeNav ? activeNav === "home" : safePath === "";
  const dropletTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, bounce: 0, duration: 0.35 };

  const primaryItems: readonly NavItem[] = [
    {
      id: "exercises",
      href: "/exercises",
      label: labels.exercises,
      mobileLabel: labels.mobileExercises,
      icon: "dumbbell",
    },
    {
      id: "programs",
      href: "/programs",
      label: labels.programs,
      mobileLabel: labels.mobilePrograms,
      icon: "layers",
    },
    {
      id: "my-programs",
      href: "/my-programs",
      label: labels.myPrograms,
      mobileLabel: labels.mobileMyPrograms,
      icon: "folder",
    },
    {
      id: "my-workouts",
      href: "/my-workouts",
      label: labels.workouts,
      mobileLabel: labels.mobileWorkouts,
      icon: "activity",
    },
    {
      id: "profile",
      href: "/profile",
      label: labels.profile,
      mobileLabel: labels.mobileProfile,
      icon: "user",
    },
  ];

  const desktopItems: readonly NavItem[] = safePath.startsWith("/admin/")
    ? [
        ...primaryItems,
        {
          id: "admin",
          href: safePath.startsWith("/admin/exercises")
            ? "/admin/exercises"
            : "/admin/programs",
          label: labels.editorial,
          mobileLabel: labels.editorial,
          icon: "shield",
        },
      ]
    : primaryItems;

  return (
    <MotionConfig reducedMotion="user">
      <header data-slot="app-header">
        {/* Desktop Top Floating Liquid Glass Capsule Navbar (md+) */}
        <div className="pointer-events-none fixed inset-x-0 top-4 z-40 hidden justify-center px-4 md:flex">
          <div className="liquid-glass-capsule pointer-events-auto flex max-w-full items-center gap-1">
            <a
              href={`/${locale}`}
              aria-current={homeActive ? "page" : undefined}
              data-full-document-link="true"
              className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-bold tracking-[-0.03em] text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
            >
              <span className="font-display">{labels.brand}</span>
              <span className="rounded-full border border-primary/35 bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold tracking-[0.1em] text-primary">
                v2
              </span>
            </a>

            <nav
              aria-label={labels.primaryNavigation}
              className="flex items-center gap-0.5"
            >
              {desktopItems.map((item) => {
                const active = isRouteActive(safePath, item, activeNav);
                return (
                  <a
                    key={item.id}
                    href={`/${locale}${item.href}`}
                    data-full-document-link="true"
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative z-10 inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors duration-(--motion-fast) lg:px-3.5 lg:text-sm",
                      active
                        ? "font-semibold text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="apex-nav-droplet"
                        aria-hidden="true"
                        className="liquid-glass-droplet absolute inset-0 -z-10"
                        transition={dropletTransition}
                      />
                    )}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-primary"
                      />
                    )}
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>

            <span
              aria-hidden="true"
              className="mx-1 h-5 w-px shrink-0 bg-white/12"
            />

            <div
              role="group"
              aria-label={labels.languageSwitch}
              className="inline-flex shrink-0 items-center rounded-full border border-white/12 bg-black/30 p-0.5"
            >
              <a
                href={`/az${safePath}`}
                lang="az"
                hrefLang="az"
                aria-label={labels.azLabel}
                aria-current={locale === "az" ? "page" : undefined}
                data-full-document-link="true"
                className={cn(
                  "inline-flex min-h-8 min-w-8 items-center justify-center rounded-full px-2.5 font-mono text-xs transition-colors duration-(--motion-fast)",
                  locale === "az"
                    ? "bg-white/14 font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {labels.azShort}
              </a>
              <a
                href={`/en${safePath}`}
                lang="en"
                hrefLang="en"
                aria-label={labels.enLabel}
                aria-current={locale === "en" ? "page" : undefined}
                data-full-document-link="true"
                className={cn(
                  "inline-flex min-h-8 min-w-8 items-center justify-center rounded-full px-2.5 font-mono text-xs transition-colors duration-(--motion-fast)",
                  locale === "en"
                    ? "bg-white/14 font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {labels.enShort}
              </a>
            </div>

            <a
              href={`/${locale}/sign-in`}
              data-full-document-link="true"
              className="ml-0.5 inline-flex min-h-10 shrink-0 items-center rounded-full border border-white/14 bg-white/[0.06] px-3.5 text-xs font-semibold whitespace-nowrap text-foreground transition-colors duration-(--motion-fast) hover:border-primary/50 hover:text-primary lg:text-sm"
            >
              {labels.signIn}
            </a>
          </div>
        </div>

        {/* Mobile Compact Brand & Locale Header (< md) */}
        <div className="liquid-glass-mobile-bar sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border px-4 py-2 md:hidden">
          <a
            href={`/${locale}`}
            aria-current={homeActive ? "page" : undefined}
            data-full-document-link="true"
            className="inline-flex min-h-11 items-center gap-2 text-base font-bold tracking-[-0.03em] text-foreground"
          >
            <span className="font-display">{labels.brand}</span>
            <span className="rounded-full border border-primary/35 bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold tracking-[0.1em] text-primary">
              v2
            </span>
          </a>

          <div className="flex items-center gap-1.5">
            <div
              role="group"
              aria-label={labels.languageSwitch}
              className="inline-flex items-center rounded-full border border-border-strong bg-surface p-0.5"
            >
              <a
                href={`/az${safePath}`}
                lang="az"
                hrefLang="az"
                aria-label={labels.azLabel}
                aria-current={locale === "az" ? "page" : undefined}
                data-full-document-link="true"
                className={cn(
                  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 font-mono text-xs transition-colors duration-(--motion-fast)",
                  locale === "az"
                    ? "bg-surface-raised font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {labels.azShort}
              </a>
              <a
                href={`/en${safePath}`}
                lang="en"
                hrefLang="en"
                aria-label={labels.enLabel}
                aria-current={locale === "en" ? "page" : undefined}
                data-full-document-link="true"
                className={cn(
                  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 font-mono text-xs transition-colors duration-(--motion-fast)",
                  locale === "en"
                    ? "bg-surface-raised font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {labels.enShort}
              </a>
            </div>
            <a
              href={`/${locale}/sign-in`}
              data-full-document-link="true"
              className="inline-flex min-h-11 items-center rounded-full border border-border-strong bg-surface-raised px-3 text-xs font-semibold whitespace-nowrap text-foreground"
            >
              {labels.signIn}
            </a>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Floating Liquid Glass Thumb Dock (< md) */}
      <div
        className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 md:hidden"
        style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}
      >
        <nav
          aria-label={labels.mobileNavigation}
          className="liquid-glass-capsule pointer-events-auto grid w-full max-w-md grid-cols-5 items-center gap-0.5"
        >
          {primaryItems.map((item) => {
            const active = isRouteActive(safePath, item, activeNav);
            return (
              <a
                key={item.id}
                href={`/${locale}${item.href}`}
                data-full-document-link="true"
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative z-10 flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-full px-1 py-1.5 text-[11px] leading-none font-medium transition-colors duration-(--motion-fast)",
                  active
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="apex-mobile-nav-droplet"
                    aria-hidden="true"
                    className="liquid-glass-droplet absolute inset-0 -z-10"
                    transition={dropletTransition}
                  />
                )}
                <span className="relative flex items-center justify-center">
                  <NavIcon
                    name={item.icon}
                    className={cn("size-4", active && "text-primary")}
                  />
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-2 size-1.5 rounded-full bg-primary"
                    />
                  )}
                </span>
                <span className="max-w-full truncate">{item.mobileLabel}</span>
              </a>
            );
          })}
        </nav>
      </div>
    </MotionConfig>
  );
}
