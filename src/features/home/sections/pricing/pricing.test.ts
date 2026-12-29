import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PricingSection } from "@/features/home/sections/pricing";
import {
  accessLevelToGpuLockState,
  ANNUAL_DISCOUNT_PERCENT,
  ATHLETE_MONTHLY_PRICE_USD,
  BILLING_CADENCES,
  calculateAnnualMonthlyPrice,
  calculateAnnualSavingsUsd,
  calculateAnnualTotalUsd,
  clampUnit,
  DESKTOP_PARTICLE_COUNT,
  easeOutCubic,
  formatUsdAmount,
  isModuleAvailableInTier,
  lerpScalar,
  MOBILE_PARTICLE_COUNT,
  MODULE_ACCESS_MATRIX,
  PRICING_MODULE_IDS,
  PRICING_MODULES,
  PRICING_TIER_IDS,
  PRICING_TIERS,
  resolveModuleAccess,
  resolvePricingParticleCount,
  resolveTierPricing,
  TABLET_PARTICLE_COUNT,
  type PricingModuleId,
} from "@/features/home/sections/pricing/pricing-data";
import {
  buildAllMorphTargets,
  buildAtlasSculptureTarget,
  buildBuilderSculptureTarget,
  buildCapacityFieldTarget,
  buildCoachSyncSculptureTarget,
  buildModuleSculptureTarget,
  buildNutritionSculptureTarget,
  buildParticleMetaBuffer,
  buildVaultSculptureTarget,
  CAPACITY_PEAK_CENTERS_X,
  META_STRIDE_FLOATS,
  resolveMorphTargetKey,
  TARGET_STRIDE_FLOATS,
  type MorphTargetKey,
} from "@/features/home/sections/pricing/pricing-morph-targets";
import type { PricingTranslator } from "@/features/home/sections/pricing/pricing-section";
import {
  clampPricingDpr,
  dampPricingScalar,
  PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE,
  PRICING_PARTICLE_VERTEX_SHADER_SOURCE,
  shouldAnimatePricingWebGL,
} from "@/features/home/sections/pricing/pricing-shaders";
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

type BufferStats = Readonly<{
  count: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  meanX: number;
  meanY: number;
  meanZ: number;
  meanAbsX: number;
  meanAbsY: number;
  meanRadius: number;
  maxAccent: number;
  minAccent: number;
}>;

function analyzeTargetBuffer(buf: Float32Array): BufferStats {
  const count = Math.floor(buf.length / TARGET_STRIDE_FLOATS);
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  let minAccent = Number.POSITIVE_INFINITY;
  let maxAccent = Number.NEGATIVE_INFINITY;
  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  let sumAbsX = 0;
  let sumAbsY = 0;
  let sumRadius = 0;

  for (let i = 0; i < count; i += 1) {
    const base = i * TARGET_STRIDE_FLOATS;
    const x = buf[base] ?? Number.NaN;
    const y = buf[base + 1] ?? Number.NaN;
    const z = buf[base + 2] ?? Number.NaN;
    const accent = buf[base + 3] ?? Number.NaN;

    expect(Number.isFinite(x)).toBe(true);
    expect(Number.isFinite(y)).toBe(true);
    expect(Number.isFinite(z)).toBe(true);
    expect(Number.isFinite(accent)).toBe(true);
    expect(accent).toBeGreaterThanOrEqual(0);
    expect(accent).toBeLessThanOrEqual(1);

    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
    minAccent = Math.min(minAccent, accent);
    maxAccent = Math.max(maxAccent, accent);

    sumX += x;
    sumY += y;
    sumZ += z;
    sumAbsX += Math.abs(x);
    sumAbsY += Math.abs(y);
    sumRadius += Math.hypot(x, y, z);
  }

  return {
    count,
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
    meanX: sumX / count,
    meanY: sumY / count,
    meanZ: sumZ / count,
    meanAbsX: sumAbsX / count,
    meanAbsY: sumAbsY / count,
    meanRadius: sumRadius / count,
    maxAccent,
    minAccent,
  };
}

describe("Section 07 pricing/cadence math and 3x5 module unlock matrix", () => {
  it("computes Base ($0), Athlete ($19 -> $14 -25%, $168/yr, $60 saved), Coach (custom), and edge bounds accurately", () => {
    expect(ATHLETE_MONTHLY_PRICE_USD).toBe(19);
    expect(ANNUAL_DISCOUNT_PERCENT).toBe(25);
    expect(BILLING_CADENCES).toEqual(["monthly", "annual"]);
    expect(PRICING_TIER_IDS).toEqual(["base", "athlete", "coach"]);
    expect(PRICING_TIERS).toHaveLength(3);

    expect(calculateAnnualMonthlyPrice(19, 25)).toBe(14);
    expect(calculateAnnualTotalUsd(14)).toBe(168);
    expect(calculateAnnualSavingsUsd(19, 25)).toBe(60);

    expect(resolveTierPricing("athlete", "annual")).toEqual({
      tierId: "athlete",
      kind: "paid",
      cadence: "annual",
      displayedMonthlyUsd: 14,
      regularMonthlyUsd: 19,
      annualTotalUsd: 168,
      annualSavingsUsd: 60,
      discountPercent: 25,
      isDiscounted: true,
    });

    expect(resolveTierPricing("athlete", "monthly")).toEqual({
      tierId: "athlete",
      kind: "paid",
      cadence: "monthly",
      displayedMonthlyUsd: 19,
      regularMonthlyUsd: 19,
      annualTotalUsd: 168,
      annualSavingsUsd: 60,
      discountPercent: 25,
      isDiscounted: false,
    });

    expect(resolveTierPricing("base", "annual")).toEqual({
      tierId: "base",
      kind: "free",
      cadence: "annual",
      displayedMonthlyUsd: 0,
      regularMonthlyUsd: 0,
      annualTotalUsd: 0,
      annualSavingsUsd: 0,
      discountPercent: 0,
      isDiscounted: false,
    });

    expect(resolveTierPricing("coach", "annual")).toEqual({
      tierId: "coach",
      kind: "custom",
      cadence: "annual",
      displayedMonthlyUsd: null,
      regularMonthlyUsd: null,
      annualTotalUsd: null,
      annualSavingsUsd: 0,
      discountPercent: 0,
      isDiscounted: false,
    });

    // Edge cases & clamping
    expect(calculateAnnualMonthlyPrice(0, 25)).toBe(0);
    expect(calculateAnnualMonthlyPrice(-20, 25)).toBe(0);
    expect(calculateAnnualMonthlyPrice(Number.NaN, 25)).toBe(0);
    expect(calculateAnnualTotalUsd(-10)).toBe(0);
    expect(calculateAnnualSavingsUsd(Number.NaN)).toBe(0);
    expect(formatUsdAmount(14.4)).toBe("$14");
    expect(formatUsdAmount(-5)).toBe("$0");
    expect(formatUsdAmount(Number.NaN)).toBe("$0");
    expect(clampUnit(-1)).toBe(0);
    expect(clampUnit(2)).toBe(1);
    expect(clampUnit(Number.NaN)).toBe(0);
    expect(lerpScalar(10, 20, 0.5)).toBe(15);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 6);
    expect(easeOutCubic(1)).toBe(1);
  });

  it("enforces the exact 3 tiers x 5 modules unlock matrix and GPU lock-state grading", () => {
    expect(PRICING_MODULE_IDS).toEqual([
      "atlas",
      "builder",
      "nutrition",
      "vault",
      "coachSync",
    ]);
    expect(PRICING_MODULES).toHaveLength(5);

    // 01 Base: Atlas full, PR Vault baseline, Builder/Nutrition/CoachSync locked
    expect(MODULE_ACCESS_MATRIX.base).toEqual({
      atlas: "full",
      builder: "locked",
      nutrition: "locked",
      vault: "baseline",
      coachSync: "locked",
    });
    expect(resolveModuleAccess("base", "atlas")).toBe("full");
    expect(resolveModuleAccess("base", "vault")).toBe("baseline");
    expect(isModuleAvailableInTier("base", "atlas")).toBe(true);
    expect(isModuleAvailableInTier("base", "vault")).toBe(true);
    expect(isModuleAvailableInTier("base", "builder")).toBe(false);
    expect(isModuleAvailableInTier("base", "nutrition")).toBe(false);
    expect(isModuleAvailableInTier("base", "coachSync")).toBe(false);

    // 02 Athlete: 01-04 full, 05 Coach Sync locked
    expect(MODULE_ACCESS_MATRIX.athlete).toEqual({
      atlas: "full",
      builder: "full",
      nutrition: "full",
      vault: "full",
      coachSync: "locked",
    });
    expect(isModuleAvailableInTier("athlete", "builder")).toBe(true);
    expect(isModuleAvailableInTier("athlete", "nutrition")).toBe(true);
    expect(isModuleAvailableInTier("athlete", "coachSync")).toBe(false);

    // 03 Coach & Lab: all 5 fully unlocked
    for (const moduleId of PRICING_MODULE_IDS) {
      expect(resolveModuleAccess("coach", moduleId)).toBe("full");
      expect(isModuleAvailableInTier("coach", moduleId)).toBe(true);
    }

    // GPU lock-state scalar mapping
    expect(accessLevelToGpuLockState("full")).toBe(1);
    expect(accessLevelToGpuLockState("baseline")).toBe(0.55);
    expect(accessLevelToGpuLockState("locked")).toBe(0);

    // Adaptive particle budget tiers
    expect(resolvePricingParticleCount(375)).toBe(MOBILE_PARTICLE_COUNT);
    expect(resolvePricingParticleCount(820)).toBe(TABLET_PARTICLE_COUNT);
    expect(resolvePricingParticleCount(1440)).toBe(DESKTOP_PARTICLE_COUNT);
  });
});

describe("Section 07 deterministic 3D morph target generators & GLSL shader guards", () => {
  it("generates finite, deterministic point buffers for all 6 resting capacity fields and all 5 bespoke 3D sculptures", () => {
    const sampleCount = 1800;

    // Meta buffer determinism & bounds
    const metaA = buildParticleMetaBuffer(sampleCount);
    const metaB = buildParticleMetaBuffer(sampleCount);
    expect(metaA.length).toBe(sampleCount * META_STRIDE_FLOATS);
    expect(Array.from(metaA)).toEqual(Array.from(metaB));
    expect(buildParticleMetaBuffer(0).length).toBe(0);
    expect(buildParticleMetaBuffer(-5).length).toBe(0);

    // Target key resolution
    expect(resolveMorphTargetKey("athlete", "annual", null)).toBe(
      "field:athlete:annual",
    );
    expect(resolveMorphTargetKey("base", "monthly", "nutrition")).toBe(
      "module:nutrition",
    );

    const allTargets = buildAllMorphTargets(sampleCount);
    const targetKeys = Object.keys(allTargets) as MorphTargetKey[];
    expect(targetKeys).toHaveLength(11);

    const statsMap = {} as Record<MorphTargetKey, BufferStats>;
    for (const key of targetKeys) {
      const buf = allTargets[key];
      expect(buf.length).toBe(sampleCount * TARGET_STRIDE_FLOATS);
      statsMap[key] = analyzeTargetBuffer(buf);
    }

    // Determinism spot-check
    expect(Array.from(buildAtlasSculptureTarget(400))).toEqual(
      Array.from(buildModuleSculptureTarget(400, "atlas")),
    );
    expect(Array.from(buildBuilderSculptureTarget(400))).toEqual(
      Array.from(buildModuleSculptureTarget(400, "builder")),
    );
    expect(Array.from(buildNutritionSculptureTarget(400))).toEqual(
      Array.from(buildModuleSculptureTarget(400, "nutrition")),
    );
    expect(Array.from(buildVaultSculptureTarget(400))).toEqual(
      Array.from(buildModuleSculptureTarget(400, "vault")),
    );
    expect(Array.from(buildCoachSyncSculptureTarget(400))).toEqual(
      Array.from(buildModuleSculptureTarget(400, "coachSync")),
    );
    expect(buildCapacityFieldTarget(0, "base", "annual").length).toBe(0);

    // Resting field physics: Annual stretches Z depth significantly deeper than Monthly
    const annualZSpan =
      statsMap["field:athlete:annual"].maxZ -
      statsMap["field:athlete:annual"].minZ;
    const monthlyZSpan =
      statsMap["field:athlete:monthly"].maxZ -
      statsMap["field:athlete:monthly"].minZ;
    expect(annualZSpan).toBeGreaterThan(monthlyZSpan * 1.75);

    // Resting field tiers: Coach upper sync plane raises maxY above Base; Athlete has higher peak accent than Base
    expect(statsMap["field:coach:annual"].maxY).toBeGreaterThan(
      statsMap["field:base:annual"].maxY + 0.35,
    );
    expect(statsMap["field:athlete:annual"].maxAccent).toBeGreaterThan(0.85);
    expect(statsMap["field:base:annual"].maxAccent).toBeLessThan(0.55);

    // Resting field covers all 5 peak columns symmetrically
    expect(CAPACITY_PEAK_CENTERS_X).toEqual([-1.6, -0.8, 0.0, 0.8, 1.6]);
    expect(statsMap["field:athlete:annual"].minX).toBeLessThan(-1.8);
    expect(statsMap["field:athlete:annual"].maxX).toBeGreaterThan(1.8);

    // All 5 module 3D sculptures exhibit genuinely distinct geometric signatures
    const sculptureIds: readonly PricingModuleId[] = PRICING_MODULE_IDS;
    const signatures = sculptureIds.map((id) => {
      const s = statsMap[`module:${id}`];
      return {
        id,
        spanX: s.maxX - s.minX,
        spanY: s.maxY - s.minY,
        spanZ: s.maxZ - s.minZ,
        meanAbsX: s.meanAbsX,
        meanAbsY: s.meanAbsY,
        meanRadius: s.meanRadius,
      };
    });

    for (let i = 0; i < signatures.length; i += 1) {
      for (let j = i + 1; j < signatures.length; j += 1) {
        const a = signatures[i]!;
        const b = signatures[j]!;
        const geometricDelta =
          Math.abs(a.spanX - b.spanX) +
          Math.abs(a.spanY - b.spanY) +
          Math.abs(a.spanZ - b.spanZ) +
          Math.abs(a.meanAbsX - b.meanAbsX) * 2 +
          Math.abs(a.meanAbsY - b.meanAbsY) * 2 +
          Math.abs(a.meanRadius - b.meanRadius) * 2;
        expect(
          geometricDelta,
          `Sculptures ${a.id} and ${b.id} must be geometrically distinct`,
        ).toBeGreaterThan(0.25);
      }
    }
  });

  it("enforces mandatory #ifdef GL_FRAGMENT_PRECISION_HIGH shader guard and WebGL lifecycle/DPR gates", () => {
    expect(PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE).toContain(
      "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    );
    expect(PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE).toContain(
      "precision highp float;",
    );
    expect(PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE).toContain("#else");
    expect(PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE).toContain(
      "precision mediump float;",
    );
    expect(PRICING_PARTICLE_FRAGMENT_SHADER_SOURCE).toContain("#endif");

    expect(PRICING_PARTICLE_VERTEX_SHADER_SOURCE).toContain(
      "attribute vec3 aFromPos;",
    );
    expect(PRICING_PARTICLE_VERTEX_SHADER_SOURCE).toContain(
      "attribute vec3 aToPos;",
    );
    expect(PRICING_PARTICLE_VERTEX_SHADER_SOURCE).toContain(
      "uniform float uMorph;",
    );
    expect(PRICING_PARTICLE_VERTEX_SHADER_SOURCE).toContain(
      "uniform float uLockState;",
    );
    expect(PRICING_PARTICLE_VERTEX_SHADER_SOURCE).toContain(
      "uniform float uShockwave;",
    );

    expect(clampPricingDpr(Number.NaN)).toBe(1);
    expect(clampPricingDpr(0.5)).toBe(1);
    expect(clampPricingDpr(1.5)).toBe(1.5);
    expect(clampPricingDpr(3.5)).toBe(2);

    expect(
      shouldAnimatePricingWebGL({ prefersReducedMotion: true, hasWebGL: true }),
    ).toBe(false);
    expect(
      shouldAnimatePricingWebGL({
        prefersReducedMotion: false,
        hasWebGL: false,
      }),
    ).toBe(false);
    expect(
      shouldAnimatePricingWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: true,
      }),
    ).toBe(false);
    expect(
      shouldAnimatePricingWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
      }),
    ).toBe(true);

    expect(dampPricingScalar(0, 1, 8, 0.1)).toBeGreaterThan(0.5);
    expect(dampPricingScalar(0.3, 1, 8, 0)).toBe(0.3);
  });
});

describe("Section 07 SSR, AZ/EN parity, and strict architectural invariants", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders chapter 07, cadence toggle, all 3 tiers, all 5 module triggers, WebGL canvas, public /programs CTA, and zero slop in %s",
    (locale: Locale, messages) => {
      const t = createScopedTranslator<PricingTranslator>(
        messages.Home.pricing,
      );

      const html = renderToStaticMarkup(
        createElement(PricingSection, { locale, t }),
      );

      // Section landmark, locked vertical proportion, chapter 07, heading
      expect(html).toContain('id="pricing"');
      expect(html).toContain('data-slot="pricing"');
      expect(html).toContain("lg:min-h-[clamp(760px,100svh,940px)]");
      expect(html).toContain('data-slot="pricing-chapter"');
      expect(html).toContain(">07<");
      expect(html).toContain(escapeHtml(messages.Home.pricing.heading));

      // Row 1: Mechanical cadence radiogroup (Monthly & Annual -25%)
      expect(html).toContain('role="radiogroup"');
      expect(html).toContain('data-slot="pricing-billing-toggle"');
      expect(html).toContain('data-cadence-option="monthly"');
      expect(html).toContain('data-cadence-option="annual"');
      expect(html).toContain(escapeHtml(messages.Home.pricing.billing.monthly));
      expect(html).toContain(escapeHtml(messages.Home.pricing.billing.annual));
      expect(html).toContain("-25%");

      // Row 2: 3 borderless horizontal tier tabs + price readout + public /{locale}/programs CTA
      expect(html).toContain('role="tablist"');
      expect(html).toContain('data-slot="pricing-tier-tabs"');
      for (const tierId of PRICING_TIER_IDS) {
        expect(html).toContain(`data-tier-id="${tierId}"`);
        expect(html).toContain(
          escapeHtml(messages.Home.pricing.tiers[tierId].title),
        );
      }
      expect(html).toContain('data-active-tier="athlete"');
      expect(html).toContain('data-billing-cadence="annual"');
      expect(html).toContain("$14");
      expect(html).toContain("$19");
      expect(html).toContain("$168");
      expect(html).toContain(`href="/${locale}/programs"`);
      expect(html).toContain('data-full-document-link="true"');
      expect(html).toContain('data-slot="pricing-primary-cta"');
      expect(html).toContain(
        escapeHtml(messages.Home.pricing.tiers.athlete.cta),
      );
      expect(html).toContain('data-slot="pricing-micro-note"');
      expect(html).toContain(escapeHtml(messages.Home.pricing.microNote));

      // Row 3: Interactive 5-module calibration strip
      expect(html).toContain('data-slot="pricing-module-strip"');
      for (const moduleId of PRICING_MODULE_IDS) {
        expect(html).toContain(`data-module-id="${moduleId}"`);
        expect(html).toContain(
          escapeHtml(messages.Home.pricing.modules[moduleId].shortLabel),
        );
      }

      // Row 4: Full-width borderless WebGL2 particle canvas + depth markers
      expect(html).toContain("<canvas");
      expect(html).toContain('data-slot="pricing-webgl-canvas"');
      expect(html).toContain('data-slot="pricing-depth-markers"');
      expect(html).toContain("W04");
      expect(html).toContain("W16");
      expect(html).toContain("W52");

      // Zero duplicate APEXPRO logo, zero glassmorphism, zero pulsing dots, zero legacy gyroscope code
      expect(html).not.toContain("APEXPRO");
      expect(html).not.toContain("animate-pulse");
      expect(html).not.toContain("animate-ping");
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
      expect(html).not.toContain("gyroscope");
      expect(html).not.toContain("Home.");

      // Verify Monthly Athlete state ($19, no strikethrough)
      const monthlyHtml = renderToStaticMarkup(
        createElement(PricingSection, {
          locale,
          t,
          defaultTierId: "athlete",
          defaultCadence: "monthly",
        }),
      );
      expect(monthlyHtml).toContain("$19");
      expect(monthlyHtml).not.toContain('data-slot="pricing-strikethrough"');

      // Verify Base tier ($0 + public /{locale}/programs CTA)
      const baseHtml = renderToStaticMarkup(
        createElement(PricingSection, {
          locale,
          t,
          defaultTierId: "base",
        }),
      );
      expect(baseHtml).toContain("$0");
      expect(baseHtml).toContain(`href="/${locale}/programs"`);
      expect(baseHtml).toContain(
        escapeHtml(messages.Home.pricing.tiers.base.cta),
      );

      // Verify Coach & Lab tier (Early Access + public /{locale}/programs CTA)
      const coachHtml = renderToStaticMarkup(
        createElement(PricingSection, {
          locale,
          t,
          defaultTierId: "coach",
        }),
      );
      expect(coachHtml).toContain(
        escapeHtml(messages.Home.pricing.tiers.coach.priceLabel),
      );
      expect(coachHtml).toContain(`href="/${locale}/programs"`);
      expect(coachHtml).toContain(
        escapeHtml(messages.Home.pricing.tiers.coach.cta),
      );
    },
  );

  it("verifies AZ/EN leaf-key parity, zero em-dashes, exact 8-file modular tree, pure RSC entry, and strict safety invariants", () => {
    expect(collectLeafKeys(az.Home.pricing)).toEqual(
      collectLeafKeys(en.Home.pricing),
    );

    const allStrings = [
      ...collectLeafStrings(az.Home.pricing),
      ...collectLeafStrings(en.Home.pricing),
    ];
    for (const text of allStrings) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
      expect(text, `Duplicate APEXPRO brand in "${text}"`).not.toContain(
        "APEXPRO",
      );
    }

    const sectionDir = resolve(
      process.cwd(),
      "src/features/home/sections/pricing",
    );
    const files = readdirSync(sectionDir).sort();
    expect(files).toEqual([
      "index.ts",
      "pricing-data.ts",
      "pricing-morph-targets.ts",
      "pricing-section.tsx",
      "pricing-shaders.ts",
      "pricing-stage-client.tsx",
      "pricing-webgl-canvas.tsx",
      "pricing.test.ts",
    ]);

    // Pure Server Component entry (no "use client")
    const serverEntry = readFileSync(
      join(sectionDir, "pricing-section.tsx"),
      "utf8",
    );
    expect(serverEntry).not.toContain('"use client"');
    expect(serverEntry).not.toContain("'use client'");

    // Barrel exports ONLY PricingSection
    const barrelSource = readFileSync(join(sectionDir, "index.ts"), "utf8");
    expect(barrelSource.trim()).toBe(
      'export { PricingSection } from "@/features/home/sections/pricing/pricing-section";',
    );

    // Zero browser storage, zero glassmorphism, zero legacy gyroscope/orrery, zero client Link, zero DB, zero parent traversal, zero eslint-disable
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
      /eslint-disable/,
      /\bgyroscope\b/i,
      /\borrery\b/i,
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
