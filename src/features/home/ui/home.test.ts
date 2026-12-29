import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { VISUAL_ASSETS } from "@/lib/visual-assets";
import { ECOSYSTEM_MODULE_IDS } from "@/features/home/sections/ecosystem/ecosystem-data";
import {
  buildForceWavePath,
  createOscilloscopeWeights,
  evaluateBlendedForceWave,
  evaluateForceWave,
  interpolateOscilloscopeWeights,
  OSCILLOSCOPE_MODE_PROFILES,
} from "@/features/home/ui/force-oscilloscope";
import {
  clampDevicePixelRatio,
  computeDampedPointer,
  computeHeroScrollProgress,
  computePointerVelocity,
  dampScalar,
  decayPointerVelocity,
  FRAGMENT_SHADER_SOURCE,
  interpolateModeProfile,
  KINETIC_MODE_PROFILES,
  KINETIC_MODES,
  shouldEnableKineticWebGL,
} from "@/features/home/ui/kinetic-field-canvas";
import {
  calculateSessionTelemetry,
  calculateSetTelemetry,
  TELEMETRY_LIMITS,
} from "@/features/home/ui/cockpit-telemetry";
import {
  computeVernierNeedleRatio,
  VERNIER_INTERVALS,
  VERNIER_MAX_POINTER_RATIO,
  VERNIER_MIN_POINTER_RATIO,
  VERNIER_MODE_DETENT_RATIOS,
  VERNIER_MODE_DETENT_TICKS,
  VERNIER_TICK_COUNT,
  VernierScale,
} from "@/features/home/ui/vernier-scale";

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
    "aria-hidden": ariaHidden,
  }: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    fill?: boolean;
    className?: string;
    preload?: boolean;
    sizes?: string;
    "aria-hidden"?: boolean | "true" | "false";
  }) =>
    createElement("img", {
      src,
      alt,
      width,
      height,
      className,
      "aria-hidden": ariaHidden,
    }),
}));

vi.mock("next/dynamic", () => ({
  default: () => () => null,
}));

vi.mock("next-intl/server", () => ({
  setRequestLocale: vi.fn(),
  getLocale: async () => mocks.activeLocale,
  getTranslations: async (
    arg?: string | { locale: Locale; namespace?: string },
  ) => {
    const locale =
      typeof arg === "object" && arg?.locale ? arg.locale : mocks.activeLocale;
    const namespace = typeof arg === "string" ? arg : arg?.namespace;
    const root: Record<string, unknown> = locale === "az" ? az : en;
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

import HomePage, { generateMetadata } from "@/app/[locale]/(marketing)/page";

async function resolveAsyncElement(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) {
    return Promise.all(node.map((child) => resolveAsyncElement(child)));
  }
  if (!node || typeof node !== "object" || !("type" in node)) {
    return node;
  }
  const element = node as {
    type: unknown;
    props: Record<string, unknown> & { children?: ReactNode };
  };
  if (
    typeof element.type === "function" &&
    element.type.constructor.name === "AsyncFunction"
  ) {
    const rendered = await (
      element.type as (props: Record<string, unknown>) => Promise<ReactNode>
    )(element.props);
    return resolveAsyncElement(rendered);
  }
  if (element.props && "children" in element.props) {
    const resolvedChildren = await resolveAsyncElement(element.props.children);
    return {
      ...element,
      props: {
        ...element.props,
        children: resolvedChildren,
      },
    } as ReactNode;
  }
  return node;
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

describe("WebGL Kinetic Field pure math and lifecycle gates", () => {
  it("clamps devicePixelRatio strictly to [1, 2]", () => {
    expect(clampDevicePixelRatio(Number.NaN)).toBe(1);
    expect(clampDevicePixelRatio(Number.POSITIVE_INFINITY)).toBe(1);
    expect(clampDevicePixelRatio(0)).toBe(1);
    expect(clampDevicePixelRatio(-2)).toBe(1);
    expect(clampDevicePixelRatio(0.75)).toBe(1);
    expect(clampDevicePixelRatio(1)).toBe(1);
    expect(clampDevicePixelRatio(1.5)).toBe(1.5);
    expect(clampDevicePixelRatio(2)).toBe(2);
    expect(clampDevicePixelRatio(3)).toBe(2);
    expect(clampDevicePixelRatio(4.5)).toBe(2);
  });

  it("smoothly damps pointer coordinates and clamps out-of-range targets", () => {
    const next = computeDampedPointer({ x: 0, y: 0 }, { x: 1, y: -1 }, 0.25);
    expect(next.x).toBeCloseTo(0.25, 6);
    expect(next.y).toBeCloseTo(-0.25, 6);

    const clamped = computeDampedPointer({ x: 0, y: 0 }, { x: 5, y: -9 }, 1);
    expect(clamped).toEqual({ x: 1, y: -1 });

    const frozen = computeDampedPointer({ x: 0.4, y: -0.2 }, { x: 1, y: 1 }, 0);
    expect(frozen).toEqual({ x: 0.4, y: -0.2 });
  });

  it("normalizes hero scroll progress to [0, 1]", () => {
    expect(computeHeroScrollProgress(-50, 800)).toBe(0);
    expect(computeHeroScrollProgress(0, 800)).toBe(0);
    expect(computeHeroScrollProgress(400, 800)).toBe(0.5);
    expect(computeHeroScrollProgress(1200, 800)).toBe(1);
    expect(computeHeroScrollProgress(200, 0)).toBe(0);
    expect(computeHeroScrollProgress(Number.NaN, 800)).toBe(0);
  });

  it("disables WebGL under prefers-reduced-motion, missing WebGL, or context loss", () => {
    expect(
      shouldEnableKineticWebGL({ prefersReducedMotion: true, hasWebGL: true }),
    ).toBe(false);
    expect(
      shouldEnableKineticWebGL({
        prefersReducedMotion: false,
        hasWebGL: false,
      }),
    ).toBe(false);
    expect(
      shouldEnableKineticWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: true,
      }),
    ).toBe(false);
    expect(
      shouldEnableKineticWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: false,
      }),
    ).toBe(true);
  });

  it("guards fragment shader highp precision with GL_FRAGMENT_PRECISION_HIGH and declares 3D mode-morphing uniforms", () => {
    expect(FRAGMENT_SHADER_SOURCE).toContain(
      "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    );
    expect(FRAGMENT_SHADER_SOURCE).toContain("precision highp float;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("#else");
    expect(FRAGMENT_SHADER_SOURCE).toContain("precision mediump float;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("#endif");
    expect(FRAGMENT_SHADER_SOURCE).toContain("uniform float uTension;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("uniform float uFrequency;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("uniform float uFlowSpeed;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("uniform float uRidgeSharpness;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("uniform float uPointerVelocity;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("uniform float uFlowPhase;");
  });

  it("defines distinct calibrated profiles for strength, hypertrophy, and performance modes", () => {
    expect(KINETIC_MODES).toEqual(["strength", "hypertrophy", "performance"]);
    for (const mode of KINETIC_MODES) {
      const profile = KINETIC_MODE_PROFILES[mode];
      expect(profile.tension).toBeGreaterThan(0);
      expect(profile.frequency).toBeGreaterThan(0);
      expect(profile.flowSpeed).toBeGreaterThan(0);
      expect(profile.ridgeSharpness).toBeGreaterThan(0);
    }
    // Strength has wider tectonic spacing & deeper tension than hypertrophy; performance is fastest & sharpest
    expect(KINETIC_MODE_PROFILES.strength.frequency).toBeLessThan(
      KINETIC_MODE_PROFILES.hypertrophy.frequency,
    );
    expect(KINETIC_MODE_PROFILES.strength.tension).toBeGreaterThan(
      KINETIC_MODE_PROFILES.hypertrophy.tension,
    );
    expect(KINETIC_MODE_PROFILES.performance.flowSpeed).toBeGreaterThan(
      KINETIC_MODE_PROFILES.hypertrophy.flowSpeed,
    );
    expect(KINETIC_MODE_PROFILES.performance.ridgeSharpness).toBeGreaterThan(
      KINETIC_MODE_PROFILES.strength.ridgeSharpness,
    );
  });

  it("smoothly damps scalars, interpolates mode profiles, and clamps pointer velocity safely", () => {
    expect(dampScalar(0, 10, 0.25)).toBeCloseTo(2.5, 6);
    expect(dampScalar(4, 10, 0)).toBe(4);
    expect(dampScalar(4, 10, 5)).toBe(10);
    expect(dampScalar(Number.NaN, 6, 0.5)).toBeCloseTo(3, 6);

    const mid = interpolateModeProfile(
      KINETIC_MODE_PROFILES.strength,
      KINETIC_MODE_PROFILES.performance,
      0.5,
    );
    expect(mid.frequency).toBeCloseTo(
      (KINETIC_MODE_PROFILES.strength.frequency +
        KINETIC_MODE_PROFILES.performance.frequency) /
        2,
      6,
    );
    expect(mid.tension).toBeCloseTo(
      (KINETIC_MODE_PROFILES.strength.tension +
        KINETIC_MODE_PROFILES.performance.tension) /
        2,
      6,
    );
    expect(mid.flowSpeed).toBeCloseTo(
      (KINETIC_MODE_PROFILES.strength.flowSpeed +
        KINETIC_MODE_PROFILES.performance.flowSpeed) /
        2,
      6,
    );
    expect(mid.ridgeSharpness).toBeCloseTo(
      (KINETIC_MODE_PROFILES.strength.ridgeSharpness +
        KINETIC_MODE_PROFILES.performance.ridgeSharpness) /
        2,
      6,
    );

    expect(computePointerVelocity({ x: 0, y: 0 }, { x: 0, y: 0 }, 0.016)).toBe(
      0,
    );
    expect(computePointerVelocity({ x: 0, y: 0 }, { x: 1, y: 0 }, 0)).toBe(0);
    expect(
      computePointerVelocity({ x: 0, y: 0 }, { x: 0.32, y: 0 }, 0.1, 3.2),
    ).toBeCloseTo(1, 6);
    expect(
      computePointerVelocity({ x: -1, y: -1 }, { x: 1, y: 1 }, 0.01, 3.2),
    ).toBe(1);

    // Faster attack on movement than release on settle
    const rising = decayPointerVelocity(0, 1, 0.3, 0.08);
    const falling = decayPointerVelocity(1, 0, 0.3, 0.08);
    expect(rising).toBeCloseTo(0.3, 6);
    expect(falling).toBeCloseTo(0.92, 6);
  });
});

describe("ForceOscilloscope biomechanical waveform math and mode morphing", () => {
  it("defines calibrated finite profiles for all three modes with ascending cadence", () => {
    for (const mode of KINETIC_MODES) {
      const profile = OSCILLOSCOPE_MODE_PROFILES[mode];
      expect(Number.isFinite(profile.cadenceHz)).toBe(true);
      expect(profile.cadenceHz).toBeGreaterThan(0);
      expect(profile.amplitude).toBeGreaterThan(0);
      expect(profile.amplitude).toBeLessThanOrEqual(1);
      expect(profile.ghostPhaseLag).toBeGreaterThan(0);
      expect(Number.isFinite(profile.staticPhase)).toBe(true);
    }

    expect(OSCILLOSCOPE_MODE_PROFILES.strength.cadenceHz).toBeLessThan(
      OSCILLOSCOPE_MODE_PROFILES.hypertrophy.cadenceHz,
    );
    expect(OSCILLOSCOPE_MODE_PROFILES.hypertrophy.cadenceHz).toBeLessThan(
      OSCILLOSCOPE_MODE_PROFILES.performance.cadenceHz,
    );
  });

  it("keeps evaluateForceWave strictly finite and bounded within [-1, 1] across valid and malformed inputs", () => {
    const sampleXs = [
      -2,
      0,
      0.05,
      0.15,
      0.3,
      0.5,
      0.75,
      0.95,
      1,
      5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ];
    const samplePhases = [
      -1.5,
      0,
      0.25,
      1.7,
      Number.NaN,
      Number.NEGATIVE_INFINITY,
    ];

    for (const mode of KINETIC_MODES) {
      for (const x of sampleXs) {
        for (const phase of samplePhases) {
          const value = evaluateForceWave(mode, x, phase);
          expect(Number.isFinite(value)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(-1);
          expect(value).toBeLessThanOrEqual(1);
        }
      }
      // Left entry edge starts cleanly at baseline 0
      expect(evaluateForceWave(mode, 0, 0.25)).toBe(0);
    }
  });

  it("produces mathematically distinct biomechanical signatures across strength, hypertrophy, and performance", () => {
    const sampleCount = 96;
    const sampleCurve = (mode: (typeof KINETIC_MODES)[number]) =>
      Array.from({ length: sampleCount + 1 }, (_, i) =>
        evaluateForceWave(
          mode,
          i / sampleCount,
          OSCILLOSCOPE_MODE_PROFILES[mode].staticPhase,
        ),
      );

    const strengthCurve = sampleCurve("strength");
    const hypertrophyCurve = sampleCurve("hypertrophy");
    const performanceCurve = sampleCurve("performance");

    const meanAbsDiff = (a: readonly number[], b: readonly number[]) => {
      let sum = 0;
      for (let i = 0; i < a.length; i += 1) {
        sum += Math.abs((a[i] ?? 0) - (b[i] ?? 0));
      }
      return sum / a.length;
    };

    expect(meanAbsDiff(strengthCurve, hypertrophyCurve)).toBeGreaterThan(0.15);
    expect(meanAbsDiff(strengthCurve, performanceCurve)).toBeGreaterThan(0.15);
    expect(meanAbsDiff(hypertrophyCurve, performanceCurve)).toBeGreaterThan(
      0.15,
    );

    // Performance RFD ballistic spikes exhibit steeper peak derivative than strength & hypertrophy
    const maxSlope = (curve: readonly number[]) => {
      let best = 0;
      for (let i = 1; i < curve.length; i += 1) {
        best = Math.max(
          best,
          Math.abs((curve[i] ?? 0) - (curve[i - 1] ?? 0)) * sampleCount,
        );
      }
      return best;
    };

    expect(maxSlope(performanceCurve)).toBeGreaterThan(
      maxSlope(hypertrophyCurve) * 1.8,
    );
    expect(maxSlope(performanceCurve)).toBeGreaterThan(
      maxSlope(strengthCurve) * 2.5,
    );

    // Hypertrophy rhythmic TUT cycles cross the baseline more frequently than strength's single maximal bell
    const countZeroCrossings = (curve: readonly number[]) => {
      let crossings = 0;
      for (let i = 1; i < curve.length; i += 1) {
        const prev = curve[i - 1] ?? 0;
        const curr = curve[i] ?? 0;
        if ((prev < 0 && curr > 0) || (prev > 0 && curr < 0)) {
          crossings += 1;
        }
      }
      return crossings;
    };

    expect(countZeroCrossings(hypertrophyCurve)).toBeGreaterThan(
      countZeroCrossings(strengthCurve),
    );
  });

  it("smoothly interpolates mode weights over ~400ms and builds valid SVG paths", () => {
    let weights = createOscilloscopeWeights("strength");
    expect(weights).toEqual({ strength: 1, hypertrophy: 0, performance: 0 });

    // Simulate ~400ms of 60fps steps morphing from strength -> performance
    for (let frame = 0; frame < 24; frame += 1) {
      weights = interpolateOscilloscopeWeights(weights, "performance", 1 / 60);
    }

    expect(weights.performance).toBeGreaterThan(0.92);
    expect(weights.strength).toBeLessThan(0.08);
    expect(weights.hypertrophy).toBe(0);
    expect(
      weights.strength + weights.hypertrophy + weights.performance,
    ).toBeCloseTo(1, 6);

    const blended = evaluateBlendedForceWave(weights, 0.5, 0.1);
    expect(Number.isFinite(blended)).toBe(true);
    expect(blended).toBeGreaterThanOrEqual(-1);
    expect(blended).toBeLessThanOrEqual(1);

    for (const mode of KINETIC_MODES) {
      const path = buildForceWavePath(
        mode,
        OSCILLOSCOPE_MODE_PROFILES[mode].staticPhase,
      );
      expect(path.startsWith("M")).toBe(true);
      expect(path).toContain(" L");
      expect(path).not.toContain("NaN");
    }
  });
});

describe("VernierScale optical geometry and needle ratio math", () => {
  it("locks precisely onto mode detent ticks when pointer tracking is inactive", () => {
    expect(VERNIER_TICK_COUNT).toBe(25);
    expect(VERNIER_INTERVALS).toBe(24);
    expect(VERNIER_MODE_DETENT_TICKS).toEqual({
      strength: 4,
      hypertrophy: 12,
      performance: 20,
    });

    for (const pointerSample of [-1, 0, 0.37, 0.99, 2.5, Number.NaN]) {
      expect(
        computeVernierNeedleRatio("strength", pointerSample, false),
      ).toBeCloseTo(4 / 24, 10);
      expect(
        computeVernierNeedleRatio("hypertrophy", pointerSample, false),
      ).toBeCloseTo(12 / 24, 10);
      expect(
        computeVernierNeedleRatio("performance", pointerSample, false),
      ).toBeCloseTo(20 / 24, 10);
    }
  });

  it("clamps active pointer tracking strictly to [0.04, 0.96] and falls back cleanly on non-finite input", () => {
    expect(VERNIER_MIN_POINTER_RATIO).toBe(0.04);
    expect(VERNIER_MAX_POINTER_RATIO).toBe(0.96);

    for (const mode of KINETIC_MODES) {
      expect(computeVernierNeedleRatio(mode, -0.5, true)).toBe(0.04);
      expect(computeVernierNeedleRatio(mode, 0, true)).toBe(0.04);
      expect(computeVernierNeedleRatio(mode, 0.039, true)).toBe(0.04);
      expect(computeVernierNeedleRatio(mode, 0.04, true)).toBe(0.04);
      expect(computeVernierNeedleRatio(mode, 0.25, true)).toBe(0.25);
      expect(computeVernierNeedleRatio(mode, 0.5, true)).toBe(0.5);
      expect(computeVernierNeedleRatio(mode, 0.96, true)).toBe(0.96);
      expect(computeVernierNeedleRatio(mode, 0.99, true)).toBe(0.96);
      expect(computeVernierNeedleRatio(mode, 1, true)).toBe(0.96);
      expect(computeVernierNeedleRatio(mode, 3.5, true)).toBe(0.96);

      expect(computeVernierNeedleRatio(mode, Number.NaN, true)).toBe(
        VERNIER_MODE_DETENT_RATIOS[mode],
      );
      expect(
        computeVernierNeedleRatio(mode, Number.POSITIVE_INFINITY, true),
      ).toBe(VERNIER_MODE_DETENT_RATIOS[mode]);
      expect(
        computeVernierNeedleRatio(mode, Number.NEGATIVE_INFINITY, true),
      ).toBe(VERNIER_MODE_DETENT_RATIOS[mode]);
    }
  });

  it.each(KINETIC_MODES)(
    "renders a 25-tick decorative Vernier ruler with aria-hidden and exact SSR detent alignment for %s",
    (mode) => {
      const markup = renderToStaticMarkup(
        createElement(VernierScale, { activeMode: mode }),
      );
      expect(markup).toContain(
        `aria-hidden="true" data-slot="vernier-scale" data-vernier-mode="${mode}"`,
      );
      expect(markup).toContain('data-slot="vernier-ruler"');
      expect(markup).toContain('data-slot="vernier-needle"');

      const majorMatches = markup.match(/data-vernier-tick="major"/g) ?? [];
      const mediumMatches = markup.match(/data-vernier-tick="medium"/g) ?? [];
      const minorMatches = markup.match(/data-vernier-tick="minor"/g) ?? [];
      expect(majorMatches).toHaveLength(3);
      expect(mediumMatches).toHaveLength(4);
      expect(minorMatches).toHaveLength(18);
      expect(
        majorMatches.length + mediumMatches.length + minorMatches.length,
      ).toBe(25);

      expect(markup).toContain(
        `data-vernier-detent="${mode}" data-active="true" stroke="var(--brand)"`,
      );
      const expectedPercent = (
        computeVernierNeedleRatio(mode, 0, false) * 100
      ).toFixed(3);
      expect(markup).toContain(`translate3d(${expectedPercent}%, 0, 0)`);

      const plainText = markup.replace(/<[^>]+>/g, "").trim();
      expect(plainText).toBe("");
    },
  );
});

describe("Cockpit telemetry Epley math, session aggregation, and bounds clamping", () => {
  it("calculates exact volume and Epley 1RM accurately", () => {
    const defaultSet = calculateSetTelemetry(
      TELEMETRY_LIMITS.defaultLoadKg,
      TELEMETRY_LIMITS.defaultReps,
    );
    expect(defaultSet).toEqual({
      loadKg: 100,
      reps: 8,
      volumeKg: 800,
      estimatedOneRmKg: 126.7,
    });

    // Exact load for single repetition (1RM === load)
    expect(calculateSetTelemetry(142.5, 1)).toEqual({
      loadKg: 142.5,
      reps: 1,
      volumeKg: 142.5,
      estimatedOneRmKg: 142.5,
    });

    // 100 kg x 15 reps -> 1500 kg volume, 150 kg Epley 1RM
    expect(calculateSetTelemetry(100, 15)).toEqual({
      loadKg: 100,
      reps: 15,
      volumeKg: 1500,
      estimatedOneRmKg: 150,
    });
  });

  it("clamps load and reps to valid playground bounds", () => {
    expect(calculateSetTelemetry(-40, 0)).toEqual({
      loadKg: 0,
      reps: 1,
      volumeKg: 0,
      estimatedOneRmKg: 0,
    });

    expect(calculateSetTelemetry(999, 50)).toEqual({
      loadKg: 500,
      reps: 20,
      volumeKg: 10000,
      estimatedOneRmKg: 833.3,
    });

    expect(calculateSetTelemetry(Number.NaN, Number.NaN)).toEqual({
      loadKg: TELEMETRY_LIMITS.defaultLoadKg,
      reps: TELEMETRY_LIMITS.defaultReps,
      volumeKg: 800,
      estimatedOneRmKg: 126.7,
    });
  });

  it("aggregates session volume, peak Epley 1RM, and completion progress accurately", () => {
    const partial = calculateSessionTelemetry([
      { id: "s1", loadKg: 100, reps: 8, logged: true },
      { id: "s2", loadKg: 102.5, reps: 6, logged: true },
      { id: "s3", loadKg: 105, reps: 5, logged: false },
    ]);
    expect(partial.loggedSetsCount).toBe(2);
    expect(partial.totalSetsCount).toBe(3);
    expect(partial.progressRatio).toBeCloseTo(2 / 3, 6);
    expect(partial.sessionVolumeKg).toBe(1415);
    expect(partial.peakOneRmKg).toBe(126.7);

    // Zero logged sets falls back cleanly to Set 1 preview metrics
    const unlogged = calculateSessionTelemetry([
      { id: "s1", loadKg: 120, reps: 5, logged: false },
      { id: "s2", loadKg: 125, reps: 5, logged: false },
    ]);
    expect(unlogged).toEqual({
      loggedSetsCount: 0,
      totalSetsCount: 2,
      progressRatio: 0,
      sessionVolumeKg: 600,
      peakOneRmKg: 140,
    });

    expect(calculateSessionTelemetry([])).toEqual({
      loggedSetsCount: 0,
      totalSetsCount: 0,
      progressRatio: 0,
      sessionVolumeKg: 0,
      peakOneRmKg: 0,
    });
  });
});

describe("Homepage v2 Kinetic Performance Lab SSR & security invariants (AZ and EN)", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders all 6 Acts in %s with public Liquid Glass navbar, new editorial visuals, Ecosystem Map topology, and full-document auth links",
    async (locale, messages) => {
      mocks.activeLocale = locale;

      const meta = await generateMetadata({
        params: Promise.resolve({ locale }),
      });
      expect(meta.title).toBe(
        `${messages.Home.brand} | ${messages.Home.metaTitle}`,
      );
      expect(meta.description).toBe(messages.Home.metaDescription);

      const pageTree = await HomePage({
        params: Promise.resolve({ locale }),
      });
      const resolved = await resolveAsyncElement(pageTree);
      const html = renderToStaticMarkup(resolved);

      // Decluttered public Liquid Glass AppShell + Chassis Backplate footer
      expect(html).toContain('data-nav-variant="public"');
      expect(html).toContain("liquid-glass-capsule");
      expect(html).toContain('id="apex-liquid-glass-refract"');
      expect(html).toContain('id="main-content"');
      expect(html).toContain(`href="/${locale}#pricing"`);
      expect(html).toContain(`href="/${locale}#faq"`);
      expect(html).toContain(`href="/${locale}#start"`);
      expect(html).toContain(messages.AppShell.footer.statement);
      expect(html).toContain('data-slot="footer-watermark"');
      expect(html).toContain('data-slot="footer-wordmark-svg"');
      expect(html).toContain(messages.AppShell.footer.backToTop);

      // Act 1 — Kinetic Aperture Hero (Optical Spotlight, Live Force Oscilloscope, Mode Switcher, Single Ignition CTA)
      expect(html).toContain('data-slot="spatial-hero"');
      expect(html).toContain('data-hero-mode="strength"');
      expect(html).toContain('data-slot="optical-spotlight-reveal"');
      expect(html).toContain('data-slot="optical-reticle"');
      expect(html).toContain('data-slot="hero-optical-coords"');
      expect(html).toContain('data-slot="hero-headline"');
      expect(html).toContain('data-slot="force-oscilloscope"');
      expect(html).not.toContain('data-slot="inline-cinema-aperture"');
      const heroHeadingMatch = html.match(
        /<h1[^>]*data-slot="hero-headline"[^>]*>([\s\S]*?)<\/h1>/,
      );
      expect(heroHeadingMatch).not.toBeNull();
      const heroHeadingHtml = heroHeadingMatch?.[1] ?? "";
      expect(heroHeadingHtml).toContain(
        'aria-hidden="true" data-slot="force-oscilloscope" data-oscilloscope-mode="strength"',
      );
      expect(heroHeadingHtml).toContain('data-slot="oscilloscope-graticule"');
      expect(heroHeadingHtml).toContain(
        'data-slot="oscilloscope-static-trace"',
      );
      expect(heroHeadingHtml).toContain('data-slot="oscilloscope-canvas"');
      expect(heroHeadingHtml).not.toContain("<img");
      const heroHeadingPlainText = heroHeadingHtml
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim();
      expect(heroHeadingPlainText).toBe(
        `${messages.Home.hero.headlineLine1} ${messages.Home.hero.headlineLine2}`,
      );
      expect(html).toContain('data-slot="hero-command-dock"');
      expect(html).toContain('data-slot="hero-mode-switcher"');
      expect(html).toContain(
        'aria-hidden="true" data-slot="vernier-scale" data-vernier-mode="strength"',
      );
      expect(html).toContain('data-slot="vernier-ruler"');
      expect(html).toContain('data-slot="vernier-needle"');
      expect(html).toContain('data-slot="vernier-perimeter-bridge"');
      expect(html).not.toContain("APEXPRO PERFORMANS LABORATORİYASI");
      expect(html).not.toContain("APEXPRO PERFORMANCE LAB");
      expect(html).toContain(escapeHtml(messages.Home.hero.headlineLine1));
      expect(html).toContain(
        escapeHtml(messages.Home.hero.headlineLine2.slice(0, -1)),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.hero.modes.strength.description),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.hero.modes.strength.label),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.hero.modes.hypertrophy.label),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.hero.modes.performance.label),
      );
      expect(html).toContain('aria-pressed="true" data-mode-button="strength"');
      expect(html).toContain(
        'aria-pressed="false" data-mode-button="hypertrophy"',
      );
      expect(html).toContain(
        'aria-pressed="false" data-mode-button="performance"',
      );
      expect(html).toContain(escapeHtml(messages.Home.hero.startTraining));
      expect(html).toContain(escapeHtml(messages.Home.hero.exploreExercises));
      expect(html).toContain(escapeHtml(messages.Home.hero.scrollCue));
      expect(html).toContain('data-slot="magnetic-button"');
      expect(html).not.toContain("Obsidian v2");
      expect(html).not.toContain("LOCALES: AZ · EN");

      // Editorial VISUAL_ASSETS + studioBackdrop fallback + localized alt text
      expect(html).toContain(VISUAL_ASSETS.heroEditorial.src);
      expect(html).toContain(VISUAL_ASSETS.trainingAnatomy.src);
      expect(html).toContain(VISUAL_ASSETS.studioBackdrop.src);
      expect(html).toContain(escapeHtml(messages.Visuals.heroEditorialAlt));
      expect(html).toContain(escapeHtml(messages.Visuals.trainingAnatomyAlt));
      expect(html).not.toContain("/visuals/pillar-strength.webp");
      expect(html).not.toContain("/visuals/pillar-programming.webp");
      expect(html).not.toContain("/visuals/pillar-biometrics.webp");

      // Section 02 — Ecosystem (Zero-Frame Levitating Artifacts & Open Viewfinder)
      expect(html).toContain('id="ecosystem"');
      expect(html).toContain('data-slot="ecosystem"');
      expect(html).toContain('data-slot="ecosystem-runway"');
      expect(html).toContain('data-slot="ecosystem-stage"');
      expect(html).toContain('data-slot="ecosystem-chapter"');
      expect(html).toContain('data-slot="artifact-webgl-canvas"');
      expect(html).toContain(VISUAL_ASSETS.ecosystemPrograms.src);
      expect(html).toContain(escapeHtml(messages.Visuals.ecosystemProgramsAlt));
      expect(html).toContain('data-slot="ecosystem-leader-callout"');
      expect(html).toContain('data-slot="ecosystem-vernier"');
      expect(html).toContain('data-slot="ecosystem-vernier-needle"');

      expect(html).toContain(
        escapeHtml(messages.Home.ecosystemMap.headingLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.ecosystemMap.headingLine2),
      );

      // All 6 vernier module tabs (01-06) visible in SSR
      for (const moduleId of ECOSYSTEM_MODULE_IDS) {
        expect(html).toContain(`data-module-id="${moduleId}"`);
        expect(html).toContain(
          escapeHtml(messages.Home.ecosystemMap.modules[moduleId].title),
        );
      }

      // Full-document PrivateLink / public routes present in SSR
      expect(html).toContain(`href="/${locale}/programs"`);
      expect(html).toContain(`href="/${locale}/my-programs"`);
      expect(html).toContain(`href="/${locale}/exercises"`);
      expect(html).toContain(`href="/${locale}/profile"`);
      expect(html).toContain('data-slot="ecosystem-action-programs"');
      expect(html).toContain(
        escapeHtml(messages.Home.ecosystemMap.actions.openPrograms),
      );

      expect(html).not.toContain("animate-pulse");
      expect(html).not.toContain("animate-ping");
      expect(html).not.toContain('id="cockpit-stage"');

      const ecosystemLeafStrings = collectLeafStrings(
        messages.Home.ecosystemMap,
      );
      for (const text of ecosystemLeafStrings) {
        expect(text.trim().length).toBeGreaterThan(0);
      }

      // Section 03 — Training Architecture ("Sculpt The Load" 3D Particle Anatomy)
      expect(html).toContain('id="training-architecture"');
      expect(html).toContain('data-slot="training-architecture"');
      expect(html).toContain('data-slot="training-arch-stage"');
      expect(html).toContain("lg:h-[clamp(660px,92svh,840px)]");
      expect(html).toContain('data-slot="training-arch-chapter"');
      expect(html).toContain('data-slot="anatomy-webgl-canvas"');
      expect(html).toContain(
        escapeHtml(messages.Home.trainingArchitecture.headingLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.trainingArchitecture.headingLine2),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.trainingArchitecture.modes.upperLower),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.trainingArchitecture.modes.custom),
      );
      expect(html).not.toContain('data-slot="interactive-pillars"');

      // Act 4 — Scroll-Reveal Manifesto + Kinetic Ticker
      expect(html).toContain('data-slot="scroll-manifesto"');
      expect(html).toContain('data-slot="kinetic-ticker"');
      expect(html).toContain(messages.Home.manifesto.ticker.item1);

      // Section 04 — Exercise Atlas: Scroll-Scrubbed <canvas> Biomechanics Stage
      expect(html).not.toContain('data-slot="editorial-index"');
      expect(html).toContain('id="exercise-atlas"');
      expect(html).toContain('data-slot="exercise-atlas"');
      expect(html).toContain('data-slot="atlas-motion-canvas"');
      expect(html).toContain('data-slot="biomechanics-overlay"');
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.squat.name),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.rdl.name),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.incline.name),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.pullup.name),
      );

      // Section 05 — Adaptive Nutrition (Optical Macro Aperture, WebGL-free)
      expect(html).toContain('id="personal-cabinet"');
      expect(html).toContain('data-slot="personal-cabinet"');
      expect(html).toContain('data-slot="nutrition-stage"');
      expect(html).toContain('data-slot="nutrition-optical-ring"');
      expect(html).toContain('data-slot="nutrition-leica-svg"');
      expect(html).toContain('data-slot="personal-cabinet-cta"');
      expect(html).toContain("/images/nutrition/upper-body-bowl.png");
      expect(html).toContain(
        escapeHtml(messages.Visuals.nutritionUpperBowlAlt),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.personalCabinet.headingLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.personalCabinet.headingLine2),
      );
      expect(html).not.toContain('data-slot="cabinet-webgl-canvas"');

      // Section 06 — Proof of Load: 3D Lidar Reconstruction Chamber
      expect(html).toContain('id="proof-of-load"');
      expect(html).toContain('data-slot="proof-of-load"');
      expect(html).toContain('data-slot="proof-of-load-chapter"');
      expect(html).toContain('data-slot="proof-lidar-canvas"');
      expect(html).toContain('data-slot="proof-profile-tabs"');
      expect(html).toContain('data-slot="proof-lidar-slider"');
      expect(html).toContain('data-slot="proof-of-load-cta"');
      expect(html).toContain(
        escapeHtml(messages.Home.proofOfLoad.headingLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.proofOfLoad.headingLine2),
      );
      expect(html).toContain("SQUAT");
      expect(html).toContain("95 → 130");
      expect(html).toContain("BENCH");
      expect(html).toContain("75 → 105");
      expect(html).not.toContain('data-slot="proof-ledger-rows"');

      // Section 07 — System Access: 3D System Capacity & Module Morph Field directly below Section 06
      expect(html).toContain('id="pricing"');
      expect(html).toContain('data-slot="pricing"');
      expect(html).toContain('data-slot="pricing-chapter"');
      expect(html).toContain('data-slot="pricing-webgl-canvas"');
      expect(html).toContain('data-slot="pricing-billing-toggle"');
      expect(html).toContain('data-slot="pricing-tier-tabs"');
      expect(html).toContain('data-slot="pricing-module-strip"');
      expect(html).toContain('data-slot="pricing-primary-cta"');
      expect(html).toContain(escapeHtml(messages.Home.pricing.heading));
      expect(html.indexOf('id="proof-of-load"')).toBeLessThan(
        html.indexOf('id="pricing"'),
      );

      // Section 08 — Specifications: Interactive Verification Bench + Leica Vernier Rail directly below Section 07
      expect(html).toContain('id="faq"');
      expect(html).toContain('data-slot="faq"');
      expect(html).toContain('data-slot="faq-chapter"');
      expect(html).toContain('data-slot="faq-bench-stage"');
      expect(html).toContain('data-slot="faq-vernier-rail"');
      expect(html).toContain('data-slot="faq-vernier-needle"');
      expect(html).toContain('data-slot="faq-instrument-nutrition"');
      expect(html).toContain(escapeHtml(messages.Home.faq.heading));
      expect(html.indexOf('id="pricing"')).toBeLessThan(
        html.indexOf('id="faq"'),
      );
      expect(html.indexOf('id="faq"')).toBeLessThan(html.indexOf('id="start"'));

      // Section 09 — Closing CTA: The Tension Horizon directly below Section 08
      expect(html).toContain('id="start"');
      expect(html).toContain('data-slot="closing-cta"');
      expect(html).toContain('data-slot="closing-cta-chapter"');
      expect(html).toContain('data-slot="tension-horizon-svg"');
      expect(html).toContain('data-slot="tension-chalk-canvas"');
      expect(html).toContain('data-slot="closing-cta-primary"');
      expect(html).toContain('data-slot="closing-cta-secondary"');
      expect(html).toContain(`href="/${locale}/sign-up"`);
      expect(html).toContain(escapeHtml(messages.Home.closing.heading));
      expect(html).not.toContain('data-slot="closing-horizon"');

      // Full-document links, public DB-free isolation, zero missing i18n keys
      expect(html).toContain(`href="/${locale}/sign-in"`);
      expect(html).toContain(`href="/${locale}/exercises"`);
      expect(html).toContain(`href="/${locale}/programs"`);
      expect(html).not.toContain("data-private-content");
      expect(html).not.toContain("Home.");
      expect(html).not.toContain("Visuals.");

      // Zero em-dashes in Home or Visuals editorial copy
      const editorialStrings = [
        ...collectLeafStrings(messages.Home),
        ...collectLeafStrings(messages.Visuals),
      ];
      for (const text of editorialStrings) {
        expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
      }
    },
  );

  it("enforces public DB-free, cookie-free, storage-free, client-Link-free, and glass-free-content boundaries across Homepage sources", () => {
    const files = [
      resolve(process.cwd(), "src/app/[locale]/(marketing)/page.tsx"),
      ...collectSourceFiles(resolve(process.cwd(), "src/features/home")),
    ];

    const forbiddenPatterns = [
      /\b(localStorage|sessionStorage|indexedDB|IndexedDB)\b/,
      /next\/headers/,
      /optionalPublicActor/,
      /currentActor/,
      /@\/db\//,
      /@\/i18n\/navigation/,
      /next\/link/,
      /backdrop-blur/,
      /backdrop-filter/,
      /liquid-glass-/,
    ];

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const pattern of forbiddenPatterns) {
        expect(
          pattern.test(source),
          `Forbidden pattern ${pattern} found in ${file}`,
        ).toBe(false);
      }
    }
  });
});
