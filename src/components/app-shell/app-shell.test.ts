import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { jsx } from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { VISUAL_ASSETS, visualAssetIds } from "@/lib/visual-assets";

const mocks = vi.hoisted(() => ({
  activeLocale: "en" as Locale,
  pathname: "/en/exercises",
  search: "",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useSearchParams: () => new URLSearchParams(mocks.search),
}));

vi.mock("next-intl/server", () => ({
  getLocale: async () => mocks.activeLocale,
  getTranslations: async (namespace?: string) => {
    const root: Record<string, unknown> = mocks.activeLocale === "az" ? az : en;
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

import { AppShell } from "@/components/app-shell/app-shell";
import {
  buildCapsuleDisplacementPixels,
  computeCapsuleDisplacementPixel,
  computeSnellDeflection,
  LIQUID_GLASS_OPTICS,
  sanitizeGlassDimensions,
  supportsBackdropSvgRefraction,
} from "@/components/app-shell/liquid-glass-filter";
import {
  getDesktopNavItems,
  MOBILE_DOCK_ITEMS,
  PRIMARY_NAV_ITEMS,
  resolveActiveNavId,
  resolveLocalizedHref,
  sanitizeShellPath,
} from "@/components/app-shell/nav-config";
import { PrivateBoundary } from "@/components/private-boundary";
import { ProfileShell } from "@/features/profile/ui/shell";

function parseCssHexToken(cssSource: string, tokenName: string): string {
  const match = new RegExp(`${tokenName}\\s*:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(
    cssSource,
  );
  if (!match?.[1]) {
    throw new Error(`Missing hex CSS token ${tokenName}`);
  }
  return match[1];
}

function relativeLuminance(hex: string): number {
  const raw = hex.slice(1);
  const channels = [0, 2, 4].map((offset) => {
    const srgb = Number.parseInt(raw.slice(offset, offset + 2), 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return (
    0.2126 * (channels[0] ?? 0) +
    0.7152 * (channels[1] ?? 0) +
    0.0722 * (channels[2] ?? 0)
  );
}

function wcagContrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function collectSourceFiles(directory: string): string[] {
  const entries = readdirSync(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !entry.name.endsWith(".test.ts") &&
      !entry.name.endsWith(".test.tsx")
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("AppShell Liquid Glass SSR & boundary invariants (AZ and EN)", () => {
  it.each([
    ["az", az.AppShell],
    ["en", en.AppShell],
  ] as const)(
    "renders 3-island desktop Liquid Glass chrome, chromatic SVG filter, 5-item mobile thumb dock, and full-document private/auth links in %s",
    async (locale, copy) => {
      mocks.activeLocale = locale;
      mocks.pathname = `/${locale}/exercises`;

      const element = await AppShell({
        locale,
        path: "/exercises",
        children: createElement("h1", null, "Catalog"),
      });
      const html = renderToStaticMarkup(element);

      // Desktop 3-island split architecture + mobile floating header + thumb dock
      expect(html).toContain('data-slot="desktop-floating-islands"');
      expect(html).toContain('data-glass-island="brand"');
      expect(html).toContain('data-glass-island="ecosystem"');
      expect(html).toContain('data-glass-island="actions"');
      expect(html).toContain('data-slot="mobile-floating-header"');
      expect(html).toContain('data-glass-island="mobile-brand"');
      expect(html).toContain('data-glass-island="mobile-actions"');
      expect(html).toContain('data-slot="mobile-thumb-dock"');
      expect(html).toContain('data-glass-island="mobile-dock"');

      // Liquid Glass surfaces + spring lens droplet + RGB chromatic dispersion SVG filter
      expect(html).toContain("liquid-glass-capsule");
      expect(html).toContain("liquid-glass-droplet");
      expect(html).toContain('data-slot="liquid-lens"');
      expect(html).toContain('data-slot="active-route-dot"');
      expect(html).toContain('id="apex-liquid-glass-refract"');
      expect(html).toContain("<feColorMatrix");
      expect(html).toContain('mode="screen"');
      expect(html).toContain('operator="in"');
      expect(html).toContain(`scale="${LIQUID_GLASS_OPTICS.scaleR}"`);
      expect(html).toContain(`scale="${LIQUID_GLASS_OPTICS.scaleG}"`);
      expect(html).toContain(`scale="${LIQUID_GLASS_OPTICS.scaleB}"`);

      // Primary 5-pillar ecosystem navigation & localized copy
      expect(html).toContain(`aria-label="${copy.primaryNavigation}"`);
      expect(html).toContain(`aria-label="${copy.mobileNavigation}"`);
      expect(html).toContain(copy.nav.exercises);
      expect(html).toContain(copy.nav.programs);
      expect(html).toContain(copy.nav.builder);
      expect(html).toContain(copy.nav.workouts);
      expect(html).toContain(copy.nav.profile);
      expect(html).toContain(copy.signIn);
      expect(html).not.toContain("AppShell.");

      // Mobile dock 5 ergonomic targets >= 48px (min-h-12)
      expect(html).toContain("grid-cols-5");
      expect(html).toContain(copy.mobileNav.home);
      expect(html).toContain(copy.mobileNav.exercises);
      expect(html).toContain(copy.mobileNav.programs);
      expect(html).toContain(copy.mobileNav.workouts);
      expect(html).toContain(copy.mobileNav.profile);
      expect(html).toContain("min-h-12");
      expect(html).toContain("min-h-11");

      // Accessible skip-link target landmark
      expect(html).toContain('id="main-content"');
      expect(html).toContain('tabindex="-1"');

      // Every auth & private route renders as a full-document <a data-full-document-link="true">
      for (const route of [
        `/${locale}/sign-in`,
        `/${locale}/my-programs`,
        `/${locale}/my-workouts`,
        `/${locale}/profile`,
        "/az/exercises",
        "/en/exercises",
      ]) {
        expect(html).toMatch(
          new RegExp(
            `<a[^>]*href="${route.replaceAll("/", "\\/")}"[^>]*data-full-document-link="true"`,
          ),
        );
      }
      expect(html).not.toContain("data-client-link");

      // Zero <button> elements in global shell chrome (preserves strict E2E selectors)
      expect(html).not.toContain("<button");

      // Public route renders zero PrivateBoundary markers
      expect(html).not.toContain("data-private-content");
      expect(html).not.toContain("data-private-skeleton");
    },
  );

  it.each([
    ["az", az.AppShell],
    ["en", en.AppShell],
  ] as const)(
    "renders navVariant=public with the unified 3-island 5-pillar ecosystem navbar, 5-item mobile dock, and monumental watermark footer in %s",
    async (locale, copy) => {
      mocks.activeLocale = locale;
      mocks.pathname = `/${locale}`;

      const element = await AppShell({
        locale,
        path: "/",
        activeNav: "home",
        navVariant: "public",
        fullBleed: true,
        children: createElement("h1", null, "Kinetic Lab"),
      });
      const html = renderToStaticMarkup(element);

      expect(html).toContain('data-nav-variant="public"');
      expect(html).toContain("liquid-glass-capsule");
      expect(html).toContain('data-glass-island="brand"');
      expect(html).toContain('data-glass-island="ecosystem"');
      expect(html).toContain('data-glass-island="actions"');
      expect(html).toContain('data-slot="home-active-dot"');
      expect(html).toContain("grid-cols-5");

      // Full 5 V2 ecosystem pillars live on homepage + 3-column Chassis Backplate footer
      expect(html).toContain(copy.nav.exercises);
      expect(html).toContain(copy.nav.programs);
      expect(html).toContain(copy.nav.builder);
      expect(html).toContain(copy.nav.workouts);
      expect(html).toContain(copy.nav.profile);
      expect(html).toContain(copy.footer.statement);
      expect(html).toContain(copy.footer.chassisStamp);
      expect(html).toContain(`href="/${locale}#pricing"`);
      expect(html).toContain(`href="/${locale}#faq"`);
      expect(html).toContain(`href="/${locale}#start"`);
      expect(html).not.toContain('href="#cockpit-stage"');

      // Clean flagship brand without developer v2 pill, plus machined titanium footer wordmark
      expect(html).not.toContain(">v2<");
      expect(html).toContain('data-slot="footer-watermark"');
      expect(html).toContain('aria-hidden="true" data-slot="footer-watermark"');
      expect(html).toContain('data-slot="footer-wordmark-svg"');
      expect(html).toContain(copy.footer.copyright);
      expect(html).toContain(copy.footer.backToTop);

      // Mobile dock 5 tactile targets >= 48px
      expect(html).toContain(copy.mobileNav.home);
      expect(html).toContain("min-h-12");

      // Full-document auth & locale links, zero <button> inside <header>, mechanical return button in public footer
      expect(html).toContain(`href="/${locale}/sign-in"`);
      expect(html).toContain(`href="/az"`);
      expect(html).toContain(`href="/en"`);
      const headerHtml = html.slice(0, html.indexOf("<main"));
      expect(headerHtml).not.toContain("<button");
      expect(html).toContain('type="button" data-slot="footer-back-to-top"');
    },
  );

  it("omits navigation chrome, Liquid Glass, and footer in minimal cockpit mode and supports privateContext alias", async () => {
    mocks.activeLocale = "en";
    const element = await AppShell({
      locale: "en",
      path: "/my-workouts/session-1",
      chrome: "minimal",
      privateContext: "b".repeat(64),
      children: createElement("p", null, "Cockpit"),
    });
    const html = renderToStaticMarkup(element);

    expect(html).toContain('data-chrome="minimal"');
    expect(html).toContain('id="main-content"');
    expect(html).not.toContain("liquid-glass-capsule");
    expect(html).not.toContain("apex-liquid-glass-refract");
    expect(html).not.toContain("<header");
    expect(html).not.toContain("<footer");
    expect(html).toContain("data-private-content");
    expect(html).toContain("data-private-skeleton");
  });

  it("validates pure Snell displacement geometry math (flat neutral 128 center, symmetric curved rim, zero NaN on edge inputs)", () => {
    const width = 320;
    const height = 52;

    // Central optical reading zone must stay strictly neutral rgb(128, 128, 128)
    const center = computeCapsuleDisplacementPixel(
      width / 2,
      height / 2,
      width,
      height,
    );
    expect(center.inBezel).toBe(false);
    expect(center.r).toBe(128);
    expect(center.g).toBe(128);
    expect(center.b).toBe(128);
    expect(center.a).toBe(255);

    // Off-center interior inside 78% flat spine stays strictly neutral
    const interiorLeft = computeCapsuleDisplacementPixel(
      60,
      height / 2,
      width,
      height,
    );
    expect(interiorLeft.inBezel).toBe(false);
    expect(interiorLeft.r).toBe(128);
    expect(interiorLeft.g).toBe(128);

    // Outer top and bottom meniscus rims curve symmetrically inward
    const topRim = computeCapsuleDisplacementPixel(width / 2, 1, width, height);
    const bottomRim = computeCapsuleDisplacementPixel(
      width / 2,
      height - 2,
      width,
      height,
    );
    expect(topRim.inBezel).toBe(true);
    expect(bottomRim.inBezel).toBe(true);
    expect(topRim.r).toBe(128);
    expect(bottomRim.r).toBe(128);
    expect(topRim.g).toBeGreaterThan(128);
    expect(bottomRim.g).toBeLessThan(128);
    expect(Math.abs(topRim.g - 128 - (128 - bottomRim.g))).toBeLessThanOrEqual(
      1,
    );

    // Outer left and right circular endcaps curve symmetrically inward
    const leftRim = computeCapsuleDisplacementPixel(
      1,
      height / 2,
      width,
      height,
    );
    const rightRim = computeCapsuleDisplacementPixel(
      width - 2,
      height / 2,
      width,
      height,
    );
    expect(leftRim.inBezel).toBe(true);
    expect(rightRim.inBezel).toBe(true);
    expect(leftRim.r).toBeGreaterThan(128);
    expect(rightRim.r).toBeLessThan(128);
    expect(Math.abs(leftRim.r - 128 - (128 - rightRim.r))).toBeLessThanOrEqual(
      1,
    );

    // Snell deflection monotonicity & boundary behavior
    expect(computeSnellDeflection(0)).toBe(0);
    expect(computeSnellDeflection(0.5)).toBeGreaterThan(0);
    expect(computeSnellDeflection(0.5)).toBeLessThan(1);
    expect(computeSnellDeflection(1)).toBeCloseTo(1, 5);
    expect(computeSnellDeflection(Number.NaN)).toBe(0);
    expect(computeSnellDeflection(-1)).toBe(0);

    // Full RGBA buffer generation for a real pill island
    const buffer = buildCapsuleDisplacementPixels(120, 48);
    expect(buffer).not.toBeNull();
    expect(buffer?.width).toBe(120);
    expect(buffer?.height).toBe(48);
    expect(buffer?.pixels.length).toBe(120 * 48 * 4);
    let neutralCount = 0;
    let refractedCount = 0;
    for (let i = 0; i < (buffer?.pixels.length ?? 0); i += 4) {
      const r = buffer?.pixels[i] ?? 128;
      const g = buffer?.pixels[i + 1] ?? 128;
      expect(Number.isNaN(r)).toBe(false);
      expect(Number.isNaN(g)).toBe(false);
      if (r === 128 && g === 128) neutralCount += 1;
      else refractedCount += 1;
    }
    expect(neutralCount).toBeGreaterThan(refractedCount);
    expect(refractedCount).toBeGreaterThan(0);

    // Degenerate / edge dimensions never produce NaN
    expect(sanitizeGlassDimensions(0, 0)).toEqual({ width: 0, height: 0 });
    expect(sanitizeGlassDimensions(-40, 52)).toEqual({ width: 0, height: 0 });
    expect(sanitizeGlassDimensions(Number.NaN, 52)).toEqual({
      width: 0,
      height: 0,
    });
    expect(sanitizeGlassDimensions(Number.POSITIVE_INFINITY, 52)).toEqual({
      width: 0,
      height: 0,
    });
    expect(buildCapsuleDisplacementPixels(0, 0)).toBeNull();
    expect(buildCapsuleDisplacementPixels(Number.NaN, 50)).toBeNull();

    const edgePixel = computeCapsuleDisplacementPixel(Number.NaN, 0, 0, -5, {
      neutralRatio: Number.NaN,
      refractionIndex: Number.NaN,
    });
    expect(edgePixel.r).toBe(128);
    expect(edgePixel.g).toBe(128);
    expect(Number.isNaN(edgePixel.normalizedRadius)).toBe(false);
  });

  it("validates scalable nav-config route matching and private full-document flags", () => {
    expect(PRIMARY_NAV_ITEMS.map((item) => item.id)).toEqual([
      "exercises",
      "programs",
      "my-programs",
      "my-workouts",
      "profile",
    ]);
    expect(MOBILE_DOCK_ITEMS.map((item) => item.id)).toEqual([
      "home",
      "exercises",
      "programs",
      "my-workouts",
      "profile",
    ]);

    for (const item of [...PRIMARY_NAV_ITEMS, ...MOBILE_DOCK_ITEMS]) {
      expect(item.fullDocument).toBe(true);
    }

    expect(sanitizeShellPath("/my-programs/plan-1?tab=days#top")).toBe(
      "/my-programs/plan-1",
    );
    expect(resolveLocalizedHref("az", "/my-programs")).toBe("/az/my-programs");
    expect(resolveLocalizedHref("en", "")).toBe("/en");

    expect(resolveActiveNavId("/my-programs/new", PRIMARY_NAV_ITEMS)).toBe(
      "my-programs",
    );
    expect(resolveActiveNavId("", MOBILE_DOCK_ITEMS)).toBe("home");
    expect(resolveActiveNavId("", PRIMARY_NAV_ITEMS)).toBeNull();

    // Admin editorial link appears contextually only on /admin/* paths
    expect(getDesktopNavItems("/exercises")).toHaveLength(5);
    const adminItems = getDesktopNavItems("/admin/exercises/1");
    expect(adminItems).toHaveLength(6);
    expect(adminItems[5]?.id).toBe("admin");
    expect(adminItems[5]?.isPrivate).toBe(true);
    expect(resolveActiveNavId("/admin/exercises/1", adminItems)).toBe("admin");
  });

  it("keeps outer Liquid Glass AppShell visible while PrivateBoundary conceals private content behind a clean skeleton", async () => {
    mocks.activeLocale = "az";
    const secretPayload = "private-athlete@example.com — 142.5 kg squat";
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

    const element = await resolveAsyncTree(
      await ProfileShell({
        context: "c".repeat(64),
        path: "/profile",
        children: createElement("p", null, secretPayload),
      }),
    );
    const html = renderToStaticMarkup(element);

    // Outer Liquid Glass chrome stays outside PrivateBoundary
    const headerIndex = html.indexOf('data-slot="app-header"');
    const skeletonIndex = html.indexOf("data-private-skeleton");
    const concealedIndex = html.indexOf("data-private-content");
    const profileSubNavIndex = html.indexOf(
      `aria-label="${az.Profile.navigation}"`,
    );
    const secretIndex = html.indexOf(secretPayload);

    expect(headerIndex).toBeGreaterThan(-1);
    expect(skeletonIndex).toBeGreaterThan(headerIndex);
    expect(concealedIndex).toBeGreaterThan(skeletonIndex);
    expect(profileSubNavIndex).toBeGreaterThan(concealedIndex);
    expect(secretIndex).toBeGreaterThan(concealedIndex);
    expect(html).toContain(az.Profile.title);
    expect(html).toContain(az.Profile.history);
    expect(html).toContain(az.Profile.security);

    // PrivateBoundary starts fail-closed (hidden + inert) with aria-busy skeleton
    const boundaryHtml = renderToStaticMarkup(
      jsx(PrivateBoundary, {
        context: "c".repeat(64),
        loadingLabel: az.AppShell.loadingPrivate,
        children: createElement("div", null, secretPayload),
      }),
    );
    expect(boundaryHtml).toContain('aria-busy="true"');
    expect(boundaryHtml).toContain(
      `<span class="sr-only">${az.AppShell.loadingPrivate}</span>`,
    );
    expect(boundaryHtml).not.toMatch(
      /<div[^>]*aria-label=[^>]*data-private-skeleton=""[^>]*>/,
    );
    expect(boundaryHtml).not.toMatch(
      /<div[^>]*data-private-skeleton=""[^>]*aria-label=[^>]*>/,
    );
    expect(boundaryHtml).toContain("data-private-skeleton");
    expect(boundaryHtml).toMatch(
      /<div[^>]*hidden=""[^>]*inert=""[^>]*data-private-content=""[^>]*data-private-boundary=""[^>]*>/,
    );
    // Skeleton markup before data-private-content must not leak private payload
    const skeletonPortion = boundaryHtml.slice(
      0,
      boundaryHtml.indexOf("data-private-content"),
    );
    expect(skeletonPortion).not.toContain(secretPayload);
    expect(skeletonPortion).not.toContain('role="status"');
    expect(skeletonPortion).not.toContain('role="alert"');
    expect(skeletonPortion).not.toContain("<li");
  });

  it("enforces zero browser storage, zero client Link imports in AppShell, single --brand token, and Visuals alt-text parity", () => {
    const appShellFiles = [
      ...collectSourceFiles(resolve(process.cwd(), "src/components/app-shell")),
      resolve(process.cwd(), "src/components/private-boundary.tsx"),
      resolve(process.cwd(), "src/features/profile/ui/shell.tsx"),
      resolve(process.cwd(), "src/features/workouts/ui/shell.tsx"),
    ];

    const forbiddenStorage =
      /\b(localStorage|sessionStorage|indexedDB|IndexedDB)\b/;
    for (const file of appShellFiles) {
      const source = readFileSync(file, "utf8");
      expect(
        forbiddenStorage.test(source),
        `Forbidden storage API in ${file}`,
      ).toBe(false);
      expect(source, `Client router <Link> forbidden in ${file}`).not.toContain(
        "@/i18n/navigation",
      );
      expect(source, `next/link forbidden in ${file}`).not.toContain(
        "next/link",
      );
    }

    // Single --brand color definition in src/styles/tokens.css
    const tokensSource = readFileSync(
      resolve(process.cwd(), "src/styles/tokens.css"),
      "utf8",
    );
    const brandDefs = tokensSource.match(/--brand\s*:/g) ?? [];
    expect(brandDefs).toHaveLength(1);
    const limeHexDefs = tokensSource.match(/#c8ff00/gi) ?? [];
    expect(limeHexDefs).toHaveLength(1);

    // Every manifest asset has localized AZ and EN alt text under Visuals.*
    for (const id of visualAssetIds) {
      const asset = VISUAL_ASSETS[id];
      const key = asset.altKey.replace(
        "Visuals.",
        "",
      ) as keyof typeof en.Visuals;
      expect(en.Visuals[key].length).toBeGreaterThan(10);
      expect(az.Visuals[key].length).toBeGreaterThan(10);
    }
  });

  it("gates SVG backdrop-filter refraction strictly to Desktop Chromium/Blink engines", () => {
    // Desktop Chromium/Blink -> true
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe(true);
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
      ),
    ).toBe(true);
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        [{ brand: "Brave" }, { brand: "Chromium" }],
      ),
    ).toBe(true);
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/116.0.0.0",
      ),
    ).toBe(true);

    // Firefox/Gecko -> false
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0",
      ),
    ).toBe(false);

    // macOS Safari/WebKit -> false
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
      ),
    ).toBe(false);

    // iOS Safari -> false
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);

    // iOS Chrome (CriOS) & other iOS WebKit wrappers -> false
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/131.0.0.0 Mobile/15E148 Safari/605.1.15",
      ),
    ).toBe(false);
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/132.0 Mobile/15E148 Safari/605.1.15",
      ),
    ).toBe(false);
    expect(
      supportsBackdropSvgRefraction(
        "Mozilla/5.0 (iPod touch; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) OPiOS/16.0 Mobile/15E148 Safari/605.1.15",
      ),
    ).toBe(false);
  });

  it("enforces WCAG 2.2 SC 1.4.11 >= 3.0 contrast on --border-strong, crystal-clear Liquid Glass CSS, and zero hardcoded brand RGB literals", () => {
    const tokensSource = readFileSync(
      resolve(process.cwd(), "src/styles/tokens.css"),
      "utf8",
    );
    const background = parseCssHexToken(tokensSource, "--background");
    const surface = parseCssHexToken(tokensSource, "--surface");
    const surfaceRaised = parseCssHexToken(tokensSource, "--surface-raised");
    const borderStrong = parseCssHexToken(tokensSource, "--border-strong");

    expect(wcagContrastRatio(borderStrong, background)).toBeGreaterThanOrEqual(
      3.0,
    );
    expect(wcagContrastRatio(borderStrong, surface)).toBeGreaterThanOrEqual(
      3.0,
    );
    expect(
      wcagContrastRatio(borderStrong, surfaceRaised),
    ).toBeGreaterThanOrEqual(3.0);

    const globalsSource = readFileSync(
      resolve(process.cwd(), "src/styles/globals.css"),
      "utf8",
    );
    expect(globalsSource).not.toMatch(/200\s*,\s*255\s*,\s*0/);
    expect(globalsSource).toContain("color-mix(in srgb, var(--brand)");
    expect(globalsSource).toContain(".liquid-glass-mobile-bar");
    expect(globalsSource).toContain("blur(1.75px)");
    expect(globalsSource).toContain("blur(4px)");
    expect(globalsSource).not.toContain("blur(12px)");
    expect(globalsSource).not.toContain("blur(20px)");
    expect(globalsSource).toContain("prefers-reduced-transparency: reduce");
  });

  it("renders PrivateBoundary skeleton with sr-only label and without aria-label on the roleless wrapper div", () => {
    const html = renderToStaticMarkup(
      jsx(PrivateBoundary, {
        context: "d".repeat(64),
        loadingLabel: en.AppShell.loadingPrivate,
        children: createElement("p", null, "Secret"),
      }),
    );

    const wrapperMatch =
      /<div\b[^>]*data-private-skeleton=""[^>]*>([\s\S]*?)<div\b[^>]*data-private-content=""/.exec(
        html,
      );
    expect(wrapperMatch).not.toBeNull();
    const wrapperTag = /<div\b[^>]*data-private-skeleton=""[^>]*>/.exec(
      html,
    )?.[0];
    expect(wrapperTag).toBeDefined();
    expect(wrapperTag).not.toContain("aria-label=");
    expect(wrapperTag).not.toContain("role=");
    expect(wrapperMatch?.[1]).toContain(
      `<span class="sr-only">${en.AppShell.loadingPrivate}</span>`,
    );
  });
});
