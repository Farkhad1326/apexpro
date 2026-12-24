import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import {
  clampAnatomyDpr,
  computeFitScale,
  DESKTOP_PARTICLE_BUDGET,
  FIBER_FRAGMENT_SHADER_SOURCE,
  MOBILE_PARTICLE_BUDGET,
  PARTICLE_FRAGMENT_SHADER_SOURCE,
  PARTICLE_STRIDE_FLOATS,
  PARTICLE_VERTEX_SHADER_SOURCE,
  resolveParticleBudget,
  sampleAnatomyParticles,
  shouldEnableAnatomyWebGL,
} from "@/features/home/sections/training-architecture/anatomy-shaders";
import {
  adjustZoneSets,
  ANATOMY_SET_LIMITS,
  ANATOMY_ZONE_ANCHORS,
  clampZoneSets,
  classifyPixelToZoneIndex,
  classifyPixelToZoneWithWeight,
  computeZoneLoadVector,
  cycleZoneExerciseOffset,
  DEFAULT_TRAINING_MODE,
  evaluateAnatomyZoneWeights,
  getVisibleExercisesForZone,
  hitTestMuscleZone,
  mapContainerPointToPlateUv,
  MUSCLE_ZONE_IDS,
  MUSCLE_ZONE_INDEX,
  normalizeZoneIntensity,
  PRIMARY_CALLOUT_ZONES,
  PROGRAM_ZONE_SETS,
  TRAINING_MODE_CODES,
  TRAINING_MODE_IDS,
  ZONE_EXERCISE_POOLS,
} from "@/features/home/sections/training-architecture/anatomy-zones";
import type {
  TrainingArchitectureTranslator,
  TrainingVisualsTranslator,
} from "@/features/home/sections/training-architecture/training-architecture-section";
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
    className?: string;
    sizes?: string;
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

import { TrainingArchitectureSection } from "@/features/home/sections/training-architecture";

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

describe("Anatomy zone calibration, strict mask separation, load normalization, and exercise cycling", () => {
  it("hit-tests every calibrated bilateral muscle zone accurately and keeps neutral anatomy & void null", () => {
    // Chest (bilateral pectoralis major)
    expect(hitTestMuscleZone(0.416, 0.282)).toBe("chest");
    expect(hitTestMuscleZone(0.584, 0.282)).toBe("chest");

    // Upper Back (bilateral latissimus dorsi flanks + subtle upper trapezius edge; deltoids excluded)
    expect(hitTestMuscleZone(0.364, 0.378)).toBe("upperBack");
    expect(hitTestMuscleZone(0.636, 0.378)).toBe("upperBack");
    expect(hitTestMuscleZone(0.402, 0.176)).toBe("upperBack");
    expect(hitTestMuscleZone(0.598, 0.176)).toBe("upperBack");

    // Deltoids, neck, sternum center, groin, and knees remain neutral titanium-white (null)
    expect(hitTestMuscleZone(0.292, 0.256)).toBeNull();
    expect(hitTestMuscleZone(0.708, 0.256)).toBeNull();
    expect(hitTestMuscleZone(0.5, 0.282)).toBeNull();
    expect(hitTestMuscleZone(0.5, 0.155)).toBeNull();
    expect(hitTestMuscleZone(0.5, 0.598)).toBeNull();
    expect(hitTestMuscleZone(0.41, 0.865)).toBeNull();

    // Arms (bilateral biceps & forearms)
    expect(hitTestMuscleZone(0.264, 0.368)).toBe("arms");
    expect(hitTestMuscleZone(0.736, 0.368)).toBe("arms");
    expect(hitTestMuscleZone(0.208, 0.494)).toBe("arms");
    expect(hitTestMuscleZone(0.792, 0.494)).toBe("arms");

    // Core (central rectus abdominis column)
    expect(hitTestMuscleZone(0.5, 0.456)).toBe("core");

    // Quads (bilateral quadriceps sweeps)
    expect(hitTestMuscleZone(0.396, 0.708)).toBe("quads");
    expect(hitTestMuscleZone(0.604, 0.708)).toBe("quads");

    // Every calibrated anchor dot resolves to its own zone
    for (const zone of MUSCLE_ZONE_IDS) {
      const anchor = ANATOMY_ZONE_ANCHORS[zone];
      expect(hitTestMuscleZone(anchor.x, anchor.y)).toBe(zone);
      expect(classifyPixelToZoneIndex(anchor.x, anchor.y)).toBe(
        MUSCLE_ZONE_INDEX[zone],
      );
      expect(
        classifyPixelToZoneWithWeight(anchor.x, anchor.y).weight,
      ).toBeGreaterThan(0.85);
    }

    // Empty obsidian void & malformed inputs return null / -1
    expect(hitTestMuscleZone(0.04, 0.5)).toBeNull();
    expect(hitTestMuscleZone(0.96, 0.5)).toBeNull();
    expect(hitTestMuscleZone(0.5, 0.04)).toBeNull();
    expect(hitTestMuscleZone(0.5, 0.96)).toBeNull();
    expect(hitTestMuscleZone(Number.NaN, 0.5)).toBeNull();
    expect(hitTestMuscleZone(0.5, Number.POSITIVE_INFINITY)).toBeNull();
    expect(classifyPixelToZoneIndex(0.02, 0.02)).toBe(-1);
  });

  it("enforces strict negative exclusion channels and exact bilateral symmetry across muscle masks", () => {
    // Forearm & bicep coordinates must evaluate to ~0 for chest and upperBack
    const armProbes: readonly (readonly [number, number])[] = [
      [0.208, 0.494],
      [0.792, 0.494],
      [0.264, 0.368],
      [0.736, 0.368],
    ];
    for (const [x, y] of armProbes) {
      const w = evaluateAnatomyZoneWeights(x, y);
      expect(w.chest).toBeLessThan(0.001);
      expect(w.upperBack).toBeLessThan(0.001);
      expect(w.core).toBeLessThan(0.001);
      expect(w.quads).toBeLessThan(0.001);
      expect(w.arms).toBeGreaterThan(0.8);
    }

    // Deltoid caps must evaluate to ~0 for chest, upperBack, and arms
    for (const [x, y] of [
      [0.292, 0.256],
      [0.708, 0.256],
    ] as const) {
      const w = evaluateAnatomyZoneWeights(x, y);
      expect(w.chest).toBeLessThan(0.001);
      expect(w.upperBack).toBeLessThan(0.001);
      expect(w.arms).toBeLessThan(0.001);
    }

    // Center abs must evaluate to ~0 for chest, upperBack, and quads
    const absWeights = evaluateAnatomyZoneWeights(0.5, 0.456);
    expect(absWeights.chest).toBeLessThan(0.001);
    expect(absWeights.upperBack).toBeLessThan(0.001);
    expect(absWeights.quads).toBeLessThan(0.001);
    expect(absWeights.core).toBeGreaterThan(0.95);

    // Sternal midline cleanly separates bilateral pectoralis major lobes
    const sternumWeights = evaluateAnatomyZoneWeights(0.5, 0.282);
    expect(sternumWeights.chest).toBeLessThan(0.001);
    expect(evaluateAnatomyZoneWeights(0.416, 0.282).chest).toBeGreaterThan(
      0.95,
    );

    // Groin & knee boundaries exclude quads cleanly
    expect(evaluateAnatomyZoneWeights(0.5, 0.598).quads).toBeLessThan(0.001);
    expect(evaluateAnatomyZoneWeights(0.41, 0.865).quads).toBeLessThan(0.001);
    expect(evaluateAnatomyZoneWeights(0.59, 0.865).quads).toBeLessThan(0.001);

    // Exact bilateral mirror symmetry for chest, upperBack, quads, and arms
    const symmetryProbes: readonly (readonly [number, number])[] = [
      [0.416, 0.282],
      [0.382, 0.265],
      [0.364, 0.378],
      [0.402, 0.176],
      [0.396, 0.708],
      [0.436, 0.768],
      [0.264, 0.368],
      [0.208, 0.494],
    ];
    for (const [x, y] of symmetryProbes) {
      const left = evaluateAnatomyZoneWeights(x, y);
      const right = evaluateAnatomyZoneWeights(1 - x, y);
      expect(left.chest).toBeCloseTo(right.chest, 6);
      expect(left.upperBack).toBeCloseTo(right.upperBack, 6);
      expect(left.quads).toBeCloseTo(right.quads, 6);
      expect(left.arms).toBeCloseTo(right.arms, 6);
    }
  });

  it("maps container points onto contain-fitted 3:4 anatomical plate UV coordinates", () => {
    // Wider container (1000x800): 3:4 plate fits at 600x800 centered with 200px side margins
    const center = mapContainerPointToPlateUv(500, 400, {
      left: 0,
      top: 0,
      width: 1000,
      height: 800,
    });
    expect(center?.x).toBeCloseTo(0.5, 6);
    expect(center?.y).toBeCloseTo(0.5, 6);

    const leftPlateEdge = mapContainerPointToPlateUv(200, 0, {
      left: 0,
      top: 0,
      width: 1000,
      height: 800,
    });
    expect(leftPlateEdge?.x).toBeCloseTo(0, 6);
    expect(leftPlateEdge?.y).toBeCloseTo(0, 6);

    expect(
      mapContainerPointToPlateUv(10, 10, {
        left: 0,
        top: 0,
        width: 0,
        height: 400,
      }),
    ).toBeNull();
  });

  it("clamps custom weekly sets strictly within [0, 24], keeps arms & core dark in Upper/Lower, and normalizes loads monotonically", () => {
    expect(ANATOMY_SET_LIMITS.min).toBe(0);
    expect(ANATOMY_SET_LIMITS.max).toBe(24);
    expect(ANATOMY_SET_LIMITS.step).toBe(2);

    expect(clampZoneSets(-10)).toBe(0);
    expect(clampZoneSets(0)).toBe(0);
    expect(clampZoneSets(14)).toBe(14);
    expect(clampZoneSets(24)).toBe(24);
    expect(clampZoneSets(42)).toBe(24);
    expect(clampZoneSets(Number.NaN)).toBe(0);
    expect(clampZoneSets(Number.POSITIVE_INFINITY)).toBe(0);

    expect(adjustZoneSets(14, 2)).toBe(16);
    expect(adjustZoneSets(24, 2)).toBe(24);
    expect(adjustZoneSets(0, -2)).toBe(0);
    expect(adjustZoneSets(10, Number.NaN)).toBe(10);

    expect(normalizeZoneIntensity(0)).toBe(0);
    expect(normalizeZoneIntensity(4)).toBeLessThan(0.12);
    expect(normalizeZoneIntensity(12)).toBeGreaterThan(0.55);
    expect(normalizeZoneIntensity(14)).toBeGreaterThan(
      normalizeZoneIntensity(12),
    );
    expect(normalizeZoneIntensity(16)).toBeGreaterThan(
      normalizeZoneIntensity(14),
    );
    expect(normalizeZoneIntensity(24)).toBe(1);

    // Default Upper / Lower 4x matches reference composition (Chest 14, Upper Back 12, Quads 16; Arms & Core dark)
    expect(DEFAULT_TRAINING_MODE).toBe("upperLower");
    expect(PROGRAM_ZONE_SETS.upperLower.chest).toBe(14);
    expect(PROGRAM_ZONE_SETS.upperLower.upperBack).toBe(12);
    expect(PROGRAM_ZONE_SETS.upperLower.quads).toBe(16);
    expect(PROGRAM_ZONE_SETS.upperLower.arms).toBe(0);
    expect(PROGRAM_ZONE_SETS.upperLower.core).toBe(0);

    // Full Body 3x and Custom Builder explicitly assign load to Arms and Core
    expect(PROGRAM_ZONE_SETS.fullBody.arms).toBeGreaterThan(0);
    expect(PROGRAM_ZONE_SETS.fullBody.core).toBeGreaterThan(0);
    expect(PROGRAM_ZONE_SETS.custom.arms).toBeGreaterThan(0);
    expect(PROGRAM_ZONE_SETS.custom.core).toBeGreaterThan(0);

    const vec = computeZoneLoadVector(PROGRAM_ZONE_SETS.upperLower);
    expect(vec).toHaveLength(5);
    for (const v of vec) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    // Arms & Core stay at exact 0 intensity in Upper / Lower 4x
    expect(vec[2]).toBe(0);
    expect(vec[3]).toBe(0);
    // Quads (16) > Chest (14) > Upper Back (12) > Core (0)
    expect(vec[4]).toBeGreaterThan(vec[0]);
    expect(vec[0]).toBeGreaterThan(vec[1]);
    expect(vec[1]).toBeGreaterThan(vec[3]);
  });

  it("cycles curated per-muscle exercise pools cleanly and always returns two distinct lifts", () => {
    for (const zone of MUSCLE_ZONE_IDS) {
      const poolLen = ZONE_EXERCISE_POOLS[zone].length;
      expect(poolLen).toBeGreaterThanOrEqual(3);

      let offset = 0;
      const seenFirstIds = new Set<string>();
      for (let i = 0; i < poolLen; i += 1) {
        const [first, second] = getVisibleExercisesForZone(zone, offset);
        expect(first.id).not.toBe(second.id);
        seenFirstIds.add(first.id);
        offset = cycleZoneExerciseOffset(zone, offset);
      }
      expect(offset).toBe(0);
      expect(seenFirstIds.size).toBe(poolLen);
    }
  });
});

describe("Dual-pass WebGL shaders, precision guards, and calibrated micro-particle sampling", () => {
  it("guards both fragment shaders with GL_FRAGMENT_PRECISION_HIGH and preserves striation & fine micro-particle calibration", () => {
    for (const source of [
      FIBER_FRAGMENT_SHADER_SOURCE,
      PARTICLE_FRAGMENT_SHADER_SOURCE,
    ]) {
      expect(source).toContain("#ifdef GL_FRAGMENT_PRECISION_HIGH");
      expect(source).toContain("precision highp float;");
      expect(source).toContain("#else");
      expect(source).toContain("precision mediump float;");
      expect(source).toContain("#endif");
    }

    expect(FIBER_FRAGMENT_SHADER_SOURCE).toContain(
      "uniform float uZoneLoad[5];",
    );
    expect(FIBER_FRAGMENT_SHADER_SOURCE).toContain(
      "uniform float uHoveredZone;",
    );
    expect(FIBER_FRAGMENT_SHADER_SOURCE).toContain(
      "uniform float uSelectedZone;",
    );
    expect(FIBER_FRAGMENT_SHADER_SOURCE).toContain("uniform vec3 uBrandColor;");
    expect(FIBER_FRAGMENT_SHADER_SOURCE).toContain("fiberLuma < 0.06");
    expect(FIBER_FRAGMENT_SHADER_SOURCE).toContain(
      "pow(clamp(fiberLuma, 0.0, 1.0), 1.35)",
    );

    // Fine calibrated micro-particle point size (1.0-2.1 logical) & continuous zoneWeight
    expect(PARTICLE_VERTEX_SHADER_SOURCE).toContain(
      "attribute float aZoneWeight;",
    );
    expect(PARTICLE_VERTEX_SHADER_SOURCE).toContain("1.0, 2.1");
    expect(PARTICLE_FRAGMENT_SHADER_SOURCE).toContain("0.52");
  });

  it("clamps DPR to [1, 2], gates WebGL cleanly, and scales particle budgets for desktop vs mobile", () => {
    expect(clampAnatomyDpr(Number.NaN)).toBe(1);
    expect(clampAnatomyDpr(0.5)).toBe(1);
    expect(clampAnatomyDpr(1)).toBe(1);
    expect(clampAnatomyDpr(1.5)).toBe(1.5);
    expect(clampAnatomyDpr(2)).toBe(2);
    expect(clampAnatomyDpr(3)).toBe(2);

    expect(
      shouldEnableAnatomyWebGL({ prefersReducedMotion: true, hasWebGL: true }),
    ).toBe(false);
    expect(
      shouldEnableAnatomyWebGL({
        prefersReducedMotion: false,
        hasWebGL: false,
      }),
    ).toBe(false);
    expect(
      shouldEnableAnatomyWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: true,
      }),
    ).toBe(false);
    expect(
      shouldEnableAnatomyWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: false,
      }),
    ).toBe(true);

    expect(resolveParticleBudget(375)).toBe(MOBILE_PARTICLE_BUDGET);
    expect(resolveParticleBudget(1440)).toBe(DESKTOP_PARTICLE_BUDGET);
    expect(DESKTOP_PARTICLE_BUDGET).toBeGreaterThanOrEqual(18000);
    expect(DESKTOP_PARTICLE_BUDGET).toBeLessThanOrEqual(26000);

    const [sx, sy] = computeFitScale(1200, 800);
    expect(sx).toBeCloseTo(0.5, 6);
    expect(sy).toBe(1);
  });

  it("importance-samples bright fiber pixels deterministically with calibrated zoneWeight while excluding neutral regions", () => {
    const w = 40;
    const h = 40;
    const rgba = new Uint8ClampedArray(w * h * 4);

    // Pure black input produces zero particles
    const empty = sampleAnatomyParticles(rgba, w, h, 200);
    expect(empty.count).toBe(0);
    expect(empty.data.length).toBe(0);

    // Paint bright pixels dead-center inside the calibrated left pectoral lobe (0.40..0.45, 0.275..0.30)
    for (let y = 11; y <= 12; y += 1) {
      for (let x = 16; x <= 18; x += 1) {
        const idx = (y * w + x) * 4;
        rgba[idx] = 240;
        rgba[idx + 1] = 240;
        rgba[idx + 2] = 240;
        rgba[idx + 3] = 255;
      }
    }

    const sampled = sampleAnatomyParticles(rgba, w, h, 16);
    expect(sampled.count).toBeGreaterThan(0);
    expect(sampled.data.length).toBe(sampled.count * PARTICLE_STRIDE_FLOATS);
    for (let i = 0; i < sampled.count; i += 1) {
      const base = i * PARTICLE_STRIDE_FLOATS;
      expect(sampled.data[base]).toBeGreaterThan(0.36);
      expect(sampled.data[base]).toBeLessThan(0.5);
      expect(sampled.data[base + 2]).toBeGreaterThan(0.8);
      expect(sampled.data[base + 3]).toBe(MUSCLE_ZONE_INDEX.chest);
      expect(sampled.data[base + 6]).toBeGreaterThan(0.7);
    }

    // Paint bright pixels exclusively on the excluded deltoid cap (0.292, 0.256)
    const deltRgba = new Uint8ClampedArray(w * h * 4);
    const dx = Math.round(0.292 * w);
    const dy = Math.round(0.256 * h);
    const deltIdx = (dy * w + dx) * 4;
    deltRgba[deltIdx] = 245;
    deltRgba[deltIdx + 1] = 245;
    deltRgba[deltIdx + 2] = 245;
    deltRgba[deltIdx + 3] = 255;

    const deltSampled = sampleAnatomyParticles(deltRgba, w, h, 3);
    expect(deltSampled.count).toBeGreaterThan(0);
    for (let i = 0; i < deltSampled.count; i += 1) {
      const base = i * PARTICLE_STRIDE_FLOATS;
      expect(deltSampled.data[base + 3]).toBe(-1);
      expect(deltSampled.data[base + 6]).toBe(0);
    }
  });
});

describe("Section 03 (Training Architecture) SSR, wind-tunnel backdrop, localization, and security boundaries", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders WindTunnelBackdrop, Chapter 03, all 4 modes, Swiss 1px leader callouts, locked desktop height, and full-document routes in %s",
    (locale, messages) => {
      mocks.activeLocale = locale;
      const t = createScopedTranslator<TrainingArchitectureTranslator>(
        messages.Home.trainingArchitecture,
      );
      const visuals = createScopedTranslator<TrainingVisualsTranslator>(
        messages.Visuals,
      );

      const html = renderToStaticMarkup(
        createElement(TrainingArchitectureSection, { locale, t, visuals }),
      );

      // Section landmark + locked desktop stage height (0px vertical stretch)
      expect(html).toContain('id="training-architecture"');
      expect(html).toContain('data-slot="training-architecture"');
      expect(html).toContain("lg:h-[clamp(660px,92svh,840px)]");
      expect(html).toContain('data-slot="training-arch-stage"');
      expect(html).toContain('data-active-mode="upperLower"');

      // Porsche Wind-Tunnel Studio Backdrop rendered behind WebGL sculpture (aria-hidden)
      expect(html).toContain(
        'aria-hidden="true" data-slot="wind-tunnel-backdrop"',
      );
      expect(html).toContain('data-slot="wind-tunnel-parallax"');
      expect(html).toContain('data-slot="wind-tunnel-led-bars"');
      expect(html).toContain('data-slot="wind-tunnel-streamlines"');
      expect(html).toContain('data-slot="wind-tunnel-kinetic-pulse"');

      // Chapter 03 index + stacked display headline + zero duplicate APEXPRO logo
      expect(html).toContain('data-slot="training-arch-chapter"');
      expect(html).toContain(">03<");
      expect(html).toContain(
        escapeHtml(messages.Home.trainingArchitecture.headingLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.trainingArchitecture.headingLine2),
      );
      expect(html).not.toContain("APEXPRO");

      // All 4 modes in borderless vertical tablist, 02 Upper / Lower 4x active by default
      expect(html).toContain('role="tablist"');
      for (const mode of TRAINING_MODE_IDS) {
        expect(html).toContain(`data-mode-id="${mode}"`);
        expect(html).toContain(TRAINING_MODE_CODES[mode]);
        expect(html).toContain(
          escapeHtml(messages.Home.trainingArchitecture.modes[mode]),
        );
      }
      expect(html).toContain('aria-selected="true"');

      // Calibrated anatomy plate WebP + localized alt text + WebGL canvas
      expect(html).toContain(VISUAL_ASSETS.trainingAnatomy.src);
      expect(html).toContain(escapeHtml(messages.Visuals.trainingAnatomyAlt));
      expect(html).toContain('data-slot="anatomy-webgl-canvas"');
      expect(html).toContain('data-slot="anatomy-static-fallback"');

      // 3 primary Swiss 1px leader callouts with exact Upper / Lower 4x set counts
      expect(html).toContain('data-slot="anatomy-leader-overlay"');
      for (const zone of PRIMARY_CALLOUT_ZONES) {
        expect(html).toContain(`data-leader-zone="${zone}"`);
        expect(html).toContain(`data-slot="anatomy-callout-${zone}"`);
        expect(html).toContain(
          escapeHtml(messages.Home.trainingArchitecture.muscles[zone]),
        );
      }
      expect(html).toContain(
        `14 ${messages.Home.trainingArchitecture.setsUnit}`,
      );
      expect(html).toContain(
        `12 ${messages.Home.trainingArchitecture.setsUnit}`,
      );
      expect(html).toContain(
        `16 ${messages.Home.trainingArchitecture.setsUnit}`,
      );

      // Whisper prompt + full-document public /programs & PrivateLink /my-programs routes
      expect(html).toContain(
        escapeHtml(messages.Home.trainingArchitecture.whisperLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.trainingArchitecture.whisperLine2),
      );
      expect(html).toContain('data-slot="training-arch-cta-programs"');
      expect(html).toContain(
        `href="/${locale}/programs" data-full-document-link="true"`,
      );
      expect(html).toContain('data-slot="training-arch-secondary-builder"');
      expect(html).toContain(`href="/${locale}/my-programs"`);
      expect(html).toContain('data-private-link="true"');

      // Custom Builder mode binds the solid #C8FF00 primary pill CTA directly to PrivateLink /my-programs
      const customHtml = renderToStaticMarkup(
        createElement(TrainingArchitectureSection, {
          locale,
          t,
          visuals,
          defaultMode: "custom",
        }),
      );
      expect(customHtml).toContain('data-active-mode="custom"');
      expect(customHtml).toContain('data-slot="training-arch-cta-builder"');
      expect(customHtml).toContain('data-private-link="true"');
      expect(customHtml).toContain(`href="/${locale}/my-programs"`);

      // Zero pulsing dots, zero missing keys
      expect(html).not.toContain("animate-pulse");
      expect(html).not.toContain("animate-ping");
      expect(html).not.toContain("Home.");
      expect(html).not.toContain("Visuals.");
    },
  );

  it("enforces AZ/EN i18n parity, zero em-dashes, disk asset existence, and clean modular architecture", () => {
    expect(collectLeafKeys(az.Home.trainingArchitecture)).toEqual(
      collectLeafKeys(en.Home.trainingArchitecture),
    );
    expect(az.Visuals.trainingAnatomyAlt.length).toBeGreaterThan(20);
    expect(en.Visuals.trainingAnatomyAlt.length).toBeGreaterThan(20);

    for (const text of [
      ...collectLeafStrings(az.Home.trainingArchitecture),
      ...collectLeafStrings(en.Home.trainingArchitecture),
      az.Visuals.trainingAnatomyAlt,
      en.Visuals.trainingAnatomyAlt,
    ]) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
    }

    // Master monochrome anatomy plate exists on disk
    expect(
      existsSync(
        resolve(process.cwd(), "public/visuals/training/anatomy-base.webp"),
      ),
    ).toBe(true);

    // Exact modular file tree (including WindTunnelBackdrop)
    const sectionDir = resolve(
      process.cwd(),
      "src/features/home/sections/training-architecture",
    );
    const files = readdirSync(sectionDir).sort();
    expect(files).toEqual([
      "anatomy-callouts.tsx",
      "anatomy-shaders.ts",
      "anatomy-webgl-canvas.tsx",
      "anatomy-zones.ts",
      "index.ts",
      "sculpt-stage-client.tsx",
      "training-architecture-section.tsx",
      "training-architecture.test.ts",
      "wind-tunnel-backdrop.tsx",
    ]);

    // Pure Server Component entry (no "use client")
    const serverEntry = readFileSync(
      join(sectionDir, "training-architecture-section.tsx"),
      "utf8",
    );
    expect(serverEntry).not.toContain('"use client"');
    expect(serverEntry).not.toContain("'use client'");

    // Enforce zero glass, zero browser-storage, zero client Link, zero parent traversal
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
