import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  buildApertureArcSvgPath,
  CABINET_HOTSPOTS,
  CABINET_MODE_CODES,
  CABINET_MODE_IDS,
  computeApertureArcs,
  computeCabinetCoverTransform,
  computeMagneticLock,
  computeMagneticNodePositions,
  evaluatePrCurveHeight,
  evaluatePrWeek,
  findNearestHotspot,
  formatCalories,
  LOAD_TIER_IDS,
  LOAD_TIER_PROFILES,
  MAGNETIC_GAP_CENTER,
  mapImageToStage,
  mapStageToImage,
} from "@/features/home/sections/personal-cabinet/cabinet-data";
import {
  CABINET_FRAGMENT_SHADER_SOURCE,
  CABINET_VERTEX_SHADER_SOURCE,
  clampCabinetDpr,
  dampCabinetScalar,
  shouldEnableCabinetWebGL,
} from "@/features/home/sections/personal-cabinet/cabinet-shaders";
import type {
  PersonalCabinetTranslator,
  PersonalCabinetVisualsTranslator,
} from "@/features/home/sections/personal-cabinet/personal-cabinet-section";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { VISUAL_ASSETS } from "@/lib/visual-assets";

const mocks = vi.hoisted(() => ({
  activeLocale: "en" as Locale,
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    width,
    height,
    className,
  }: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    sizes?: string;
    className?: string;
  }) => createElement("img", { src, alt, width, height, className }),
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
        "data-private-link": "true",
        "data-full-document-link": "true",
      },
      children,
    );
  },
}));

import { PersonalCabinetSection } from "@/features/home/sections/personal-cabinet";

function collectLeafKeys(node: unknown, prefix = ""): string[] {
  if (typeof node === "string") return [prefix];
  if (node && typeof node === "object") {
    return Object.entries(node)
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([key, value]) =>
        collectLeafKeys(value, prefix ? `${prefix}.${key}` : key),
      );
  }
  return [];
}

function collectLeafStrings(node: unknown): string[] {
  if (typeof node === "string") return [node];
  if (node && typeof node === "object") {
    return Object.values(node).flatMap(collectLeafStrings);
  }
  return [];
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("'", "&#x27;");
}

function createScopedTranslator<T>(scope: unknown): T {
  return ((key: string) => {
    const resolved = key.split(".").reduce<unknown>((current, part) => {
      if (current && typeof current === "object" && part in current) {
        return (current as Record<string, unknown>)[part];
      }
      return key;
    }, scope);
    return typeof resolved === "string" ? resolved : key;
  }) as T;
}

describe("Section 05 pure Leica aperture, hotspot, PR progression, magnetic sync & shader math", () => {
  it("computes normalized Leica aperture arc ratios summing cleanly to 1 with monotonically increasing calories across recovery < upper < legs", () => {
    const recovery = computeApertureArcs("recovery");
    const upper = computeApertureArcs("upper");
    const legs = computeApertureArcs("legs");

    expect(recovery.calories).toBeLessThan(upper.calories);
    expect(upper.calories).toBeLessThan(legs.calories);
    expect(recovery.calories).toBe(2250);
    expect(upper.calories).toBe(2650);
    expect(legs.calories).toBe(3100);

    for (const cal of [recovery, upper, legs]) {
      const ratioSum = cal.proteinRatio + cal.carbsRatio + cal.fatsRatio;
      expect(ratioSum).toBeCloseTo(1, 10);
      expect(cal.proteinRatio).toBeGreaterThan(0);
      expect(cal.carbsRatio).toBeGreaterThan(0);
      expect(cal.fatsRatio).toBeGreaterThan(0);
      expect(cal.segments).toHaveLength(3);

      for (const seg of cal.segments) {
        const path = buildApertureArcSvgPath(
          0,
          0,
          200,
          seg.startDeg,
          seg.endDeg,
        );
        expect(path.startsWith("M ")).toBe(true);
        expect(path).toContain(" A ");
        expect(path).not.toContain("NaN");
      }
    }

    // Physical Leica aperture rotation shifts across load tiers
    expect(recovery.rotationDeg).toBeLessThan(upper.rotationDeg);
    expect(upper.rotationDeg).toBeLessThan(legs.rotationDeg);
  });

  it("snaps findNearestHotspot accurately to all 4 calibrated plate coordinates and returns null outside threshold", () => {
    expect(CABINET_HOTSPOTS).toHaveLength(4);

    expect(findNearestHotspot(0.66, 0.53)?.id).toBe("steak");
    expect(findNearestHotspot(0.56, 0.51)?.id).toBe("broccolini");
    expect(findNearestHotspot(0.74, 0.66)?.id).toBe("avocado");
    expect(findNearestHotspot(0.89, 0.2)?.id).toBe("carafe");

    // Near-zone magnetic snap within threshold
    expect(findNearestHotspot(0.88, 0.22, 0.12)?.id).toBe("carafe");
    expect(findNearestHotspot(0.73, 0.65, 0.1)?.id).toBe("avocado");

    // Outside threshold & malformed coordinates return null
    expect(findNearestHotspot(0.1, 0.1, 0.14)).toBeNull();
    expect(findNearestHotspot(0.99, 0.99, 0.14)).toBeNull();
    expect(findNearestHotspot(Number.NaN, 0.5, 0.14)).toBeNull();
    expect(findNearestHotspot(0.66, Number.POSITIVE_INFINITY, 0.14)).toBeNull();
  });

  it("clamps evaluatePrWeek across WK 01..WK 08 with strictly positive load progression", () => {
    const clampedLow = evaluatePrWeek(-1.5);
    const wk1 = evaluatePrWeek(0);
    const wk4 = evaluatePrWeek(3 / 7);
    const wk8 = evaluatePrWeek(1);
    const clampedHigh = evaluatePrWeek(3.2);
    const nanFallback = evaluatePrWeek(Number.NaN);

    expect(clampedLow.weekCode).toBe("WK 01");
    expect(wk1.weekCode).toBe("WK 01");
    expect(wk1.squatKg).toBe(142.5);
    expect(wk1.rdlKg).toBe(155);

    expect(wk4.weekCode).toBe("WK 04");
    expect(wk4.squatKg).toBeGreaterThan(wk1.squatKg);

    expect(wk8.weekCode).toBe("WK 08");
    expect(wk8.squatKg).toBe(160);
    expect(wk8.rdlKg).toBe(172.5);
    expect(wk8.deltaKg).toBe(17.5);
    expect(wk8.consistencyDone).toBe(5);
    expect(wk8.consistencyTotal).toBe(7);

    expect(clampedHigh.weekCode).toBe("WK 08");
    expect(nanFallback.weekCode).toBe("WK 08");

    expect(evaluatePrCurveHeight(0)).toBe(0);
    expect(evaluatePrCurveHeight(1)).toBe(1);
    expect(evaluatePrCurveHeight(0.5)).toBeGreaterThan(0.35);
    expect(evaluatePrCurveHeight(0.5)).toBeLessThan(0.75);
  });

  it("bounds computeMagneticLock strictly within [0, 1] and peaks at the center gap", () => {
    const center = computeMagneticLock(
      MAGNETIC_GAP_CENTER.x,
      MAGNETIC_GAP_CENTER.y,
    );
    const near = computeMagneticLock(
      MAGNETIC_GAP_CENTER.x + 0.08,
      MAGNETIC_GAP_CENTER.y - 0.06,
    );
    const far = computeMagneticLock(0.05, 0.05);
    const nanLock = computeMagneticLock(Number.NaN, 0.5);

    expect(center).toBeCloseTo(1, 6);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(center);
    expect(far).toBeGreaterThanOrEqual(0);
    expect(far).toBeLessThan(0.1);
    expect(nanLock).toBe(0);

    // Higher magnetic lock pulls Athlete & Coach nodes closer to midpoint
    const idleNodes = computeMagneticNodePositions(0);
    const lockedNodes = computeMagneticNodePositions(1);
    const idleGap = Math.hypot(
      idleNodes.coach.x - idleNodes.athlete.x,
      idleNodes.coach.y - idleNodes.athlete.y,
    );
    const lockedGap = Math.hypot(
      lockedNodes.coach.x - lockedNodes.athlete.x,
      lockedNodes.coach.y - lockedNodes.athlete.y,
    );
    expect(lockedGap).toBeLessThan(idleGap);
  });

  it("enforces GLSL precision guard, DPR clamp [1, 2], cover UV invertibility, and WebGL lifecycle gating", () => {
    expect(CABINET_FRAGMENT_SHADER_SOURCE).toContain(
      "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    );
    expect(CABINET_FRAGMENT_SHADER_SOURCE).toContain("precision highp float;");
    expect(CABINET_FRAGMENT_SHADER_SOURCE).toContain(
      "precision mediump float;",
    );
    expect(CABINET_VERTEX_SHADER_SOURCE).toContain("vStageUv");

    expect(clampCabinetDpr(Number.NaN)).toBe(1);
    expect(clampCabinetDpr(0.75)).toBe(1);
    expect(clampCabinetDpr(1.5)).toBe(1.5);
    expect(clampCabinetDpr(3)).toBe(2);

    expect(
      shouldEnableCabinetWebGL({ prefersReducedMotion: true, hasWebGL: true }),
    ).toBe(false);
    expect(
      shouldEnableCabinetWebGL({
        prefersReducedMotion: false,
        hasWebGL: false,
      }),
    ).toBe(false);
    expect(
      shouldEnableCabinetWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: true,
      }),
    ).toBe(false);
    expect(
      shouldEnableCabinetWebGL({ prefersReducedMotion: false, hasWebGL: true }),
    ).toBe(true);

    expect(dampCabinetScalar(0, 1, 10, 0.1)).toBeGreaterThan(0.5);
    expect(dampCabinetScalar(0.4, 0.9, 10, 0)).toBe(0.4);
    expect(formatCalories(2650)).toBe("2,650");

    // Stage <-> Image UV mapping round-trips cleanly across desktop, ultrawide, and mobile
    for (const [w, h, compact] of [
      [1440, 810, false],
      [1920, 840, false],
      [1024, 768, false],
      [375, 234, true],
    ] as const) {
      const transform = computeCabinetCoverTransform(w, h, compact);
      const stagePt = mapImageToStage(0.66, 0.53, transform);
      const roundTrip = mapStageToImage(stagePt.x, stagePt.y, transform);
      expect(roundTrip.x).toBeCloseTo(0.66, 6);
      expect(roundTrip.y).toBeCloseTo(0.53, 6);
    }
  });
});

describe("Section 05 (Personal Cabinet & Living Nutrition Engine) SSR, localization, disk assets, and guardrails", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders Chapter 05, all 3 cabinet modes, all 3 load tiers, <canvas>, full-document PrivateLink /profile CTA, zero duplicate APEXPRO logo, and zero glassmorphism in %s",
    (locale: Locale, messages) => {
      mocks.activeLocale = locale;
      const t = createScopedTranslator<PersonalCabinetTranslator>(
        messages.Home.personalCabinet,
      );
      const visuals = createScopedTranslator<PersonalCabinetVisualsTranslator>(
        messages.Visuals,
      );

      const html = renderToStaticMarkup(
        createElement(PersonalCabinetSection, { locale, t, visuals }),
      );

      // Section landmark + locked single-viewport 100svh desktop stage (NO scroll-jack runway)
      expect(html).toContain('id="personal-cabinet"');
      expect(html).toContain('data-slot="personal-cabinet"');
      expect(html).toContain('data-slot="cabinet-desktop-stage"');
      expect(html).toContain("lg:h-[clamp(680px,100svh,880px)]");
      expect(html).toContain('data-active-mode="nutrition"');
      expect(html).toContain('data-load-tier="upper"');

      // Chapter 05 + stacked heading + subtitle + ZERO duplicate APEXPRO logo
      expect(html).toContain('data-slot="personal-cabinet-chapter"');
      expect(html).toContain(">05<");
      expect(html).toContain(
        escapeHtml(messages.Home.personalCabinet.headingLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.personalCabinet.headingLine2),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.personalCabinet.subtitle),
      );
      expect(html).not.toContain("APEXPRO");

      // All 3 cabinet modes with codes 01 / 02 / 03
      expect(html).toContain('role="tablist"');
      expect(html).toContain('data-slot="cabinet-active-dot"');
      for (const modeId of CABINET_MODE_IDS) {
        expect(html).toContain(`data-cabinet-mode="${modeId}"`);
        expect(html).toContain(CABINET_MODE_CODES[modeId]);
        expect(html).toContain(
          escapeHtml(messages.Home.personalCabinet.modes[modeId].title),
        );
      }

      // All 3 load tiers in borderless radiogroup
      expect(html).toContain('role="radiogroup"');
      for (const tierId of LOAD_TIER_IDS) {
        expect(html).toContain(`data-load-tier-option="${tierId}"`);
        expect(html).toContain(
          escapeHtml(messages.Home.personalCabinet.loadTiers[tierId]),
        );
        expect(html).toContain(
          formatCalories(LOAD_TIER_PROFILES[tierId].calories),
        );
      }

      // Full-document PrivateLink -> /{locale}/profile
      expect(html).toContain('data-slot="personal-cabinet-cta"');
      expect(html).toContain(`href="/${locale}/profile"`);
      expect(html).toContain('data-full-document-link="true"');
      expect(html).toContain(escapeHtml(messages.Home.personalCabinet.cta));

      // WebGL <canvas>, optimized studio plate, calibrated Leica SVG HUD & callouts
      expect(html).toContain("<canvas");
      expect(html).toContain('data-slot="cabinet-webgl-canvas"');
      expect(html).toContain(VISUAL_ASSETS.cabinetNutrition.src);
      expect(html).toContain(escapeHtml(messages.Visuals.cabinetNutritionAlt));
      expect(html).toContain('data-slot="cabinet-hud-overlay"');
      expect(html).toContain('data-slot="cabinet-leica-aperture"');
      expect(html).toContain('data-slot="aperture-arc-protein"');
      expect(html).toContain('data-slot="aperture-arc-carbs"');
      expect(html).toContain('data-slot="aperture-arc-fats"');
      expect(html).toContain('data-slot="cabinet-callout-steak"');
      expect(html).toContain('data-slot="cabinet-callout-carafe"');

      // Zero pulsing dots, zero glassmorphism, zero unresolved i18n keys
      expect(html).not.toContain("animate-pulse");
      expect(html).not.toContain("animate-ping");
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
      expect(html).not.toContain("Home.");
      expect(html).not.toContain("Visuals.");
    },
  );

  it("verifies AZ/EN parity, nutrition-ritual.webp on disk, clean tmp-cabinet removal, pure RSC entry, and strict architectural guardrails", () => {
    expect(collectLeafKeys(az.Home.personalCabinet)).toEqual(
      collectLeafKeys(en.Home.personalCabinet),
    );

    const allStrings = [
      ...collectLeafStrings(az.Home.personalCabinet),
      ...collectLeafStrings(en.Home.personalCabinet),
      az.Visuals.cabinetNutritionAlt,
      en.Visuals.cabinetNutritionAlt,
    ];
    for (const text of allStrings) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
    }

    // Optimized 1600x900 studio base plate exists cleanly on disk & tmp-cabinet is deleted
    const platePath = resolve(
      process.cwd(),
      "public/visuals/cabinet/nutrition-ritual.webp",
    );
    expect(existsSync(platePath)).toBe(true);
    const bytes = statSync(platePath).size;
    expect(bytes).toBeGreaterThan(50_000);
    expect(bytes).toBeLessThan(200_000);
    expect(existsSync(resolve(process.cwd(), "tmp-cabinet"))).toBe(false);

    // Exact modular directory tree under src/features/home/sections/personal-cabinet/
    const sectionDir = resolve(
      process.cwd(),
      "src/features/home/sections/personal-cabinet",
    );
    const files = readdirSync(sectionDir).sort();
    expect(files).toEqual([
      "cabinet-data.ts",
      "cabinet-hud-overlay.tsx",
      "cabinet-shaders.ts",
      "cabinet-stage-client.tsx",
      "cabinet-webgl-canvas.tsx",
      "index.ts",
      "personal-cabinet-section.tsx",
      "personal-cabinet.test.ts",
    ]);

    // Pure Server Component entry (no "use client")
    const serverEntry = readFileSync(
      join(sectionDir, "personal-cabinet-section.tsx"),
      "utf8",
    );
    expect(serverEntry).not.toContain('"use client"');
    expect(serverEntry).not.toContain("'use client'");
    expect(serverEntry).toContain('from "@/components/private-link"');

    // Public barrel exports ONLY PersonalCabinetSection
    const barrelSource = readFileSync(join(sectionDir, "index.ts"), "utf8");
    expect(barrelSource.trim()).toBe(
      'export { PersonalCabinetSection } from "@/features/home/sections/personal-cabinet/personal-cabinet-section";',
    );

    // Zero browser storage, zero glassmorphism, zero client Link, zero DB, zero parent traversal
    const forbidden = [
      new RegExp(
        "\\b(local" +
          "Storage|session" +
          "Storage|indexed" +
          "DB|Indexed" +
          "DB)\\b",
      ),
      new RegExp("backdrop" + "-blur"),
      new RegExp("backdrop" + "-filter"),
      new RegExp("liquid-" + "glass-"),
      /next\/link/,
      /@\/i18n\/navigation/,
      /@\/db\//,
      /from\s+["']\.\.\//,
    ];

    for (const file of files) {
      if (file.endsWith(".test.ts")) continue;
      const source = readFileSync(join(sectionDir, file), "utf8");
      for (const pattern of forbidden) {
        expect(
          pattern.test(source),
          `Forbidden pattern ${pattern} in ${file}`,
        ).toBe(false);
      }
    }
  });
});
