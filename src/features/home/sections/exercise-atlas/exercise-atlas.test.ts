import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  ATLAS_FRAME_COUNT,
  ATLAS_LIFT_CODES,
  ATLAS_LIFT_IDS,
  ATLAS_LIFT_PROFILES,
  buildBarPathSvg,
  buildJointAngleArcPath,
  clampAtlasDpr,
  clampAtlasFrameIndex,
  computeAtlasCoverRect,
  dampAtlasProgress,
  evaluateLiftKinematics,
  formatVelocityReadout,
  getAtlasFrameUrl,
  progressToFrameIndex,
} from "@/features/home/sections/exercise-atlas/atlas-kinematics";
import type {
  ExerciseAtlasTranslator,
  ExerciseAtlasVisualsTranslator,
} from "@/features/home/sections/exercise-atlas/exercise-atlas-section";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { VISUAL_ASSETS } from "@/lib/visual-assets";

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    className,
  }: {
    src: string;
    alt: string;
    fill?: boolean;
    sizes?: string;
    className?: string;
  }) => createElement("img", { src, alt, className }),
}));

import { ExerciseAtlasSection } from "@/features/home/sections/exercise-atlas";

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

describe("Exercise Atlas pure kinematics, frame URL builder, and cover math", () => {
  it("clamps getAtlasFrameUrl bounds strictly to [0, 35] with zero-padded frame-001..frame-036 paths", () => {
    expect(ATLAS_FRAME_COUNT).toBe(36);
    expect(clampAtlasFrameIndex(-10)).toBe(0);
    expect(clampAtlasFrameIndex(0)).toBe(0);
    expect(clampAtlasFrameIndex(17)).toBe(17);
    expect(clampAtlasFrameIndex(35)).toBe(35);
    expect(clampAtlasFrameIndex(99)).toBe(35);
    expect(clampAtlasFrameIndex(Number.NaN)).toBe(0);

    for (const liftId of ATLAS_LIFT_IDS) {
      expect(getAtlasFrameUrl(liftId, -5)).toBe(
        `/visuals/atlas/${liftId}/frame-001.webp`,
      );
      expect(getAtlasFrameUrl(liftId, 0)).toBe(
        `/visuals/atlas/${liftId}/frame-001.webp`,
      );
      expect(getAtlasFrameUrl(liftId, 8)).toBe(
        `/visuals/atlas/${liftId}/frame-009.webp`,
      );
      expect(getAtlasFrameUrl(liftId, 17)).toBe(
        `/visuals/atlas/${liftId}/frame-018.webp`,
      );
      expect(getAtlasFrameUrl(liftId, 35)).toBe(
        `/visuals/atlas/${liftId}/frame-036.webp`,
      );
      expect(getAtlasFrameUrl(liftId, 120)).toBe(
        `/visuals/atlas/${liftId}/frame-036.webp`,
      );
      expect(getAtlasFrameUrl(liftId, Number.NaN)).toBe(
        `/visuals/atlas/${liftId}/frame-001.webp`,
      );
    }

    expect(progressToFrameIndex(-1)).toBe(0);
    expect(progressToFrameIndex(0)).toBe(0);
    expect(progressToFrameIndex(0.5)).toBe(18);
    expect(progressToFrameIndex(1)).toBe(35);
    expect(progressToFrameIndex(2)).toBe(35);
  });

  it("evaluates peak angles at mid-rep, zero velocity at bottom/top pause, positive concentric velocity, and finite [0, 1] coordinates across all 4 lifts", () => {
    for (const liftId of ATLAS_LIFT_IDS) {
      const profile = ATLAS_LIFT_PROFILES[liftId];

      const start = evaluateLiftKinematics(liftId, 0);
      const mid = evaluateLiftKinematics(liftId, 0.5);
      const end = evaluateLiftKinematics(liftId, 1);

      // Start & end return to lockout angle with zero velocity
      expect(start.jointAngleDeg).toBe(profile.startAngleDeg);
      expect(end.jointAngleDeg).toBe(profile.startAngleDeg);
      expect(start.velocityMps).toBe(0);
      expect(end.velocityMps).toBe(0);

      // Mid-rep hits calibrated peak depth / peak contraction angle with zero pause velocity
      expect(mid.jointAngleDeg).toBe(profile.peakAngleDeg);
      expect(mid.velocityMps).toBe(0);
      expect(mid.phase).toBe("depth");
      expect(mid.barPathProgress).toBeCloseTo(1, 6);

      // Concentric phase produces positive peak velocity; eccentric phase produces negative velocity
      const concentricProgress = profile.concentricFirst ? 0.25 : 0.75;
      const eccentricProgress = profile.concentricFirst ? 0.75 : 0.25;
      const concentric = evaluateLiftKinematics(liftId, concentricProgress);
      const eccentric = evaluateLiftKinematics(liftId, eccentricProgress);

      expect(concentric.phase).toBe("concentric");
      expect(concentric.velocityMps).toBeCloseTo(profile.concentricPeakMps, 2);
      expect(concentric.velocityMps).toBeGreaterThan(0);

      expect(eccentric.phase).toBe("eccentric");
      expect(eccentric.velocityMps).toBeCloseTo(profile.eccentricPeakMps, 2);
      expect(eccentric.velocityMps).toBeLessThan(0);

      // Coordinates remain finite and strictly inside [0, 1] across valid and malformed inputs
      for (const sample of [
        -2,
        0,
        0.25,
        0.5,
        0.75,
        1,
        3,
        Number.NaN,
        Number.POSITIVE_INFINITY,
      ]) {
        const snap = evaluateLiftKinematics(liftId, sample);
        for (const coord of [
          snap.barX,
          snap.barY,
          snap.jointVertex.x,
          snap.jointVertex.y,
          snap.jointRayA.x,
          snap.jointRayA.y,
          snap.jointRayB.x,
          snap.jointRayB.y,
        ]) {
          expect(Number.isFinite(coord)).toBe(true);
          expect(coord).toBeGreaterThanOrEqual(0);
          expect(coord).toBeLessThanOrEqual(1);
        }
      }

      // SVG paths contain valid finite geometry
      const barPath = buildBarPathSvg(liftId);
      expect(barPath.startsWith("M ")).toBe(true);
      expect(barPath).toContain(" Q ");
      expect(barPath).not.toContain("NaN");

      const arcPath = buildJointAngleArcPath(
        mid.jointVertex,
        mid.jointRayA,
        mid.jointRayB,
        profile.joint.arcRadiusPx,
      );
      expect(arcPath.startsWith("M ")).toBe(true);
      expect(arcPath).toContain(" A ");
      expect(arcPath).not.toContain("NaN");
    }

    expect(formatVelocityReadout(0)).toBe("0.00 m/s");
    expect(formatVelocityReadout(-0.42)).toBe("-0.42 m/s");
    expect(formatVelocityReadout(0.84)).toBe("0.84 m/s");
    expect(formatVelocityReadout(Number.NaN)).toBe("0.00 m/s");
  });

  it("clamps DPR to [1, 2], damps progress smoothly, and projects right-anchored cover rects accurately", () => {
    expect(clampAtlasDpr(Number.NaN)).toBe(1);
    expect(clampAtlasDpr(0.5)).toBe(1);
    expect(clampAtlasDpr(1.5)).toBe(1.5);
    expect(clampAtlasDpr(3)).toBe(2);

    expect(dampAtlasProgress(0, 1, 0.25)).toBeCloseTo(0.25, 6);
    expect(dampAtlasProgress(0.4, 0.9, 0)).toBe(0.4);
    expect(dampAtlasProgress(0.4, 0.9, 2)).toBe(0.9);

    // Exact 16:9 stage -> zero crop offset
    expect(computeAtlasCoverRect(1280, 720)).toEqual({
      dx: 0,
      dy: 0,
      dw: 1280,
      dh: 720,
    });

    // Narrower 4:3 stage -> right-anchored (dx < 0 keeps right athlete fully visible)
    const narrow = computeAtlasCoverRect(1024, 768);
    expect(narrow.dh).toBeCloseTo(768, 4);
    expect(narrow.dw).toBeGreaterThan(1024);
    expect(narrow.dx).toBeCloseTo(1024 - narrow.dw, 4);
    expect(narrow.dy).toBeCloseTo(0, 4);
  });
});

describe("Section 04 (Exercise Atlas) SSR, localization, disk assets, and architectural guardrails", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders Chapter 04, all 4 lifts, canvas, synchronized SVG overlay, full-document /exercises CTA, and zero duplicate brand logo in %s",
    (locale: Locale, messages) => {
      const t = createScopedTranslator<ExerciseAtlasTranslator>(
        messages.Home.exerciseAtlas,
      );
      const visuals = createScopedTranslator<ExerciseAtlasVisualsTranslator>(
        messages.Visuals,
      );

      const html = renderToStaticMarkup(
        createElement(ExerciseAtlasSection, { locale, t, visuals }),
      );

      // Section landmark + Apple sticky scroll runway
      expect(html).toContain('id="exercise-atlas"');
      expect(html).toContain('data-slot="exercise-atlas"');
      expect(html).toContain('data-slot="atlas-runway"');
      expect(html).toContain("lg:h-[220svh]");
      expect(html).toContain('data-slot="atlas-sticky-stage"');
      expect(html).toContain("lg:sticky lg:top-0 lg:h-[100svh]");
      expect(html).toContain('data-active-lift="squat"');

      // Chapter 04 + stacked display headline + zero duplicate APEXPRO logo
      expect(html).toContain('data-slot="exercise-atlas-chapter"');
      expect(html).toContain(">04<");
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.headingLine1),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.headingLine2),
      );
      expect(html).not.toContain("APEXPRO");

      // Borderless lift tablist with all 4 lifts + active dot indicator
      expect(html).toContain('role="tablist"');
      expect(html).toContain('data-slot="atlas-active-dot"');
      for (const liftId of ATLAS_LIFT_IDS) {
        expect(html).toContain(`data-lift-id="${liftId}"`);
        expect(html).toContain(ATLAS_LIFT_CODES[liftId]);
        expect(html).toContain(
          escapeHtml(messages.Home.exerciseAtlas.lifts[liftId].name),
        );
      }

      // Single full-document /exercises pill CTA + dynamic metadata
      expect(html).toContain('data-slot="exercise-atlas-cta"');
      expect(html).toContain(
        `href="/${locale}/exercises" data-full-document-link="true"`,
      );
      expect(html).toContain(escapeHtml(messages.Home.exerciseAtlas.cta));
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.squat.equipmentLine),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.squat.trackingLine),
      );

      // Immediate poster image, <canvas>, multi-edge vignette feather, and live SVG telemetry overlay
      expect(html).toContain(VISUAL_ASSETS.atlasSquat.src);
      expect(html).toContain(escapeHtml(messages.Visuals.atlasSquatAlt));
      expect(html).toContain('data-slot="atlas-motion-canvas"');
      expect(html).toContain("<canvas");
      expect(html).toContain('data-slot="atlas-edge-feather"');
      expect(html).toContain('data-slot="biomechanics-overlay"');
      expect(html).toContain('data-slot="atlas-bar-path-ghost"');
      expect(html).toContain('data-slot="atlas-bar-path-active"');
      expect(html).toContain('data-slot="atlas-bar-crosshair"');
      expect(html).toContain('data-slot="atlas-velocity-readout"');
      expect(html).toContain('data-slot="atlas-angle-readout"');
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.squat.callouts.primary),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.squat.callouts.synergist),
      );
      expect(html).toContain(
        escapeHtml(messages.Home.exerciseAtlas.lifts.squat.callouts.tempo),
      );

      // Play Rep control + accessible scrubber slider
      expect(html).toContain('data-slot="atlas-play-toggle"');
      expect(html).toContain('data-slot="atlas-rep-scrubber"');
      expect(html).toContain('role="slider"');

      // Zero pulsing dots, zero glassmorphism, zero unresolved i18n keys
      expect(html).not.toContain("animate-pulse");
      expect(html).not.toContain("animate-ping");
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass");
      expect(html).not.toContain("Home.");
      expect(html).not.toContain("Visuals.");
    },
  );

  it("enforces AZ/EN parity, 144 extracted WebP frames on disk, clean tmp-videos removal, and strict modular boundaries", () => {
    expect(collectLeafKeys(az.Home.exerciseAtlas)).toEqual(
      collectLeafKeys(en.Home.exerciseAtlas),
    );

    const atlasStrings = [
      ...collectLeafStrings(az.Home.exerciseAtlas),
      ...collectLeafStrings(en.Home.exerciseAtlas),
      az.Visuals.atlasSquatAlt,
      az.Visuals.atlasRdlAlt,
      az.Visuals.atlasInclineAlt,
      az.Visuals.atlasPullupAlt,
      en.Visuals.atlasSquatAlt,
      en.Visuals.atlasRdlAlt,
      en.Visuals.atlasInclineAlt,
      en.Visuals.atlasPullupAlt,
    ];
    for (const text of atlasStrings) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text, `Unexpected em-dash in "${text}"`).not.toContain("—");
    }

    // All 144 extracted WebP frames exist and are non-empty; tmp-videos is cleaned up
    for (const liftId of ATLAS_LIFT_IDS) {
      for (let i = 0; i < ATLAS_FRAME_COUNT; i += 1) {
        const relUrl = getAtlasFrameUrl(liftId, i).replace(/^\//, "");
        const fullPath = resolve(process.cwd(), "public", relUrl);
        expect(existsSync(fullPath), `Missing frame ${fullPath}`).toBe(true);
        expect(statSync(fullPath).size).toBeGreaterThan(1024);
      }
    }
    expect(existsSync(resolve(process.cwd(), "tmp-videos"))).toBe(false);
    expect(
      existsSync(
        resolve(process.cwd(), "src/features/home/ui/editorial-index.tsx"),
      ),
    ).toBe(false);

    // Exact modular file tree under src/features/home/sections/exercise-atlas/
    const sectionDir = resolve(
      process.cwd(),
      "src/features/home/sections/exercise-atlas",
    );
    const files = readdirSync(sectionDir).sort();
    expect(files).toEqual([
      "atlas-canvas-stage.tsx",
      "atlas-kinematics.ts",
      "atlas-stage-client.tsx",
      "biomechanics-overlay.tsx",
      "exercise-atlas-section.tsx",
      "exercise-atlas.test.ts",
      "index.ts",
    ]);

    // Pure Server Component entry (no "use client")
    const serverEntry = readFileSync(
      join(sectionDir, "exercise-atlas-section.tsx"),
      "utf8",
    );
    expect(serverEntry).not.toContain('"use client"');
    expect(serverEntry).not.toContain("'use client'");

    // Strictly zero browser-storage, zero glassmorphism, zero client Link, zero DB, zero parent traversal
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
