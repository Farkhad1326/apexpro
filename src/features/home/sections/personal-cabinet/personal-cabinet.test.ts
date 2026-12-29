import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  buildOpticalDialTicks,
  computeBowlLensRotation,
  computeMacroCaloricBreakdown,
  computeOpticalRingCalibration,
  computeTrainingDayDelta,
  DEFAULT_TRAINING_DAY,
  formatCalories,
  formatMacroGrams,
  formatSignedKcalDelta,
  MACRO_KEYS,
  MACRO_STROKE_COLORS,
  OPTICAL_ARC_GAP_DEG,
  OPTICAL_DIAL_TICK_COUNT,
  OPTICAL_LENS_DETENT_DEG,
  OPTICAL_RING_CIRCUMFERENCE,
  OPTICAL_TOTAL_ARC_SWEEP_DEG,
  TRAINING_DAY_IDS,
  TRAINING_DAY_PROFILES,
} from "@/features/home/sections/personal-cabinet/nutrition-math";
import type {
  PersonalCabinetTranslator,
  PersonalCabinetVisualsTranslator,
} from "@/features/home/sections/personal-cabinet/personal-cabinet-section";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";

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
    quality?: number;
    className?: string;
  }) => createElement("img", { src, alt, width, height, className }),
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

describe("Section 05 pure Adaptive Nutrition & Leica optical macro ring math", () => {
  it("defines exact calibrated telemetry profiles across recovery < upper < heavy", () => {
    expect(TRAINING_DAY_IDS).toEqual(["recovery", "upper", "heavy"]);
    expect(DEFAULT_TRAINING_DAY).toBe("upper");

    expect(TRAINING_DAY_PROFILES.recovery).toMatchObject({
      calories: 2250,
      proteinG: 180,
      carbsG: 190,
      fatsG: 86,
      hydrationL: "2.8L",
      creatineG: 5,
      imageSrc: "/images/nutrition/recovery-bowl.png",
    });

    expect(TRAINING_DAY_PROFILES.upper).toMatchObject({
      calories: 2650,
      proteinG: 185,
      carbsG: 295,
      fatsG: 74,
      hydrationL: "3.2L",
      creatineG: 5,
      highlightedMacro: "carbs",
      imageSrc: "/images/nutrition/upper-body-bowl.png",
    });

    expect(TRAINING_DAY_PROFILES.heavy).toMatchObject({
      calories: 3100,
      proteinG: 200,
      carbsG: 410,
      fatsG: 72,
      hydrationL: "3.8L",
      creatineG: 5,
      highlightedMacro: "carbs",
      imageSrc: "/images/nutrition/heavy-leg-bowl.png",
    });
  });

  it("computes exact caloric shares summing to 1.0 and integer percentages summing to 100", () => {
    for (const dayId of TRAINING_DAY_IDS) {
      const profile = TRAINING_DAY_PROFILES[dayId];
      const breakdown = computeMacroCaloricBreakdown(profile);

      expect(breakdown.proteinKcal).toBe(profile.proteinG * 4);
      expect(breakdown.carbsKcal).toBe(profile.carbsG * 4);
      expect(breakdown.fatsKcal).toBe(profile.fatsG * 9);
      expect(breakdown.totalMacroKcal).toBe(
        breakdown.proteinKcal + breakdown.carbsKcal + breakdown.fatsKcal,
      );

      const ratioSum =
        breakdown.ratios.protein +
        breakdown.ratios.carbs +
        breakdown.ratios.fats;
      expect(ratioSum).toBeCloseTo(1, 10);

      const pctSum =
        breakdown.percentages.protein +
        breakdown.percentages.carbs +
        breakdown.percentages.fats;
      expect(pctSum).toBe(100);
    }

    // Carbs share rises monotonically from recovery -> upper -> heavy
    const recoveryShare = computeMacroCaloricBreakdown(
      TRAINING_DAY_PROFILES.recovery,
    ).ratios.carbs;
    const upperShare = computeMacroCaloricBreakdown(TRAINING_DAY_PROFILES.upper)
      .ratios.carbs;
    const heavyShare = computeMacroCaloricBreakdown(TRAINING_DAY_PROFILES.heavy)
      .ratios.carbs;

    expect(recoveryShare).toBeLessThan(upperShare);
    expect(upperShare).toBeLessThan(heavyShare);

    // Defensive zero/NaN handling
    const zeroed = computeMacroCaloricBreakdown({
      proteinG: Number.NaN,
      carbsG: -10,
      fatsG: 0,
    });
    expect(
      zeroed.percentages.protein +
        zeroed.percentages.carbs +
        zeroed.percentages.fats,
    ).toBe(100);
  });

  it("computes 3 proportional SVG arcs summing strictly to 360 - 3*gap degrees with exact stroke colors and dash lengths", () => {
    expect(OPTICAL_ARC_GAP_DEG).toBe(4);
    expect(OPTICAL_TOTAL_ARC_SWEEP_DEG).toBe(348);

    for (const dayId of TRAINING_DAY_IDS) {
      const cal = computeOpticalRingCalibration(dayId);
      expect(cal.segments).toHaveLength(3);

      const [protein, carbs, fats] = cal.segments;
      expect(protein.key).toBe("protein");
      expect(carbs.key).toBe("carbs");
      expect(fats.key).toBe("fats");

      expect(protein.stroke).toBe(MACRO_STROKE_COLORS.protein);
      expect(carbs.stroke).toBe(MACRO_STROKE_COLORS.carbs);
      expect(fats.stroke).toBe(MACRO_STROKE_COLORS.fats);

      // Total sweep equals 360 - 3 * 4 = 348 degrees
      const sweepSum = protein.sweepDeg + carbs.sweepDeg + fats.sweepDeg;
      expect(sweepSum).toBeCloseTo(OPTICAL_TOTAL_ARC_SWEEP_DEG, 10);

      // Exact 4-degree optical gaps between adjacent arcs and closing gap back to start
      expect(carbs.startDeg - protein.endDeg).toBeCloseTo(
        OPTICAL_ARC_GAP_DEG,
        10,
      );
      expect(fats.startDeg - carbs.endDeg).toBeCloseTo(OPTICAL_ARC_GAP_DEG, 10);
      expect(protein.startDeg + 360 - fats.endDeg).toBeCloseTo(
        OPTICAL_ARC_GAP_DEG,
        10,
      );

      // Arc lengths and dashOffsets are finite and sum cleanly to usable circumference
      const lengthSum = protein.arcLength + carbs.arcLength + fats.arcLength;
      expect(lengthSum).toBeCloseTo(
        (OPTICAL_TOTAL_ARC_SWEEP_DEG / 360) * OPTICAL_RING_CIRCUMFERENCE,
        6,
      );
      for (const seg of cal.segments) {
        expect(seg.dashOffset).toBeCloseTo(
          OPTICAL_RING_CIRCUMFERENCE - seg.arcLength,
          6,
        );
      }
    }
  });

  it("generates exactly 72 Leica optical ticks with 4 cardinal crosshairs at 12, 3, 6, and 9 o'clock", () => {
    const ticks = buildOpticalDialTicks();
    expect(ticks).toHaveLength(OPTICAL_DIAL_TICK_COUNT);
    expect(ticks).toHaveLength(72);

    const cardinals = ticks.filter((tick) => tick.isCardinal);
    expect(cardinals).toHaveLength(4);
    expect(cardinals.map((tick) => tick.angleDeg)).toEqual([-90, 0, 90, 180]);
  });

  it("computes training-day deltas, +/- 8 deg lens-detent rotations, and tabular formatters accurately", () => {
    expect(computeTrainingDayDelta("recovery", "upper")).toEqual({
      caloriesDelta: -400,
      proteinDeltaG: -5,
      carbsDeltaG: -105,
      fatsDeltaG: 12,
    });
    expect(computeTrainingDayDelta("upper", "upper").caloriesDelta).toBe(0);
    expect(computeTrainingDayDelta("heavy", "upper")).toEqual({
      caloriesDelta: 450,
      proteinDeltaG: 15,
      carbsDeltaG: 115,
      fatsDeltaG: -2,
    });

    expect(computeBowlLensRotation("upper", "upper")).toBe(0);
    expect(computeBowlLensRotation("recovery", "upper")).toBe(
      -OPTICAL_LENS_DETENT_DEG,
    );
    expect(computeBowlLensRotation("heavy", "upper")).toBe(
      OPTICAL_LENS_DETENT_DEG,
    );

    expect(formatCalories(2650)).toBe("2,650");
    expect(formatCalories(Number.NaN)).toBe("0");
    expect(formatMacroGrams(295)).toBe("295G");
    expect(formatSignedKcalDelta(450)).toBe("+450 KCAL");
    expect(formatSignedKcalDelta(-400)).toBe("-400 KCAL");
    expect(formatSignedKcalDelta(0)).toBe("0 KCAL");
  });
});

describe("Section 05 (Adaptive Nutrition — Optical Macro Aperture) SSR, localization, studio assets & guardrails", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders Chapter 05, 3-day borderless tablist, default upper-body bowl, 72-tick Leica SVG ring, interactive macro columns, verified public /programs CTA, and zero WebGL/cards/glassmorphism in %s",
    (locale: Locale, messages) => {
      const t = createScopedTranslator<PersonalCabinetTranslator>(
        messages.Home.personalCabinet,
      );
      const visuals = createScopedTranslator<PersonalCabinetVisualsTranslator>(
        messages.Visuals,
      );

      const html = renderToStaticMarkup(
        createElement(PersonalCabinetSection, { locale, t, visuals }),
      );

      // Landmark, Chapter 05, stacked heading, subtitle, zero duplicate APEXPRO logo
      expect(html).toContain('id="personal-cabinet"');
      expect(html).toContain('data-slot="personal-cabinet"');
      expect(html).toContain('data-slot="nutrition-stage"');
      expect(html).toContain('data-active-day="upper"');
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

      // Single-row borderless 3-day selector (role="tablist")
      expect(html).toContain('role="tablist"');
      expect(html).toContain('data-slot="nutrition-day-tablist"');
      for (const dayId of TRAINING_DAY_IDS) {
        expect(html).toContain(`data-training-day-tab="${dayId}"`);
        expect(html).toContain(
          escapeHtml(messages.Home.personalCabinet.days[dayId].label),
        );
      }

      // Concentric Leica optical ring, 72 ticks (4 cardinal + 68 minor), 3 proportional arcs
      expect(html).toContain('data-slot="nutrition-optical-ring"');
      expect(html).toContain('data-slot="nutrition-bowl-aperture"');
      expect(html).toContain('data-slot="nutrition-bowl-vignette"');
      expect(html).toContain('data-slot="nutrition-leica-svg"');
      const cardinalMatches = html.match(/data-tick-kind="cardinal"/g) ?? [];
      const minorMatches = html.match(/data-tick-kind="minor"/g) ?? [];
      expect(cardinalMatches).toHaveLength(4);
      expect(minorMatches).toHaveLength(68);
      for (const macroKey of MACRO_KEYS) {
        expect(html).toContain(`data-slot="nutrition-arc-${macroKey}"`);
        expect(html).toContain(`data-macro-column="${macroKey}"`);
        expect(html).toContain(
          escapeHtml(messages.Home.personalCabinet.macros[macroKey].shortLabel),
        );
      }

      // Default Upper Body Day telemetry + bowl asset + meal label + hydration/creatine
      expect(html).toContain("/images/nutrition/upper-body-bowl.png");
      expect(html).toContain(
        escapeHtml(messages.Visuals.nutritionUpperBowlAlt),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.personalCabinet.days.upper.meal),
      );
      expect(html).toContain("2,650");
      expect(html).toContain("185G");
      expect(html).toContain("295G");
      expect(html).toContain("74G");
      expect(html).toContain("3.2L");
      expect(html).toContain("5G");

      // Verified public full-document CTA -> /{locale}/programs
      expect(html).toContain('data-slot="personal-cabinet-cta"');
      expect(html).toContain(`href="/${locale}/programs"`);
      expect(html).toContain('data-full-document-link="true"');
      expect(html).toContain(escapeHtml(messages.Home.personalCabinet.cta));

      // Zero WebGL <canvas>, zero glassmorphism, zero pulsing dots, zero unresolved i18n keys
      expect(html).not.toContain("<canvas");
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
      expect(html).not.toContain("animate-pulse");
      expect(html).not.toContain("animate-ping");
      expect(html).not.toContain("Home.");
      expect(html).not.toContain("Visuals.");
    },
  );

  it("verifies AZ/EN parity, all 3 generated studio bowl PNGs on disk, obsolete file cleanup, pure RSC entry, and strict guardrails", () => {
    expect(collectLeafKeys(az.Home.personalCabinet)).toEqual(
      collectLeafKeys(en.Home.personalCabinet),
    );

    const allStrings = [
      ...collectLeafStrings(az.Home.personalCabinet),
      ...collectLeafStrings(en.Home.personalCabinet),
      az.Visuals.nutritionRecoveryBowlAlt,
      az.Visuals.nutritionUpperBowlAlt,
      az.Visuals.nutritionHeavyBowlAlt,
      en.Visuals.nutritionRecoveryBowlAlt,
      en.Visuals.nutritionUpperBowlAlt,
      en.Visuals.nutritionHeavyBowlAlt,
    ];
    for (const text of allStrings) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
    }

    // All 3 matched studio bowls exist on disk; obsolete plate removed
    for (const dayId of TRAINING_DAY_IDS) {
      const diskPath = resolve(
        process.cwd(),
        `public${TRAINING_DAY_PROFILES[dayId].imageSrc}`,
      );
      expect(existsSync(diskPath), `Missing studio asset ${diskPath}`).toBe(
        true,
      );
      expect(statSync(diskPath).size).toBeGreaterThan(100_000);
    }
    expect(
      existsSync(
        resolve(process.cwd(), "public/visuals/cabinet/nutrition-ritual.webp"),
      ),
    ).toBe(false);

    // Clean WebGL-free modular directory under src/features/home/sections/personal-cabinet/
    const sectionDir = resolve(
      process.cwd(),
      "src/features/home/sections/personal-cabinet",
    );
    const files = readdirSync(sectionDir).sort();
    expect(files).toEqual([
      "index.ts",
      "nutrition-math.ts",
      "nutrition-optical-ring.tsx",
      "nutrition-stage-client.tsx",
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

    // Barrel exports ONLY PersonalCabinetSection
    const barrelSource = readFileSync(join(sectionDir, "index.ts"), "utf8");
    expect(barrelSource.trim()).toBe(
      'export { PersonalCabinetSection } from "@/features/home/sections/personal-cabinet/personal-cabinet-section";',
    );

    // Zero browser storage, zero WebGL, zero glassmorphism, zero client Link, zero DB, zero parent traversal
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
      /getContext\(["']webgl/,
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
