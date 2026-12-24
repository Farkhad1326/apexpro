import type { Locale } from "@/i18n/locales";

export type FloatingNavVariant = "public" | "workspace";

export type FloatingNavSection =
  | "home"
  | "exercises"
  | "programs"
  | "my-programs"
  | "my-workouts"
  | "profile"
  | "admin";

export type NavIconName =
  "home" | "dumbbell" | "layers" | "blocks" | "activity" | "user" | "shield";

export type FloatingNavLabels = {
  brand: string;
  primaryNavigation: string;
  mobileNavigation: string;
  languageSwitch: string;
  exercises: string;
  programs: string;
  liveCockpit: string;
  builder: string;
  myPrograms: string;
  workouts: string;
  profile: string;
  editorial: string;
  mobileHome: string;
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

export type NavRouteConfig = {
  id: FloatingNavSection;
  href: string;
  labelKey: keyof FloatingNavLabels;
  mobileLabelKey: keyof FloatingNavLabels;
  icon: NavIconName;
  isPrivate: boolean;
  fullDocument: true;
  matchPrefixes?: readonly string[];
};

/**
 * Primary desktop ecosystem navigation (5 live APEXPRO v2 pillars).
 * Future ecosystem zones (Store, Blog, Assessment, Membership, Nutrition)
 * can be registered cleanly in this typed list without restructuring chrome.
 */
export const PRIMARY_NAV_ITEMS: readonly NavRouteConfig[] = [
  {
    id: "exercises",
    href: "/exercises",
    labelKey: "exercises",
    mobileLabelKey: "mobileExercises",
    icon: "dumbbell",
    isPrivate: false,
    fullDocument: true,
  },
  {
    id: "programs",
    href: "/programs",
    labelKey: "programs",
    mobileLabelKey: "mobilePrograms",
    icon: "layers",
    isPrivate: false,
    fullDocument: true,
  },
  {
    id: "my-programs",
    href: "/my-programs",
    labelKey: "builder",
    mobileLabelKey: "mobileMyPrograms",
    icon: "blocks",
    isPrivate: true,
    fullDocument: true,
  },
  {
    id: "my-workouts",
    href: "/my-workouts",
    labelKey: "workouts",
    mobileLabelKey: "mobileWorkouts",
    icon: "activity",
    isPrivate: true,
    fullDocument: true,
  },
  {
    id: "profile",
    href: "/profile",
    labelKey: "profile",
    mobileLabelKey: "mobileProfile",
    icon: "user",
    isPrivate: true,
    fullDocument: true,
  },
] as const;

/**
 * Ergonomic 5-target mobile bottom thumb dock (`min-h-12` / 48px targets).
 */
export const MOBILE_DOCK_ITEMS: readonly NavRouteConfig[] = [
  {
    id: "home",
    href: "",
    labelKey: "mobileHome",
    mobileLabelKey: "mobileHome",
    icon: "home",
    isPrivate: false,
    fullDocument: true,
  },
  {
    id: "exercises",
    href: "/exercises",
    labelKey: "exercises",
    mobileLabelKey: "mobileExercises",
    icon: "dumbbell",
    isPrivate: false,
    fullDocument: true,
  },
  {
    id: "programs",
    href: "/programs",
    labelKey: "programs",
    mobileLabelKey: "mobilePrograms",
    icon: "layers",
    isPrivate: false,
    fullDocument: true,
  },
  {
    id: "my-workouts",
    href: "/my-workouts",
    labelKey: "workouts",
    mobileLabelKey: "mobileWorkouts",
    icon: "activity",
    isPrivate: true,
    fullDocument: true,
  },
  {
    id: "profile",
    href: "/profile",
    labelKey: "profile",
    mobileLabelKey: "mobileProfile",
    icon: "user",
    isPrivate: true,
    fullDocument: true,
  },
] as const;

export const AUTH_SIGN_IN_ROUTE = {
  href: "/sign-in",
  isPrivate: true,
  fullDocument: true,
} as const;

export function sanitizeShellPath(path: string): string {
  const withoutQuery = (path.split(/[?#]/)[0] ?? "/").trim();
  if (!withoutQuery || withoutQuery === "/") return "";
  return withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
}

export function resolveLocalizedHref(locale: Locale, href: string): string {
  if (!href || href === "/") return `/${locale}`;
  return `/${locale}${href.startsWith("/") ? href : `/${href}`}`;
}

export function getDesktopNavItems(
  cleanPath: string,
): readonly NavRouteConfig[] {
  if (cleanPath === "/admin" || cleanPath.startsWith("/admin/")) {
    const adminHref = cleanPath.startsWith("/admin/exercises")
      ? "/admin/exercises"
      : "/admin/programs";
    return [
      ...PRIMARY_NAV_ITEMS,
      {
        id: "admin",
        href: adminHref,
        labelKey: "editorial",
        mobileLabelKey: "editorial",
        icon: "shield",
        isPrivate: true,
        fullDocument: true,
        matchPrefixes: ["/admin"],
      },
    ];
  }
  return PRIMARY_NAV_ITEMS;
}

export function isNavItemActive(
  cleanPath: string,
  item: Pick<NavRouteConfig, "id" | "href" | "matchPrefixes">,
  activeNav?: FloatingNavSection,
): boolean {
  if (item.id === "home") {
    return activeNav ? activeNav === "home" : cleanPath === "";
  }
  if (activeNav) {
    return activeNav === item.id;
  }
  if (!cleanPath) return false;
  if (item.matchPrefixes) {
    return item.matchPrefixes.some(
      (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`),
    );
  }
  return cleanPath === item.href || cleanPath.startsWith(`${item.href}/`);
}

export function resolveActiveNavId(
  cleanPath: string,
  items: readonly NavRouteConfig[],
  activeNav?: FloatingNavSection,
): FloatingNavSection | null {
  const match = items.find((item) =>
    isNavItemActive(cleanPath, item, activeNav),
  );
  return match ? match.id : null;
}
