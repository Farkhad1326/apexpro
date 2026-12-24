"use client";

import { useState, type FocusEvent } from "react";
import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import {
  Activity,
  Blocks,
  Dumbbell,
  Home,
  Layers,
  Shield,
  User,
} from "lucide-react";
import { LiquidGlassSurface } from "@/components/app-shell/liquid-glass-filter";
import {
  AUTH_SIGN_IN_ROUTE,
  getDesktopNavItems,
  isNavItemActive,
  MOBILE_DOCK_ITEMS,
  resolveActiveNavId,
  resolveLocalizedHref,
  sanitizeShellPath,
  type FloatingNavLabels,
  type FloatingNavSection,
  type FloatingNavVariant,
  type NavIconName,
} from "@/components/app-shell/nav-config";
import type { Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

export type {
  FloatingNavLabels,
  FloatingNavSection,
  FloatingNavVariant,
} from "@/components/app-shell/nav-config";

const SUPPORTED_LOCALES: readonly Locale[] = ["az", "en"];

function NavIcon({
  name,
  className,
}: {
  name: NavIconName;
  className?: string;
}) {
  switch (name) {
    case "home":
      return (
        <Home className={className} strokeWidth={1.65} aria-hidden="true" />
      );
    case "dumbbell":
      return (
        <Dumbbell className={className} strokeWidth={1.65} aria-hidden="true" />
      );
    case "layers":
      return (
        <Layers className={className} strokeWidth={1.65} aria-hidden="true" />
      );
    case "blocks":
      return (
        <Blocks className={className} strokeWidth={1.65} aria-hidden="true" />
      );
    case "activity":
      return (
        <Activity className={className} strokeWidth={1.65} aria-hidden="true" />
      );
    case "user":
      return (
        <User className={className} strokeWidth={1.65} aria-hidden="true" />
      );
    case "shield":
      return (
        <Shield className={className} strokeWidth={1.65} aria-hidden="true" />
      );
  }
}

export function FloatingNav({
  locale,
  path,
  activeNav,
  navVariant = "workspace",
  labels,
}: {
  locale: Locale;
  path: string;
  activeNav?: FloatingNavSection;
  navVariant?: FloatingNavVariant;
  labels: FloatingNavLabels;
}) {
  const prefersReducedMotion = useReducedMotion();
  const safePath = sanitizeShellPath(path);
  const homeActive = activeNav ? activeNav === "home" : safePath === "";

  const desktopItems = getDesktopNavItems(safePath);
  const activeDesktopId = resolveActiveNavId(safePath, desktopItems, activeNav);
  const activeMobileId = resolveActiveNavId(
    safePath,
    MOBILE_DOCK_ITEMS,
    activeNav,
  );

  const [hoveredNavId, setHoveredNavId] = useState<FloatingNavSection | null>(
    null,
  );
  const [focusedNavId, setFocusedNavId] = useState<FloatingNavSection | null>(
    null,
  );
  const [hoveredLocale, setHoveredLocale] = useState<Locale | null>(null);
  const [focusedLocale, setFocusedLocale] = useState<Locale | null>(null);
  const [focusedMobileId, setFocusedMobileId] =
    useState<FloatingNavSection | null>(null);

  const desktopLensId = hoveredNavId ?? focusedNavId ?? activeDesktopId;
  const localeLens = hoveredLocale ?? focusedLocale ?? locale;
  const mobileLensId = focusedMobileId ?? activeMobileId;

  const springLensTransition = prefersReducedMotion
    ? { duration: 0 }
    : {
        type: "spring" as const,
        stiffness: 420,
        damping: 32,
        mass: 0.75,
      };

  const handleDesktopNavBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setFocusedNavId(null);
    }
  };

  const handleLocaleGroupBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setFocusedLocale(null);
    }
  };

  const handleMobileDockBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setFocusedMobileId(null);
    }
  };

  const homeHref = resolveLocalizedHref(locale, "");
  const signInHref = resolveLocalizedHref(locale, AUTH_SIGN_IN_ROUTE.href);

  return (
    <MotionConfig reducedMotion="user">
      <header data-slot="app-header" data-nav-variant={navVariant}>
        {/* Desktop Split 3-Island Floating Liquid Glass Navbar (md+) */}
        <div
          data-slot="desktop-floating-islands"
          className="pointer-events-none fixed inset-x-0 top-4 z-40 hidden justify-center px-4 md:flex"
        >
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3">
            {/* Left Island: Brand Pill */}
            <LiquidGlassSurface
              islandId="brand"
              className="pointer-events-auto flex shrink-0 items-center p-1"
            >
              <a
                href={homeHref}
                aria-current={homeActive ? "page" : undefined}
                data-full-document-link="true"
                className="relative z-10 inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-bold tracking-[-0.03em] text-foreground transition-[color,transform] duration-(--motion-fast) hover:text-primary active:scale-[0.97]"
              >
                <span className="font-display">{labels.brand}</span>
                {homeActive && (
                  <span
                    aria-hidden="true"
                    data-slot="home-active-dot"
                    className="size-[5px] shrink-0 rounded-full bg-primary shadow-[0_0_8px_color-mix(in_srgb,var(--brand)_65%,transparent)]"
                  />
                )}
              </a>
            </LiquidGlassSurface>

            {/* Center Island: 5-Pillar Ecosystem Pill + Floating Spring Liquid Lens */}
            <LiquidGlassSurface
              as="nav"
              islandId="ecosystem"
              ariaLabel={labels.primaryNavigation}
              className="pointer-events-auto flex items-center gap-0.5 p-1.5"
              onMouseLeave={() => setHoveredNavId(null)}
              onBlur={handleDesktopNavBlur}
            >
              {desktopItems.map((item) => {
                const active = isNavItemActive(safePath, item, activeNav);
                const lensHere = desktopLensId === item.id;
                const resolvedHref = resolveLocalizedHref(locale, item.href);

                return (
                  <a
                    key={item.id}
                    href={resolvedHref}
                    data-full-document-link="true"
                    data-private-route={item.isPrivate ? "true" : undefined}
                    aria-current={active ? "page" : undefined}
                    onMouseEnter={() => setHoveredNavId(item.id)}
                    onFocus={() => setFocusedNavId(item.id)}
                    className={cn(
                      "relative z-10 inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium whitespace-nowrap transition-[color,transform] duration-(--motion-fast) active:scale-[0.97] lg:px-4 lg:text-sm",
                      active
                        ? "font-semibold text-foreground"
                        : lensHere
                          ? "text-foreground"
                          : "text-foreground/82 hover:text-foreground",
                    )}
                  >
                    {lensHere && (
                      <motion.span
                        layoutId="apex-nav-liquid-lens"
                        aria-hidden="true"
                        data-slot="liquid-lens"
                        className="liquid-glass-droplet pointer-events-none absolute inset-0 -z-10"
                        transition={springLensTransition}
                      />
                    )}
                    {active && (
                      <span
                        aria-hidden="true"
                        data-slot="active-route-dot"
                        className="size-[5px] shrink-0 rounded-full bg-primary shadow-[0_0_8px_color-mix(in_srgb,var(--brand)_65%,transparent)]"
                      />
                    )}
                    <span>{labels[item.labelKey]}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1.5 left-1/2 h-[2px] w-4 -translate-x-1/2 rounded-full bg-primary/90"
                      />
                    )}
                  </a>
                );
              })}
            </LiquidGlassSurface>

            {/* Right Island: Locale Switcher + Kinetic Lime Sign-in CTA */}
            <LiquidGlassSurface
              islandId="actions"
              className="pointer-events-auto flex shrink-0 items-center gap-1.5 p-1"
            >
              <div
                role="group"
                aria-label={labels.languageSwitch}
                onMouseLeave={() => setHoveredLocale(null)}
                onBlur={handleLocaleGroupBlur}
                className="relative z-10 inline-flex shrink-0 items-center gap-0.5 rounded-full bg-black/25 p-0.5"
              >
                {SUPPORTED_LOCALES.map((entry) => {
                  const isCurrent = locale === entry;
                  const lensHere = localeLens === entry;
                  const ariaLabel =
                    entry === "az" ? labels.azLabel : labels.enLabel;
                  const shortText =
                    entry === "az" ? labels.azShort : labels.enShort;

                  return (
                    <a
                      key={entry}
                      href={`/${entry}${safePath}`}
                      lang={entry}
                      hrefLang={entry}
                      aria-label={ariaLabel}
                      aria-current={isCurrent ? "page" : undefined}
                      data-full-document-link="true"
                      onMouseEnter={() => setHoveredLocale(entry)}
                      onFocus={() => setFocusedLocale(entry)}
                      className={cn(
                        "relative z-10 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-2.5 font-mono text-xs transition-[color,transform] duration-(--motion-fast) active:scale-[0.96]",
                        isCurrent
                          ? "font-semibold text-foreground"
                          : "text-foreground/75 hover:text-foreground",
                      )}
                    >
                      {lensHere && (
                        <motion.span
                          layoutId="apex-locale-liquid-lens"
                          aria-hidden="true"
                          className="liquid-glass-droplet pointer-events-none absolute inset-0.5 -z-10"
                          transition={springLensTransition}
                        />
                      )}
                      <span>{shortText}</span>
                    </a>
                  );
                })}
              </div>

              <a
                href={signInHref}
                data-full-document-link="true"
                data-private-route="true"
                className="relative z-10 inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary px-4 text-[13px] font-semibold whitespace-nowrap text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_14px_color-mix(in_srgb,var(--brand)_26%,transparent)] transition-[filter,transform] duration-(--motion-fast) hover:brightness-105 active:scale-[0.97] lg:px-5 lg:text-sm"
              >
                {labels.signIn}
              </a>
            </LiquidGlassSurface>
          </div>
        </div>

        {/* Mobile Floating Top Liquid Glass Header (< md) */}
        <div
          data-slot="mobile-floating-header"
          className="liquid-glass-mobile-bar pointer-events-none fixed inset-x-0 top-3 z-40 flex items-center justify-between gap-2 px-3 md:hidden"
        >
          <LiquidGlassSurface
            islandId="mobile-brand"
            className="pointer-events-auto flex shrink-0 items-center p-1"
          >
            <a
              href={homeHref}
              aria-current={homeActive ? "page" : undefined}
              data-full-document-link="true"
              className="relative z-10 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-bold tracking-[-0.03em] text-foreground transition-[color,transform] duration-(--motion-fast) active:scale-[0.97]"
            >
              <span className="font-display">{labels.brand}</span>
              {homeActive && (
                <span
                  aria-hidden="true"
                  className="size-[5px] shrink-0 rounded-full bg-primary"
                />
              )}
            </a>
          </LiquidGlassSurface>

          <LiquidGlassSurface
            islandId="mobile-actions"
            className="pointer-events-auto flex shrink-0 items-center gap-1 p-1"
          >
            <div
              role="group"
              aria-label={labels.languageSwitch}
              className="relative z-10 inline-flex items-center rounded-full bg-black/25 p-0.5"
            >
              {SUPPORTED_LOCALES.map((entry) => {
                const isCurrent = locale === entry;
                const ariaLabel =
                  entry === "az" ? labels.azLabel : labels.enLabel;
                const shortText =
                  entry === "az" ? labels.azShort : labels.enShort;

                return (
                  <a
                    key={entry}
                    href={`/${entry}${safePath}`}
                    lang={entry}
                    hrefLang={entry}
                    aria-label={ariaLabel}
                    aria-current={isCurrent ? "page" : undefined}
                    data-full-document-link="true"
                    className={cn(
                      "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-2 font-mono text-xs transition-[background-color,color,transform] duration-(--motion-fast) active:scale-[0.96]",
                      isCurrent
                        ? "liquid-glass-droplet font-semibold text-foreground"
                        : "text-foreground/75 hover:text-foreground",
                    )}
                  >
                    {shortText}
                  </a>
                );
              })}
            </div>

            <a
              href={signInHref}
              data-full-document-link="true"
              data-private-route="true"
              className="relative z-10 inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary px-3.5 text-xs font-semibold whitespace-nowrap text-primary-foreground transition-[filter,transform] duration-(--motion-fast) hover:brightness-105 active:scale-[0.97]"
            >
              {labels.signIn}
            </a>
          </LiquidGlassSurface>
        </div>
      </header>

      {/* Mobile Bottom Floating Liquid Glass Thumb Dock (< md) */}
      <div
        data-slot="mobile-thumb-dock"
        className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 md:hidden"
        style={{ bottom: "max(12px, env(safe-area-inset-bottom))" }}
      >
        <LiquidGlassSurface
          as="nav"
          islandId="mobile-dock"
          ariaLabel={labels.mobileNavigation}
          className="pointer-events-auto grid w-full max-w-md grid-cols-5 items-center gap-0.5 p-1.5"
          onBlur={handleMobileDockBlur}
        >
          {MOBILE_DOCK_ITEMS.map((item) => {
            const active = isNavItemActive(safePath, item, activeNav);
            const lensHere = mobileLensId === item.id;
            const resolvedHref = resolveLocalizedHref(locale, item.href);

            return (
              <a
                key={item.id}
                href={resolvedHref}
                data-full-document-link="true"
                data-private-route={item.isPrivate ? "true" : undefined}
                aria-current={active ? "page" : undefined}
                onFocus={() => setFocusedMobileId(item.id)}
                className={cn(
                  "relative z-10 flex min-h-12 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-full px-1 py-1.5 text-[11px] leading-none font-medium transition-[color,transform] duration-(--motion-fast) active:scale-[0.96]",
                  active
                    ? "font-semibold text-foreground"
                    : "text-foreground/75 hover:text-foreground",
                )}
              >
                {lensHere && (
                  <motion.span
                    layoutId="apex-mobile-nav-droplet"
                    aria-hidden="true"
                    data-slot="mobile-liquid-lens"
                    className="liquid-glass-droplet pointer-events-none absolute inset-0 -z-10"
                    transition={springLensTransition}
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
                      className="absolute -top-0.5 -right-2 size-[5px] rounded-full bg-primary"
                    />
                  )}
                </span>
                <span className="max-w-full truncate">
                  {labels[item.mobileLabelKey]}
                </span>
              </a>
            );
          })}
        </LiquidGlassSurface>
      </div>
    </MotionConfig>
  );
}
