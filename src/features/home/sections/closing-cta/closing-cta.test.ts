import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClosingCtaSection } from "@/features/home/sections/closing-cta";
import type { ClosingCtaTranslator } from "@/features/home/sections/closing-cta/closing-cta-section";
import {
  BARBELL_LOCKOUT_SPRING,
  BARBELL_WHIP_SPRING,
  buildBarbellGeometrySnapshot,
  buildBeamPathD,
  clampCanvasDpr,
  clampLoadKg,
  clampMagneticOffset,
  computeKnurlingGeometry,
  computePointerLoadKg,
  DEFAULT_BASELINE_Y,
  DEFAULT_STAGE_WIDTH,
  deflectionPxToLoadKg,
  DESKTOP_MAX_DEFLECTION_PX,
  evaluateBeamDeflectionPx,
  evaluateBeamTangentAngleRad,
  evaluateEulerBernoulliSlopeUnit,
  evaluateEulerBernoulliUnit,
  loadKgToDeflectionPx,
  MAX_DPR,
  MAX_LOAD_KG,
  MAX_MAGNETIC_OFFSET_PX,
  MIN_DPR,
  MIN_LOAD_KG,
  MOBILE_MAX_DEFLECTION_PX,
  resolveKnurlingLeftZone,
  resolveMaxDeflectionPx,
  RESTING_LOAD_KG,
  stepSpring,
} from "@/features/home/sections/closing-cta/tension-physics";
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

describe("Section 09 Euler-Bernoulli barbell deflection physics & geometry", () => {
  it("satisfies clamped-clamped boundary conditions y(0)=y(1)=0 and y'(0)=y'(1)=0 across load positions", () => {
    for (const loadX of [0.22, 0.35, 0.5, 0.65, 0.78]) {
      expect(evaluateEulerBernoulliUnit(0, loadX)).toBe(0);
      expect(evaluateEulerBernoulliUnit(1, loadX)).toBe(0);
      expect(evaluateEulerBernoulliUnit(-0.2, loadX)).toBe(0);
      expect(evaluateEulerBernoulliUnit(1.2, loadX)).toBe(0);
      expect(evaluateEulerBernoulliUnit(Number.NaN, loadX)).toBe(0);

      expect(evaluateEulerBernoulliSlopeUnit(0, loadX)).toBe(0);
      expect(evaluateEulerBernoulliSlopeUnit(1, loadX)).toBe(0);
      expect(evaluateBeamDeflectionPx(0, 24, loadX)).toBe(0);
      expect(evaluateBeamDeflectionPx(1, 24, loadX)).toBe(0);
      expect(evaluateBeamTangentAngleRad(0, 24, 1440, loadX)).toBe(0);
      expect(evaluateBeamTangentAngleRad(1, 24, 1440, loadX)).toBe(0);
    }

    // Exact center-load peak unity and left-right mirror symmetry
    expect(evaluateEulerBernoulliUnit(0.5, 0.5)).toBeCloseTo(1, 10);
    expect(evaluateEulerBernoulliSlopeUnit(0.5, 0.5)).toBeCloseTo(0, 10);

    for (const u of [0.1, 0.2, 0.3, 0.4]) {
      expect(evaluateEulerBernoulliUnit(u, 0.5)).toBeCloseTo(
        evaluateEulerBernoulliUnit(1 - u, 0.5),
        10,
      );
      expect(evaluateEulerBernoulliSlopeUnit(u, 0.5)).toBeCloseTo(
        -evaluateEulerBernoulliSlopeUnit(1 - u, 0.5),
        10,
      );
    }
  });

  it("scales peak deflection monotonically and flattens identically to zero at Lockout", () => {
    const dLight = evaluateBeamDeflectionPx(0.5, 8, 0.5);
    const dRest = evaluateBeamDeflectionPx(0.5, 21, 0.5);
    const dHeavy = evaluateBeamDeflectionPx(0.5, 30, 0.5);

    expect(dLight).toBeLessThan(dRest);
    expect(dRest).toBeLessThan(dHeavy);

    // Lockout (deflectionPx = 0) produces razor-straight horizontal shaft and zero angles
    const lockout = buildBarbellGeometrySnapshot({
      widthPx: DEFAULT_STAGE_WIDTH,
      baselineY: DEFAULT_BASELINE_Y,
      deflectionPx: 0,
      loadXRatio: 0.5,
    });
    expect(lockout.centerDeflectionPx).toBe(0);
    expect(lockout.centerApexY).toBe(DEFAULT_BASELINE_Y);
    expect(lockout.shaftPath.startsWith("M0.00 92.00")).toBe(true);
    expect(lockout.shaftPath.endsWith("L1440.00 92.00")).toBe(true);
    expect(lockout.shaftPath).not.toContain("NaN");

    const flatKnurling = computeKnurlingGeometry({
      widthPx: DEFAULT_STAGE_WIDTH,
      baselineY: DEFAULT_BASELINE_Y,
      deflectionPx: 0,
      loadXRatio: 0.5,
    });
    for (const tick of flatKnurling.ticks) {
      expect(tick.angleRad).toBe(0);
    }
  });

  it("computes symmetric, finite 810MM knurling ticks and ring grooves aligned to beam tangent angles", () => {
    const desktopZone = resolveKnurlingLeftZone(DEFAULT_STAGE_WIDTH);
    const mobileZone = resolveKnurlingLeftZone(375);
    expect(mobileZone.tickCount).toBeLessThan(desktopZone.tickCount);

    const deflectionPx = loadKgToDeflectionPx(
      RESTING_LOAD_KG,
      resolveMaxDeflectionPx(DEFAULT_STAGE_WIDTH),
    );
    expect(deflectionPx).toBeGreaterThanOrEqual(18);
    expect(deflectionPx).toBeLessThanOrEqual(24);

    const { ticks, ringGrooves } = computeKnurlingGeometry({
      widthPx: DEFAULT_STAGE_WIDTH,
      baselineY: DEFAULT_BASELINE_Y,
      deflectionPx,
      loadXRatio: 0.5,
    });

    const leftTicks = ticks.filter((t) => t.side === "left");
    const rightTicks = ticks.filter((t) => t.side === "right");
    expect(leftTicks.length).toBeGreaterThan(20);
    expect(leftTicks.length).toBe(rightTicks.length);
    expect(ringGrooves).toHaveLength(4);

    for (let i = 0; i < leftTicks.length; i += 1) {
      const left = leftTicks[i];
      const right = rightTicks[i];
      if (!left || !right) continue;

      // Every coordinate and tangent angle must be finite
      for (const value of [
        left.x1,
        left.y1,
        left.x2,
        left.y2,
        left.angleRad,
        right.x1,
        right.y1,
        right.x2,
        right.y2,
        right.angleRad,
      ]) {
        expect(Number.isFinite(value)).toBe(true);
      }

      // Smooth 810mm ring gap must contain no ticks
      expect(
        left.u >= desktopZone.ringGapStartU &&
          left.u <= desktopZone.ringGapEndU,
      ).toBe(false);

      // Mirror symmetry around u = 0.5 under symmetric center load
      expect(left.u + right.u).toBeCloseTo(1, 8);
      expect(left.angleRad).toBeCloseTo(-right.angleRad, 8);
      expect((left.y1 + left.y2) / 2).toBeCloseTo((right.y1 + right.y2) / 2, 6);
    }

    const beamPath = buildBeamPathD({
      widthPx: DEFAULT_STAGE_WIDTH,
      baselineY: DEFAULT_BASELINE_Y,
      deflectionPx,
      normalOffsetPx: -1.15,
    });
    expect(beamPath.startsWith("M")).toBe(true);
    expect(beamPath).not.toContain("NaN");
  });

  it("clamps load telemetry to [20, 200] KG, magnetic pull to <= 6px, and canvas DPR to [1, 2]", () => {
    expect(MIN_LOAD_KG).toBe(20);
    expect(MAX_LOAD_KG).toBe(200);
    expect(RESTING_LOAD_KG).toBe(140);

    expect(clampLoadKg(-100)).toBe(20);
    expect(clampLoadKg(20)).toBe(20);
    expect(clampLoadKg(140)).toBe(140);
    expect(clampLoadKg(500)).toBe(200);
    expect(clampLoadKg(Number.NaN)).toBe(RESTING_LOAD_KG);

    // Far edge pointer drops load cleanly to 20 KG; centered downward pull reaches 200 KG
    expect(computePointerLoadKg(0, 0)).toBe(20);
    expect(computePointerLoadKg(1, 0)).toBe(20);
    expect(computePointerLoadKg(0.5, 0)).toBe(165);
    expect(computePointerLoadKg(0.5, 1)).toBe(200);

    expect(resolveMaxDeflectionPx(1440)).toBe(DESKTOP_MAX_DEFLECTION_PX);
    expect(resolveMaxDeflectionPx(375)).toBe(MOBILE_MAX_DEFLECTION_PX);

    const restDefl = loadKgToDeflectionPx(140, DESKTOP_MAX_DEFLECTION_PX);
    expect(deflectionPxToLoadKg(restDefl, DESKTOP_MAX_DEFLECTION_PX)).toBe(140);
    expect(deflectionPxToLoadKg(0, DESKTOP_MAX_DEFLECTION_PX)).toBe(20);
    expect(deflectionPxToLoadKg(999, DESKTOP_MAX_DEFLECTION_PX)).toBe(200);

    // Magnetic offset strictly clamped <= 6px radially
    expect(MAX_MAGNETIC_OFFSET_PX).toBe(6);
    const farPull = clampMagneticOffset(40, -30);
    expect(Math.hypot(farPull.x, farPull.y)).toBeCloseTo(6, 6);
    const smallPull = clampMagneticOffset(2, -3);
    expect(smallPull).toEqual({ x: 2, y: -3 });
    expect(clampMagneticOffset(Number.NaN, 10)).toEqual({ x: 0, y: 0 });

    // DPR strictly clamped to [1, 2]
    expect(clampCanvasDpr(Number.NaN)).toBe(MIN_DPR);
    expect(clampCanvasDpr(0.5)).toBe(MIN_DPR);
    expect(clampCanvasDpr(1.5)).toBe(1.5);
    expect(clampCanvasDpr(3)).toBe(MAX_DPR);
  });

  it("converges damped barbell whip and Lockout springs stably without divergence", () => {
    // Rack-drop whip spring settles cleanly onto resting deflection
    let whipState = { value: 2, velocity: 280 };
    for (let frame = 0; frame < 180; frame += 1) {
      whipState = stepSpring(whipState, 21, BARBELL_WHIP_SPRING, 1 / 60);
      expect(Number.isFinite(whipState.value)).toBe(true);
      expect(Number.isFinite(whipState.velocity)).toBe(true);
    }
    expect(whipState.value).toBeCloseTo(21, 1);

    // Lockout spring snaps flexed bar cleanly to 0 within 0.6s
    let lockoutState = { value: 24, velocity: 0 };
    for (let frame = 0; frame < 45; frame += 1) {
      lockoutState = stepSpring(
        lockoutState,
        0,
        BARBELL_LOCKOUT_SPRING,
        1 / 60,
      );
    }
    expect(Math.abs(lockoutState.value)).toBeLessThan(0.25);

    // Resilient to malformed NaN state
    expect(
      stepSpring(
        { value: Number.NaN, velocity: Number.NaN },
        14,
        BARBELL_WHIP_SPRING,
        1 / 60,
      ),
    ).toEqual({ value: 14, velocity: 0 });
  });
});

describe("Section 09 Closing CTA SSR, AZ/EN parity, and anti-slop safety invariants", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders <section id='start'>, chapter 09, monumental headline, 810MM/140 KG, verified public links, SVG barbell, and 2D chalk canvas in %s",
    (locale: Locale, messages) => {
      const t = createScopedTranslator<ClosingCtaTranslator>(
        messages.Home.closing,
      );

      const html = renderToStaticMarkup(
        createElement(ClosingCtaSection, { locale, t }),
      );

      expect(html).toContain('id="start"');
      expect(html).toContain('data-slot="closing-cta"');
      expect(html).toContain('data-slot="closing-cta-chapter"');
      expect(html).toContain(">09<");
      expect(html).toContain(escapeHtml(messages.Home.closing.heading));
      expect(html).toContain(
        locale === "az" ? "ŞTANQI YÜKLƏ." : "LOAD THE BAR.",
      );

      // Full-bleed native SVG barbell + 810MM knurling + sparse 2D chalk canvas
      expect(html).toContain('data-slot="tension-horizon-svg"');
      expect(html).toContain('data-slot="tension-steel-shaft"');
      expect(html).toContain('data-slot="tension-knurling-primary"');
      expect(html).toContain('data-slot="tension-knurling-secondary"');
      expect(html).toContain('data-slot="tension-ring-grooves"');
      expect(html).toContain('data-slot="tension-contact-sheen"');
      expect(html).toContain('data-slot="tension-lockout-pulse"');
      expect(html).toContain('data-slot="tension-chalk-canvas"');

      // Telemetry 810MM + resting 140 KG
      expect(html).toContain('data-slot="closing-cta-spec-left"');
      expect(html).toContain(">810MM<");
      expect(html).toContain('data-slot="closing-cta-load-readout"');
      expect(html).toContain(">140 KG<");

      // Primary solid #C8FF00 pill CTA bound to verified /{locale}/sign-up full-document route
      expect(html).toContain('data-slot="closing-cta-primary"');
      expect(html).toContain(`href="/${locale}/sign-up"`);
      expect(html).toContain('data-full-document-link="true"');
      expect(html).toContain("bg-brand");
      expect(html).toContain("min-h-14");
      expect(html).toContain(escapeHtml(messages.Home.closing.primaryCta));

      // Honest 3-part mono fact strip
      expect(html).toContain('data-slot="closing-cta-facts"');
      expect(html).toContain(escapeHtml(messages.Home.closing.factBase));
      expect(html).toContain(escapeHtml(messages.Home.closing.factNoCard));
      expect(html).toContain(escapeHtml(messages.Home.closing.factCancel));

      // Quiet secondary route bound to verified /{locale}/exercises
      expect(html).toContain('data-slot="closing-cta-secondary"');
      expect(html).toContain(`href="/${locale}/exercises"`);
      expect(html).toContain("min-h-11");
      expect(html).toContain(escapeHtml(messages.Home.closing.secondaryCta));

      // Negative anti-slop & boundary assertions
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
      expect(html).not.toContain("animate-pulse");
      expect(html).not.toContain("animate-ping");
      expect(html).not.toContain("APEXPRO");
      expect(html).not.toContain("Home.");
      expect(html).not.toContain("—");
    },
  );

  it("enforces AZ/EN leaf-key parity, exact 5-file modular tree, pure RSC entry, and clean WebGL/storage boundaries", () => {
    expect(collectLeafKeys(az.Home.closing)).toEqual(
      collectLeafKeys(en.Home.closing),
    );

    const allStrings = [
      ...collectLeafStrings(az.Home.closing),
      ...collectLeafStrings(en.Home.closing),
    ];
    for (const text of allStrings) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
      expect(text, `Duplicate APEXPRO logo text in "${text}"`).not.toContain(
        "APEXPRO",
      );
    }

    const sectionDir = resolve(
      process.cwd(),
      "src/features/home/sections/closing-cta",
    );
    const files = readdirSync(sectionDir).sort();
    expect(files).toEqual([
      "closing-cta-section.tsx",
      "closing-cta.test.ts",
      "index.ts",
      "tension-horizon-client.tsx",
      "tension-physics.ts",
    ]);

    // Pure Server Component entry (no "use client")
    const serverEntry = readFileSync(
      join(sectionDir, "closing-cta-section.tsx"),
      "utf8",
    );
    expect(serverEntry).not.toContain('"use client"');
    expect(serverEntry).not.toContain("'use client'");

    // Barrel exports ONLY ClosingCtaSection
    const barrelSource = readFileSync(join(sectionDir, "index.ts"), "utf8");
    expect(barrelSource.trim()).toBe(
      'export { ClosingCtaSection } from "@/features/home/sections/closing-cta/closing-cta-section";',
    );

    // Zero browser storage, zero glassmorphism, zero WebGL, zero client Link, zero DB, zero parent traversal, zero eslint-disable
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
      /getContext\(\s*["']webgl/i,
      /\bWebGLRenderingContext\b/,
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
