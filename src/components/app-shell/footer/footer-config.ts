import {
  AUTH_SIGN_IN_ROUTE,
  resolveLocalizedHref,
  sanitizeShellPath,
} from "@/components/app-shell/nav-config";
import type { Locale } from "@/i18n/locales";

export type FooterColumnId = "platform" | "workspace" | "index";

export type FooterLinkKey =
  | "exerciseAtlas"
  | "programs"
  | "routineBuilder"
  | "workouts"
  | "profile"
  | "signIn"
  | "systemAccess"
  | "specifications"
  | "loadTheBar";

export type FooterLinkKind = "route" | "anchor";

export type FooterLinkConfig = Readonly<{
  id: FooterLinkKey;
  labelKey: FooterLinkKey;
  kind: FooterLinkKind;
  target: string;
  isPrivate: boolean;
  fullDocument: true;
}>;

export type FooterColumnConfig = Readonly<{
  id: FooterColumnId;
  headingKey: FooterColumnId;
  items: readonly FooterLinkConfig[];
}>;

export type FooterLabels = Readonly<{
  brand: string;
  statement: string;
  chassisStamp: string;
  navigationLabel: string;
  languageSwitch: string;
  azShort: string;
  enShort: string;
  copyright: string;
  backToTop: string;
  columns: Readonly<Record<FooterColumnId, string>>;
  links: Readonly<Record<FooterLinkKey, string>>;
}>;

export const VERIFIED_FOOTER_ROUTES = [
  "/exercises",
  "/programs",
  "/my-programs",
  "/my-workouts",
  "/profile",
  AUTH_SIGN_IN_ROUTE.href,
] as const;

export const VERIFIED_FOOTER_ANCHORS = ["#pricing", "#faq", "#start"] as const;

/**
 * Verified 3-column borderless Global Footer route matrix.
 * Every route target maps 1:1 to a live `src/app/[locale]/*` page or a live
 * homepage section ID (`#pricing`, `#faq`, `#start`). Zero dead links.
 */
export const FOOTER_COLUMNS: readonly FooterColumnConfig[] = [
  {
    id: "platform",
    headingKey: "platform",
    items: [
      {
        id: "exerciseAtlas",
        labelKey: "exerciseAtlas",
        kind: "route",
        target: "/exercises",
        isPrivate: false,
        fullDocument: true,
      },
      {
        id: "programs",
        labelKey: "programs",
        kind: "route",
        target: "/programs",
        isPrivate: false,
        fullDocument: true,
      },
      {
        id: "routineBuilder",
        labelKey: "routineBuilder",
        kind: "route",
        target: "/my-programs",
        isPrivate: true,
        fullDocument: true,
      },
    ],
  },
  {
    id: "workspace",
    headingKey: "workspace",
    items: [
      {
        id: "workouts",
        labelKey: "workouts",
        kind: "route",
        target: "/my-workouts",
        isPrivate: true,
        fullDocument: true,
      },
      {
        id: "profile",
        labelKey: "profile",
        kind: "route",
        target: "/profile",
        isPrivate: true,
        fullDocument: true,
      },
      {
        id: "signIn",
        labelKey: "signIn",
        kind: "route",
        target: AUTH_SIGN_IN_ROUTE.href,
        isPrivate: true,
        fullDocument: true,
      },
    ],
  },
  {
    id: "index",
    headingKey: "index",
    items: [
      {
        id: "systemAccess",
        labelKey: "systemAccess",
        kind: "anchor",
        target: "#pricing",
        isPrivate: false,
        fullDocument: true,
      },
      {
        id: "specifications",
        labelKey: "specifications",
        kind: "anchor",
        target: "#faq",
        isPrivate: false,
        fullDocument: true,
      },
      {
        id: "loadTheBar",
        labelKey: "loadTheBar",
        kind: "anchor",
        target: "#start",
        isPrivate: false,
        fullDocument: true,
      },
    ],
  },
] as const;

export const FOOTER_SUPPORTED_LOCALES: readonly Locale[] = ["az", "en"];

export function resolveFooterHref(
  locale: Locale,
  item: Pick<FooterLinkConfig, "kind" | "target">,
): string {
  if (item.kind === "anchor") {
    const hash = item.target.startsWith("#") ? item.target : `#${item.target}`;
    return `/${locale}${hash}`;
  }
  return resolveLocalizedHref(locale, item.target);
}

/**
 * Path-preserving locale switcher target matching FloatingNav's exact
 * `sanitizeShellPath` contract (`/{targetLocale}{cleanPath}`).
 */
export function buildFooterLocaleHref(
  targetLocale: Locale,
  path: string,
): string {
  const safePath = sanitizeShellPath(path);
  return `/${targetLocale}${safePath}`;
}

export type WordmarkSpecularPoint = Readonly<{
  xPercent: number;
  yPercent: number;
}>;

export type WordmarkRect = Readonly<{
  left: number;
  top: number;
  width: number;
  height: number;
}>;

/** Calm resting studio reflection centered over the central "EX" glyphs. */
export const WORDMARK_RESTING_SPECULAR: WordmarkSpecularPoint = {
  xPercent: 50,
  yPercent: 46,
};

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Pure clamped percentage calculation for the machined titanium wordmark's
 * optical specular light mask. Safe on zero-size or non-finite inputs.
 */
export function computeWordmarkSpecularPoint(
  clientX: number,
  clientY: number,
  rect: WordmarkRect,
): WordmarkSpecularPoint {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(rect.left) ||
    !Number.isFinite(rect.top) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return WORDMARK_RESTING_SPECULAR;
  }

  const nx = clampUnit((clientX - rect.left) / rect.width);
  const ny = clampUnit((clientY - rect.top) / rect.height);

  return {
    xPercent: Math.round(nx * 10000) / 100,
    yPercent: Math.round(ny * 10000) / 100,
  };
}
