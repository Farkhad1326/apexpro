import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  clampReconstructionProgress,
  computeDissolvePhase,
  computeIdleScanY,
  DEFAULT_RECONSTRUCTION_PROGRESS,
  DESKTOP_LIDAR_PARTICLE_BUDGET,
  DISSOLVE_DURATION_MS,
  formatSecondaryLiftKg,
  formatWeekNumber,
  IDLE_SCAN_Y_MAX,
  IDLE_SCAN_Y_MIN,
  interpolateReconstructionMetrics,
  LIDAR_PARTICLE_STRIDE_FLOATS,
  MOBILE_LIDAR_PARTICLE_BUDGET,
  progressToScanY,
  PROOF_PROFILE_IDS,
  PROOF_PROFILE_MAP,
  PROOF_PROFILES,
  resolveLidarParticleBudget,
  sampleSilhouetteParticles,
  SCAN_Y_MAX,
  SCAN_Y_MIN,
  scanYToProgress,
} from "@/features/home/sections/proof-of-load/proof-data";
import {
  clampLidarDpr,
  computeSubjectMetricRect,
  dampLidarScalar,
  LIDAR_PARTICLE_FRAGMENT_SHADER_SOURCE,
  LIDAR_PARTICLE_VERTEX_SHADER_SOURCE,
  LIDAR_SURFACE_FRAGMENT_SHADER_SOURCE,
  LIDAR_SURFACE_VERTEX_SHADER_SOURCE,
  screenRatioYToPortraitUvY,
  shouldEnableLidarWebGL,
} from "@/features/home/sections/proof-of-load/proof-lidar-shaders";
import type {
  ProofOfLoadTranslator,
  ProofOfLoadVisualsTranslator,
} from "@/features/home/sections/proof-of-load/proof-of-load-section";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { VISUAL_ASSETS } from "@/lib/visual-assets";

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

import { ProofOfLoadSection } from "@/features/home/sections/proof-of-load";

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

describe("Section 06 3D Lidar Reconstruction pure math, particle sampling, and GLSL guards", () => {
  it("interpolates reconstruction metrics monotonically and clamps out-of-bounds/NaN inputs across all 3 profiles (including 12-week female profile 02)", () => {
    // Profile 01 — Male Strength & Mass (16W, 48 sessions, 74->80 KG, Squat 95->130, Bench 75->105)
    const p1 = PROOF_PROFILE_MAP["profile-01"];
    expect(interpolateReconstructionMetrics(p1, 0)).toEqual({
      progress: 0,
      percent: 0,
      scanY: SCAN_Y_MIN,
      week: 1,
      sessions: 0,
      bodyWeightKg: 74,
      primaryKg: 95,
      secondaryKg: 75,
    });
    expect(interpolateReconstructionMetrics(p1, 1)).toEqual({
      progress: 1,
      percent: 100,
      scanY: SCAN_Y_MAX,
      week: 16,
      sessions: 48,
      bodyWeightKg: 80,
      primaryKg: 130,
      secondaryKg: 105,
    });

    // Profile 02 — Female Recomposition & Tone (12W, 36 sessions, 63->58 KG, RDL 45->80, Hip Thrust 60->110)
    const p2 = PROOF_PROFILE_MAP["profile-02"];
    expect(interpolateReconstructionMetrics(p2, 0)).toEqual({
      progress: 0,
      percent: 0,
      scanY: SCAN_Y_MIN,
      week: 1,
      sessions: 0,
      bodyWeightKg: 63,
      primaryKg: 45,
      secondaryKg: 60,
    });
    const p2Mid = interpolateReconstructionMetrics(p2, 0.5);
    expect(p2Mid.week).toBe(7);
    expect(p2Mid.sessions).toBe(18);
    expect(p2Mid.bodyWeightKg).toBe(61);
    expect(p2Mid.primaryKg).toBe(63);
    expect(p2Mid.secondaryKg).toBe(85);
    expect(interpolateReconstructionMetrics(p2, 1)).toEqual({
      progress: 1,
      percent: 100,
      scanY: SCAN_Y_MAX,
      week: 12,
      sessions: 36,
      bodyWeightKg: 58,
      primaryKg: 80,
      secondaryKg: 110,
    });

    // Profile 03 — Male Athletic Definition (16W, 52 sessions, 89->79 KG, Deadlift 120->165, Pull-Up 0->+15)
    const p3 = PROOF_PROFILE_MAP["profile-03"];
    expect(interpolateReconstructionMetrics(p3, 0)).toEqual({
      progress: 0,
      percent: 0,
      scanY: SCAN_Y_MIN,
      week: 1,
      sessions: 0,
      bodyWeightKg: 89,
      primaryKg: 120,
      secondaryKg: 0,
    });
    expect(interpolateReconstructionMetrics(p3, 1)).toEqual({
      progress: 1,
      percent: 100,
      scanY: SCAN_Y_MAX,
      week: 16,
      sessions: 52,
      bodyWeightKg: 79,
      primaryKg: 165,
      secondaryKg: 15,
    });

    // Verify strict monotonicity across 21 sample steps for every profile
    for (const profile of PROOF_PROFILES) {
      let prev = interpolateReconstructionMetrics(profile, 0);
      const bwDirection = Math.sign(
        profile.bodyWeightEndKg - profile.bodyWeightStartKg,
      );

      for (let step = 1; step <= 20; step += 1) {
        const curr = interpolateReconstructionMetrics(profile, step / 20);
        expect(curr.percent).toBeGreaterThanOrEqual(prev.percent);
        expect(curr.scanY).toBeGreaterThanOrEqual(prev.scanY);
        expect(curr.week).toBeGreaterThanOrEqual(prev.week);
        expect(curr.sessions).toBeGreaterThanOrEqual(prev.sessions);
        expect(curr.primaryKg).toBeGreaterThanOrEqual(prev.primaryKg);
        expect(curr.secondaryKg).toBeGreaterThanOrEqual(prev.secondaryKg);
        if (bwDirection >= 0) {
          expect(curr.bodyWeightKg).toBeGreaterThanOrEqual(prev.bodyWeightKg);
        } else {
          expect(curr.bodyWeightKg).toBeLessThanOrEqual(prev.bodyWeightKg);
        }
        prev = curr;
      }

      // Clamping & malformed inputs
      expect(interpolateReconstructionMetrics(profile, -4)).toEqual(
        interpolateReconstructionMetrics(profile, 0),
      );
      expect(interpolateReconstructionMetrics(profile, 3.5)).toEqual(
        interpolateReconstructionMetrics(profile, 1),
      );
      expect(interpolateReconstructionMetrics(profile, Number.NaN)).toEqual(
        interpolateReconstructionMetrics(profile, 0),
      );
      expect(
        interpolateReconstructionMetrics(profile, Number.POSITIVE_INFINITY),
      ).toEqual(interpolateReconstructionMetrics(profile, 0));
    }

    expect(clampReconstructionProgress(-1)).toBe(0);
    expect(clampReconstructionProgress(2)).toBe(1);
    expect(clampReconstructionProgress(Number.NaN)).toBe(0);
    expect(scanYToProgress(progressToScanY(0.64))).toBeCloseTo(0.64, 6);
    expect(formatWeekNumber(1)).toBe("01");
    expect(formatWeekNumber(12)).toBe("12");
    expect(formatSecondaryLiftKg(15, true)).toBe("+15");
    expect(formatSecondaryLiftKg(0, true)).toBe("0");
    expect(formatSecondaryLiftKg(105, false)).toBe("105");
  });

  it("keeps computeIdleScanY strictly bounded inside [0.25, 0.72] and phase-aligned at t = 0", () => {
    const startScanY = computeIdleScanY(0);
    expect(startScanY).toBeCloseTo(
      progressToScanY(DEFAULT_RECONSTRUCTION_PROGRESS),
      2,
    );

    const sampleTimes = [
      -120,
      -5.5,
      0,
      0.5,
      1.7,
      3.14,
      6.28,
      11.4,
      25,
      999,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ];
    for (const sec of sampleTimes) {
      const y = computeIdleScanY(sec);
      expect(Number.isFinite(y)).toBe(true);
      expect(y).toBeGreaterThanOrEqual(IDLE_SCAN_Y_MIN);
      expect(y).toBeLessThanOrEqual(IDLE_SCAN_Y_MAX);
    }

    // Confirm genuine smooth oscillation across a cycle
    let minObserved = 1;
    let maxObserved = 0;
    for (let i = 0; i < 120; i += 1) {
      const y = computeIdleScanY(i * 0.15);
      minObserved = Math.min(minObserved, y);
      maxObserved = Math.max(maxObserved, y);
    }
    expect(minObserved).toBeLessThan(0.28);
    expect(maxObserved).toBeGreaterThan(0.69);
  });

  it("evaluates computeDissolvePhase with peak burst and zero-flicker surface handoff at midpoint", () => {
    const start = computeDissolvePhase(0, DISSOLVE_DURATION_MS);
    expect(start).toEqual({
      morph: 0,
      burst: 0,
      showIncomingTextures: false,
      surfaceVisibility: 1,
      active: false,
    });

    const mid = computeDissolvePhase(
      DISSOLVE_DURATION_MS * 0.5,
      DISSOLVE_DURATION_MS,
    );
    expect(mid.morph).toBeCloseTo(0.5, 4);
    expect(mid.burst).toBeCloseTo(1, 4);
    expect(mid.showIncomingTextures).toBe(true);
    expect(mid.surfaceVisibility).toBe(0);
    expect(mid.active).toBe(true);

    const early = computeDissolvePhase(
      DISSOLVE_DURATION_MS * 0.25,
      DISSOLVE_DURATION_MS,
    );
    expect(early.showIncomingTextures).toBe(false);
    expect(early.burst).toBeGreaterThan(0.1);
    expect(early.surfaceVisibility).toBeGreaterThan(0.5);

    const late = computeDissolvePhase(
      DISSOLVE_DURATION_MS * 0.78,
      DISSOLVE_DURATION_MS,
    );
    expect(late.showIncomingTextures).toBe(true);
    expect(late.surfaceVisibility).toBeGreaterThan(0.5);

    const done = computeDissolvePhase(
      DISSOLVE_DURATION_MS + 100,
      DISSOLVE_DURATION_MS,
    );
    expect(done).toEqual({
      morph: 1,
      burst: 0,
      showIncomingTextures: true,
      surfaceVisibility: 1,
      active: false,
    });

    expect(computeDissolvePhase(Number.NaN).active).toBe(false);
  });

  it("deterministically samples silhouette-locked particles in spatial bands with valid bounds", () => {
    const w = 64;
    const h = 64;
    const rgba = new Uint8ClampedArray(w * h * 4);
    // Paint a centered synthetic athlete torso silhouette against pure black void
    for (let y = 12; y < 56; y += 1) {
      for (let x = 20; x < 44; x += 1) {
        const idx = (y * w + x) * 4;
        rgba[idx] = 200;
        rgba[idx + 1] = 190;
        rgba[idx + 2] = 180;
        rgba[idx + 3] = 255;
      }
    }

    const cloudA = sampleSilhouetteParticles(rgba, w, h, 300, 0x51c7a93d);
    const cloudB = sampleSilhouetteParticles(rgba, w, h, 300, 0x51c7a93d);
    expect(cloudA.count).toBe(300);
    expect(cloudA.data.length).toBe(300 * LIDAR_PARTICLE_STRIDE_FLOATS);
    expect(Array.from(cloudA.data)).toEqual(Array.from(cloudB.data));

    for (let i = 0; i < cloudA.count; i += 1) {
      const base = i * LIDAR_PARTICLE_STRIDE_FLOATS;
      const nx = cloudA.data[base] ?? -1;
      const ny = cloudA.data[base + 1] ?? -1;
      const lum = cloudA.data[base + 2] ?? -1;
      const depth = cloudA.data[base + 3] ?? -1;
      const seed = cloudA.data[base + 4] ?? -1;
      expect(nx).toBeGreaterThan(0.2);
      expect(nx).toBeLessThan(0.8);
      expect(ny).toBeGreaterThan(0.1);
      expect(ny).toBeLessThan(0.95);
      expect(lum).toBeGreaterThan(0.5);
      expect(depth).toBeGreaterThanOrEqual(0);
      expect(depth).toBeLessThanOrEqual(1);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(1);
    }

    // Empty black frame produces 0 particles cleanly
    const black = new Uint8ClampedArray(32 * 32 * 4);
    expect(sampleSilhouetteParticles(black, 32, 32, 100)).toEqual({
      data: new Float32Array(0),
      count: 0,
    });
    expect(sampleSilhouetteParticles(rgba, 0, 64, 100).count).toBe(0);

    expect(resolveLidarParticleBudget(375)).toBe(MOBILE_LIDAR_PARTICLE_BUDGET);
    expect(resolveLidarParticleBudget(1440)).toBe(
      DESKTOP_LIDAR_PARTICLE_BUDGET,
    );
  });

  it("guards ALL GLSL fragment shaders with GL_FRAGMENT_PRECISION_HIGH and validates DPR, projection rect, and WebGL lifecycle gating", () => {
    for (const fragSource of [
      LIDAR_SURFACE_FRAGMENT_SHADER_SOURCE,
      LIDAR_PARTICLE_FRAGMENT_SHADER_SOURCE,
    ]) {
      expect(fragSource).toContain("#ifdef GL_FRAGMENT_PRECISION_HIGH");
      expect(fragSource).toContain("precision highp float;");
      expect(fragSource).toContain("#else");
      expect(fragSource).toContain("precision mediump float;");
      expect(fragSource).toContain("#endif");
    }

    expect(LIDAR_SURFACE_VERTEX_SHADER_SOURCE).toContain("vScreen");
    expect(LIDAR_SURFACE_FRAGMENT_SHADER_SOURCE).toContain("uScanY");
    expect(LIDAR_SURFACE_FRAGMENT_SHADER_SOURCE).toContain("uPointerPlane");
    expect(LIDAR_PARTICLE_VERTEX_SHADER_SOURCE).toContain("aFromPos");
    expect(LIDAR_PARTICLE_VERTEX_SHADER_SOURCE).toContain("aToPos");
    expect(LIDAR_PARTICLE_VERTEX_SHADER_SOURCE).toContain("uMorph");
    expect(LIDAR_PARTICLE_VERTEX_SHADER_SOURCE).toContain("uBurst");

    expect(clampLidarDpr(Number.NaN)).toBe(1);
    expect(clampLidarDpr(0.5)).toBe(1);
    expect(clampLidarDpr(1.75)).toBe(1.75);
    expect(clampLidarDpr(3)).toBe(2);

    expect(
      shouldEnableLidarWebGL({ prefersReducedMotion: true, hasWebGL: true }),
    ).toBe(false);
    expect(
      shouldEnableLidarWebGL({ prefersReducedMotion: false, hasWebGL: false }),
    ).toBe(false);
    expect(
      shouldEnableLidarWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: true,
      }),
    ).toBe(false);
    expect(
      shouldEnableLidarWebGL({ prefersReducedMotion: false, hasWebGL: true }),
    ).toBe(true);

    expect(dampLidarScalar(0, 1, 10, 0.1)).toBeGreaterThan(0.5);
    expect(dampLidarScalar(0.3, 1, 10, 0)).toBe(0.3);

    // Desktop places subject cleanly into the center-right open void (centerX > 0)
    const desktopRect = computeSubjectMetricRect(1440, 840);
    expect(desktopRect[0]).toBeGreaterThan(0.15);
    expect(desktopRect[2]).toBeGreaterThan(0.45);
    // Mobile centers horizontally at x = 0
    const mobileRect = computeSubjectMetricRect(375, 375);
    expect(mobileRect[0]).toBe(0);

    const topUv = screenRatioYToPortraitUvY(0, desktopRect);
    const botUv = screenRatioYToPortraitUvY(1, desktopRect);
    expect(topUv).toBe(SCAN_Y_MIN);
    expect(botUv).toBe(SCAN_Y_MAX);
  });
});

describe("Section 06 (Proof of Load: 3D Lidar Reconstruction) SSR, localization, disk portraits, and architectural guardrails", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders chapter 06, all 3 athlete tabs, vertical accessible slider, WebGL canvas, live telemetry, public /programs CTA, honest disclaimer, zero duplicate APEXPRO logo, zero glassmorphism, and zero legacy ledger markup in %s",
    (locale: Locale, messages) => {
      const t = createScopedTranslator<ProofOfLoadTranslator>(
        messages.Home.proofOfLoad,
      );
      const visuals = createScopedTranslator<ProofOfLoadVisualsTranslator>(
        messages.Visuals,
      );

      const html = renderToStaticMarkup(
        createElement(ProofOfLoadSection, { locale, t, visuals }),
      );

      // Section landmark, locked monumental desktop viewport, chapter 06
      expect(html).toContain('id="proof-of-load"');
      expect(html).toContain('data-slot="proof-of-load"');
      expect(html).toContain("lg:h-[clamp(700px,100svh,900px)]");
      expect(html).toContain('data-slot="proof-of-load-chapter"');
      expect(html).toContain(">06<");
      expect(html).toContain(
        escapeHtml(messages.Home.proofOfLoad.headingLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.proofOfLoad.headingLine2),
      );

      // All 3 borderless athlete profile tabs (01 / 02 / 03)
      expect(html).toContain('role="tablist"');
      for (const profileId of PROOF_PROFILE_IDS) {
        expect(html).toContain(`data-profile-id="${profileId}"`);
        expect(html).toContain(`id="proof-profile-tab-${profileId}"`);
      }
      expect(html).toContain(
        escapeHtml(messages.Home.proofOfLoad.profiles.profile01.title),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.proofOfLoad.profiles.profile02.title),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.proofOfLoad.profiles.profile03.title),
      );

      // WebGL <canvas> & accessible vertical Leica slider
      expect(html).toContain("<canvas");
      expect(html).toContain('data-slot="proof-lidar-canvas"');
      expect(html).toContain('role="slider"');
      expect(html).toContain('aria-orientation="vertical"');
      expect(html).toContain('aria-valuemin="0"');
      expect(html).toContain('aria-valuemax="100"');
      expect(html).toContain('aria-valuenow="64"');
      expect(html).toContain(
        escapeHtml(messages.Home.proofOfLoad.hud.reconstructionLabel),
      );

      // Live scan-synced telemetry & profile 01 baseline->target proof
      expect(html).toContain('data-slot="proof-lidar-telemetry"');
      expect(html).toContain("74 → 80 KG");
      expect(html).toContain("SQUAT");
      expect(html).toContain("95 → 130");
      expect(html).toContain("BENCH");
      expect(html).toContain("75 → 105");
      expect(html).toContain(VISUAL_ASSETS.proofBlock01Before.src);
      expect(html).toContain(VISUAL_ASSETS.proofBlock01After.src);

      // Public full-document /programs CTA & honest disclaimer
      expect(html).toContain('data-slot="proof-of-load-cta"');
      expect(html).toContain(`href="/${locale}/programs"`);
      expect(html).toContain('data-full-document-link="true"');
      expect(html).toContain(escapeHtml(messages.Home.proofOfLoad.cta));
      expect(html).toContain('data-slot="proof-lidar-disclaimer"');
      expect(html).toContain(escapeHtml(messages.Home.proofOfLoad.disclaimer));

      // Zero duplicate APEXPRO logo, zero glassmorphism, zero pulsing dots, zero legacy ledger classes
      expect(html).not.toContain("APEXPRO");
      expect(html).not.toContain("animate-pulse");
      expect(html).not.toContain("animate-ping");
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
      expect(html).not.toContain("proof-ledger");
      expect(html).not.toContain("proof-sparkline");
      expect(html).not.toContain("proof-inline-dossier");
      expect(html).not.toContain("Home.");
      expect(html).not.toContain("Visuals.");

      // Verify Profile 02 (12-week female) & Profile 03 (Pull-Up +15) render cleanly at 100%
      const femaleHtml = renderToStaticMarkup(
        createElement(ProofOfLoadSection, {
          locale,
          t,
          visuals,
          defaultProfileId: "profile-02",
          defaultProgress: 1,
        }),
      );
      expect(femaleHtml).toContain("W12");
      expect(femaleHtml).toContain("63 → 58 KG");
      expect(femaleHtml).toContain("RDL");
      expect(femaleHtml).toContain("HIP THRUST");

      const definitionHtml = renderToStaticMarkup(
        createElement(ProofOfLoadSection, {
          locale,
          t,
          visuals,
          defaultProfileId: "profile-03",
          defaultProgress: 1,
        }),
      );
      expect(definitionHtml).toContain("DEADLIFT");
      expect(definitionHtml).toContain("PULL-UP");
      expect(definitionHtml).toContain("+15 KG");
    },
  );

  it("verifies AZ/EN parity, all 6 WebP portraits on disk, exact modular directory tree, pure RSC entry, and strict architectural boundaries", () => {
    expect(collectLeafKeys(az.Home.proofOfLoad)).toEqual(
      collectLeafKeys(en.Home.proofOfLoad),
    );

    const allStrings = [
      ...collectLeafStrings(az.Home.proofOfLoad),
      ...collectLeafStrings(en.Home.proofOfLoad),
      az.Visuals.proofBlock01BeforeAlt,
      az.Visuals.proofBlock01AfterAlt,
      az.Visuals.proofBlock02BeforeAlt,
      az.Visuals.proofBlock02AfterAlt,
      az.Visuals.proofBlock03BeforeAlt,
      az.Visuals.proofBlock03AfterAlt,
      en.Visuals.proofBlock01BeforeAlt,
      en.Visuals.proofBlock01AfterAlt,
      en.Visuals.proofBlock02BeforeAlt,
      en.Visuals.proofBlock02AfterAlt,
      en.Visuals.proofBlock03BeforeAlt,
      en.Visuals.proofBlock03AfterAlt,
    ];
    for (const text of allStrings) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
    }

    // All 6 optimized 960x960 .webp portraits exist cleanly on disk
    const portraitFiles = [
      "profile-01-before.webp",
      "profile-01-after.webp",
      "profile-02-before.webp",
      "profile-02-after.webp",
      "profile-03-before.webp",
      "profile-03-after.webp",
    ];
    for (const file of portraitFiles) {
      const fullPath = resolve(process.cwd(), "public/visuals/proof", file);
      expect(existsSync(fullPath), `Missing ${file}`).toBe(true);
      const bytes = statSync(fullPath).size;
      expect(bytes).toBeGreaterThan(45_000);
      expect(bytes).toBeLessThan(120_000);
    }

    // Exact modular directory tree confirming complete removal of legacy ledger/sparkline/hover files
    const sectionDir = resolve(
      process.cwd(),
      "src/features/home/sections/proof-of-load",
    );
    const files = readdirSync(sectionDir).sort();
    expect(files).toEqual([
      "index.ts",
      "proof-data.ts",
      "proof-lidar-canvas.tsx",
      "proof-lidar-client.tsx",
      "proof-lidar-hud.tsx",
      "proof-lidar-shaders.ts",
      "proof-of-load-section.tsx",
      "proof-of-load.test.ts",
    ]);

    // Pure Server Component entry (no "use client")
    const serverEntry = readFileSync(
      join(sectionDir, "proof-of-load-section.tsx"),
      "utf8",
    );
    expect(serverEntry).not.toContain('"use client"');
    expect(serverEntry).not.toContain("'use client'");

    // Public barrel exports ONLY ProofOfLoadSection
    const barrelSource = readFileSync(join(sectionDir, "index.ts"), "utf8");
    expect(barrelSource.trim()).toBe(
      'export { ProofOfLoadSection } from "@/features/home/sections/proof-of-load/proof-of-load-section";',
    );

    // Zero browser storage, zero glassmorphism, zero client Link, zero DB, zero parent traversal, zero eslint-disable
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
