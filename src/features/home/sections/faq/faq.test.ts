import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FaqSection } from "@/features/home/sections/faq";
import {
  advanceGymSetCount,
  BASE_HORIZON_MAX_YEAR,
  BASE_HORIZON_MIN_YEAR,
  buildCircadianCurvePath,
  buildCoachFanOutNodes,
  buildProgressionCurvePath,
  calculateEpleyOneRm,
  calculateGymSpeedTelemetry,
  calculateMacroDelta,
  clampStopIndex,
  clampUnit,
  COACH_ROSTER_CHANNEL_COUNT,
  computeRubberbandRatio,
  computeVernierRatioFromClientX,
  DEFAULT_FAQ_STOP_INDEX,
  EXPERIENCE_LEVELS,
  FAQ_SPEC_IDS,
  FAQ_SPECS,
  FAQ_STOP_COUNT,
  FAQ_VERNIER_TICKS,
  formatStopCounter,
  GYM_MAX_SETS,
  GYM_SET_TONNAGE_KG,
  projectVernierMomentumRatio,
  resolveBaseHorizonState,
  resolveCancelSwitchState,
  snapRatioToStopIndex,
  stopIndexToRailRatio,
  VERNIER_TICK_COUNT,
} from "@/features/home/sections/faq/faq-data";
import type { FaqTranslator } from "@/features/home/sections/faq/faq-section";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";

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

describe("Section 08 Leica Vernier rail physics & magnetic clamping math", () => {
  it("clamps stop indices strictly to [0..5] and maps stops to exact rail ratios", () => {
    expect(FAQ_STOP_COUNT).toBe(6);
    expect(DEFAULT_FAQ_STOP_INDEX).toBe(2);
    expect(FAQ_SPECS).toHaveLength(6);

    expect(clampStopIndex(-5)).toBe(0);
    expect(clampStopIndex(0)).toBe(0);
    expect(clampStopIndex(2.4)).toBe(2);
    expect(clampStopIndex(99)).toBe(5);
    expect(clampStopIndex(Number.NaN)).toBe(DEFAULT_FAQ_STOP_INDEX);

    expect(formatStopCounter(0)).toBe("01");
    expect(formatStopCounter(2)).toBe("03");
    expect(formatStopCounter(5)).toBe("06");
    expect(formatStopCounter(99)).toBe("06");

    expect(stopIndexToRailRatio(0)).toBe(0);
    expect(stopIndexToRailRatio(2)).toBeCloseTo(0.4, 6);
    expect(stopIndexToRailRatio(5)).toBe(1);

    expect(snapRatioToStopIndex(-0.4)).toBe(0);
    expect(snapRatioToStopIndex(0)).toBe(0);
    expect(snapRatioToStopIndex(0.19)).toBe(1);
    expect(snapRatioToStopIndex(0.41)).toBe(2);
    expect(snapRatioToStopIndex(0.89)).toBe(4);
    expect(snapRatioToStopIndex(0.95)).toBe(5);
    expect(snapRatioToStopIndex(1.8)).toBe(5);
    expect(snapRatioToStopIndex(Number.NaN)).toBe(DEFAULT_FAQ_STOP_INDEX);
  });

  it("handles pointer-x conversion, rubber-band tension, momentum projection, and 121-tick vernier scale", () => {
    expect(clampUnit(-1)).toBe(0);
    expect(clampUnit(0.5)).toBe(0.5);
    expect(clampUnit(3)).toBe(1);
    expect(clampUnit(Number.NaN)).toBe(0);

    expect(computeVernierRatioFromClientX(150, 100, 200)).toBeCloseTo(0.25, 6);
    expect(computeVernierRatioFromClientX(100, 100, 0)).toBeCloseTo(0.4, 6);

    // 1:1 tracking inside [0, 1], progressive soft resistance outside
    expect(computeRubberbandRatio(0.4)).toBe(0.4);
    const leftOvershoot = computeRubberbandRatio(-0.5);
    expect(leftOvershoot).toBeLessThan(0);
    expect(leftOvershoot).toBeGreaterThan(-0.061);
    const rightOvershoot = computeRubberbandRatio(1.5);
    expect(rightOvershoot).toBeGreaterThan(1);
    expect(rightOvershoot).toBeLessThan(1.061);

    // Momentum projection advances flick in velocity direction and stays clamped
    const flickForward = projectVernierMomentumRatio(0.4, 1.8);
    expect(flickForward).toBeGreaterThan(0.4);
    expect(flickForward).toBeLessThanOrEqual(1);
    const flickBackward = projectVernierMomentumRatio(0.4, -1.8);
    expect(flickBackward).toBeLessThan(0.4);
    expect(flickBackward).toBeGreaterThanOrEqual(0);
    expect(projectVernierMomentumRatio(0.95, 10)).toBe(1);
    expect(projectVernierMomentumRatio(0.05, -10)).toBe(0);

    // 121 ticks with 6 major stops evenly distributed at 0, 24, 48, 72, 96, 120
    expect(FAQ_VERNIER_TICKS).toHaveLength(VERNIER_TICK_COUNT);
    expect(VERNIER_TICK_COUNT).toBe(121);
    const majorTicks = FAQ_VERNIER_TICKS.filter((t) => t.kind === "major");
    expect(majorTicks.map((t) => t.index)).toEqual([0, 24, 48, 72, 96, 120]);
    expect(majorTicks.map((t) => t.stopIndex)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe("Section 08 live micro-instrument deterministic math", () => {
  it("keeps Base $0 horizon locked flat at $0.00 across 2026..2036", () => {
    expect(resolveBaseHorizonState(2020)).toEqual({
      year: BASE_HORIZON_MIN_YEAR,
      elapsedYears: 0,
      progressRatio: 0,
      monthlyCostUsd: 0,
      formattedMonthlyCost: "$0.00",
      atlasActive: true,
      baseLogActive: true,
    });

    expect(resolveBaseHorizonState(2031)).toEqual({
      year: 2031,
      elapsedYears: 5,
      progressRatio: 0.5,
      monthlyCostUsd: 0,
      formattedMonthlyCost: "$0.00",
      atlasActive: true,
      baseLogActive: true,
    });

    expect(resolveBaseHorizonState(2050)).toEqual({
      year: BASE_HORIZON_MAX_YEAR,
      elapsedYears: 10,
      progressRatio: 1,
      monthlyCostUsd: 0,
      formattedMonthlyCost: "$0.00",
      atlasActive: true,
      baseLogActive: true,
    });
  });

  it("keeps 1-click cancel state penalty-free with retained data", () => {
    expect(resolveCancelSwitchState(false)).toEqual({
      isCancelled: false,
      penaltyUsd: 0,
      formattedPenalty: "$0",
      accessThroughCycleEnd: true,
      dataRetained: true,
    });

    expect(resolveCancelSwitchState(true)).toEqual({
      isCancelled: true,
      penaltyUsd: 0,
      formattedPenalty: "$0",
      accessThroughCycleEnd: true,
      dataRetained: true,
    });
  });

  it("computes heavy training vs rest macro deltas and valid circadian SVG Bezier curves", () => {
    expect(calculateMacroDelta("heavy")).toEqual({
      mode: "heavy",
      proteinG: 195,
      carbsG: 340,
      fatsG: 68,
      calories: 2752,
      carbsDeltaFromRestG: 95,
      fatsDeltaFromHeavyG: 0,
    });

    expect(calculateMacroDelta("rest")).toEqual({
      mode: "rest",
      proteinG: 195,
      carbsG: 245,
      fatsG: 78,
      calories: 2462,
      carbsDeltaFromRestG: 0,
      fatsDeltaFromHeavyG: 10,
    });

    const heavyCurve = buildCircadianCurvePath("heavy");
    const restCurve = buildCircadianCurvePath("rest");

    expect(heavyCurve.linePath.startsWith("M ")).toBe(true);
    expect(restCurve.linePath.startsWith("M ")).toBe(true);
    expect(heavyCurve.linePath).not.toBe(restCurve.linePath);
    // Identical cubic segment topology guarantees clean Framer Motion path morphing
    expect(heavyCurve.linePath.match(/ C /g)?.length).toBe(4);
    expect(restCurve.linePath.match(/ C /g)?.length).toBe(4);
    // Heavy training peak rises higher (smaller SVG y coordinate) than rest day
    expect(heavyCurve.peakPoint.y).toBeLessThan(restCurve.peakPoint.y);
  });

  it("generates distinct progression curves with identical cubic topology across all 3 experience levels", () => {
    const curves = EXPERIENCE_LEVELS.map((level) =>
      buildProgressionCurvePath(level),
    );
    const paths = curves.map((curve) => curve.linePath);
    expect(new Set(paths).size).toBe(3);

    for (const curve of curves) {
      expect(curve.points).toHaveLength(7);
      expect(curve.linePath.match(/ C /g)?.length).toBe(6);
      for (const pt of curve.points) {
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
      }
    }
  });

  it("computes Epley 1RM (116.7 kg), +500 kg tonnage per set, and 5-set reset loop accurately", () => {
    expect(calculateEpleyOneRm(100, 5)).toBe(116.7);
    expect(calculateEpleyOneRm(100, 1)).toBe(100);
    expect(calculateEpleyOneRm(0, 5)).toBe(0);
    expect(calculateEpleyOneRm(Number.NaN, 5)).toBe(0);

    expect(calculateGymSpeedTelemetry(0)).toEqual({
      setsLogged: 0,
      maxSets: GYM_MAX_SETS,
      tonnageKg: 0,
      estimatedOneRmKg: 0,
      progressRatio: 0,
      isAtCap: false,
    });

    expect(calculateGymSpeedTelemetry(1)).toEqual({
      setsLogged: 1,
      maxSets: GYM_MAX_SETS,
      tonnageKg: GYM_SET_TONNAGE_KG,
      estimatedOneRmKg: 116.7,
      progressRatio: 0.2,
      isAtCap: false,
    });

    expect(calculateGymSpeedTelemetry(5)).toEqual({
      setsLogged: 5,
      maxSets: GYM_MAX_SETS,
      tonnageKg: 2500,
      estimatedOneRmKg: 116.7,
      progressRatio: 1,
      isAtCap: true,
    });

    expect(advanceGymSetCount(0)).toBe(1);
    expect(advanceGymSetCount(4)).toBe(5);
    expect(advanceGymSetCount(5)).toBe(0);
  });

  it("expands Coach & Lab architectural fan-out from 1 active athlete channel to 12 parallel channels", () => {
    const single = buildCoachFanOutNodes("single");
    const roster = buildCoachFanOutNodes("roster");

    expect(single.activeCount).toBe(1);
    expect(single.channels).toHaveLength(COACH_ROSTER_CHANNEL_COUNT);
    expect(single.channels.filter((ch) => ch.active)).toHaveLength(1);

    expect(roster.activeCount).toBe(12);
    expect(roster.channels).toHaveLength(COACH_ROSTER_CHANNEL_COUNT);
    expect(roster.channels.filter((ch) => ch.active)).toHaveLength(12);

    for (const channel of roster.channels) {
      expect(channel.path.startsWith("M ")).toBe(true);
      expect(channel.path).toContain(" C ");
    }
  });
});

describe("Section 08 SSR, AZ/EN parity, and anti-slop safety invariants", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders chapter 08, non-slop heading, default 03/06 nutrition curve, all 6 Vernier stops, and zero accordions/WebGL/glass in %s",
    (locale: Locale, messages) => {
      const t = createScopedTranslator<FaqTranslator>(messages.Home.faq);

      const html = renderToStaticMarkup(
        createElement(FaqSection, { locale, t }),
      );

      // Section landmark, locked proportion, chapter 08, exact Porsche-spec heading
      expect(html).toContain('id="faq"');
      expect(html).toContain('data-slot="faq"');
      expect(html).toContain("lg:min-h-[clamp(680px,92svh,860px)]");
      expect(html).toContain('data-slot="faq-chapter"');
      expect(html).toContain(">08<");
      expect(html).toContain(escapeHtml(messages.Home.faq.heading));
      expect(html).toContain('data-active-index="03"');
      expect(html).toContain('data-active-spec="nutritionAdaptive"');
      expect(html).toContain(">03<");
      expect(html).toContain("06");

      // Default Stop 03 Nutrition Adaptation live instrument rendered in SSR
      expect(html).toContain('data-slot="faq-instrument-nutrition"');
      expect(html).toContain('data-slot="faq-nutrition-curve-path"');
      expect(html).toContain("195g");
      expect(html).toContain("340g");
      expect(html).toContain("+95g");
      expect(html).toContain("68g");
      expect(html).toContain("06:00");
      expect(html).toContain("14:00");
      expect(html).toContain("22:00");
      expect(html).toContain(
        escapeHtml(messages.Home.faq.stops.nutritionAdaptive.headline),
      );

      // Bottom full-width Leica Vernier Rail with all 6 accessible stops
      expect(html).toContain('data-slot="faq-vernier-rail"');
      expect(html).toContain('data-slot="faq-vernier-needle"');
      expect(html).toContain('role="tablist"');
      expect(html).toContain('role="tabpanel"');
      for (const specId of FAQ_SPEC_IDS) {
        expect(html).toContain(`data-spec-id="${specId}"`);
        expect(html).toContain(
          escapeHtml(messages.Home.faq.stops[specId].railLabel),
        );
      }

      // Render every stop via defaultStopIndex to verify all 6 instruments in SSR
      const baseHtml = renderToStaticMarkup(
        createElement(FaqSection, { locale, t, defaultStopIndex: 0 }),
      );
      expect(baseHtml).toContain('data-slot="faq-instrument-base"');
      expect(baseHtml).toContain("$0.00");

      const cancelHtml = renderToStaticMarkup(
        createElement(FaqSection, { locale, t, defaultStopIndex: 1 }),
      );
      expect(cancelHtml).toContain('data-slot="faq-instrument-cancel"');
      expect(cancelHtml).toContain("$0");

      const expHtml = renderToStaticMarkup(
        createElement(FaqSection, { locale, t, defaultStopIndex: 3 }),
      );
      expect(expHtml).toContain('data-slot="faq-instrument-experience"');
      expect(expHtml).toContain('data-slot="faq-experience-curve-path"');

      const speedHtml = renderToStaticMarkup(
        createElement(FaqSection, { locale, t, defaultStopIndex: 4 }),
      );
      expect(speedHtml).toContain('data-slot="faq-instrument-speed"');
      expect(speedHtml).toContain("116.7");
      expect(speedHtml).toContain("&lt; 1.2s");

      const coachHtml = renderToStaticMarkup(
        createElement(FaqSection, { locale, t, defaultStopIndex: 5 }),
      );
      expect(coachHtml).toContain('data-slot="faq-instrument-coach"');
      expect(coachHtml).toContain(`href="/${locale}/programs"`);
      expect(coachHtml).toContain('data-full-document-link="true"');

      // Strict negative assertions across all rendered states
      const allRendered = [
        html,
        baseHtml,
        cancelHtml,
        expHtml,
        speedHtml,
        coachHtml,
      ].join("\n");

      expect(allRendered).not.toContain("<canvas");
      expect(allRendered).not.toContain("<details");
      expect(allRendered).not.toContain("<summary");
      expect(allRendered).not.toContain("backdrop-blur");
      expect(allRendered).not.toContain("liquid-glass");
      expect(allRendered).not.toContain("animate-pulse");
      expect(allRendered).not.toContain("animate-ping");
      expect(allRendered).not.toContain("APEXPRO");
      expect(allRendered).not.toContain("Home.");

      const upperHtml = allRendered.toUpperCase();
      for (const banned of [
        "SYSTEM VERIFICATION",
        "SYSTEM PROTOCOL",
        "INTERACTIVE PROOF",
        "PROTOCOL //",
        "TEST //",
        "NEURAL",
        "QUANTUM",
      ]) {
        expect(upperHtml).not.toContain(banned);
      }
    },
  );

  it("enforces AZ/EN leaf-key parity, zero em-dashes, exact 7-file tree, pure RSC entry, and clean boundaries", () => {
    expect(collectLeafKeys(az.Home.faq)).toEqual(collectLeafKeys(en.Home.faq));

    const allStrings = [
      ...collectLeafStrings(az.Home.faq),
      ...collectLeafStrings(en.Home.faq),
    ];
    for (const text of allStrings) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
      expect(text, `Duplicate APEXPRO brand in "${text}"`).not.toContain(
        "APEXPRO",
      );
      const upper = text.toUpperCase();
      for (const banned of [
        "SYSTEM VERIFICATION",
        "SYSTEM PROTOCOL",
        "INTERACTIVE PROOF",
        "PROTOCOL //",
        "TEST //",
        "NEURAL",
        "QUANTUM",
      ]) {
        expect(
          upper,
          `Banned AI-slop phrase "${banned}" in "${text}"`,
        ).not.toContain(banned);
      }
    }

    const sectionDir = resolve(process.cwd(), "src/features/home/sections/faq");
    const files = readdirSync(sectionDir).sort();
    expect(files).toEqual([
      "faq-bench-client.tsx",
      "faq-data.ts",
      "faq-instruments.tsx",
      "faq-section.tsx",
      "faq-vernier-rail.tsx",
      "faq.test.ts",
      "index.ts",
    ]);

    // Pure Server Component entry (no "use client")
    const serverEntry = readFileSync(
      join(sectionDir, "faq-section.tsx"),
      "utf8",
    );
    expect(serverEntry).not.toContain('"use client"');
    expect(serverEntry).not.toContain("'use client'");

    // Barrel exports ONLY FaqSection
    const barrelSource = readFileSync(join(sectionDir, "index.ts"), "utf8");
    expect(barrelSource.trim()).toBe(
      'export { FaqSection } from "@/features/home/sections/faq/faq-section";',
    );

    // Zero browser storage, zero glassmorphism, zero WebGL/canvas, zero client Link, zero DB, zero parent traversal, zero eslint-disable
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
      /<canvas\b/i,
      /\bwebgl\b/i,
      /next\/link/,
      /@\/i18n\/navigation/,
      /@\/db\//,
      /from\s+["']\.\.\//,
      /eslint-disable/,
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
