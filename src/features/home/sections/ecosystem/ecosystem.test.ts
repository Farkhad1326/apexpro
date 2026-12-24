import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  ARTIFACT_FRAGMENT_SHADER_SOURCE,
  ARTIFACT_VERTEX_SHADER_SOURCE,
  clampArtifactDpr,
  dampScalar,
  resolveGhostIndices,
  shouldEnableArtifactWebGL,
} from "@/features/home/sections/ecosystem/artifact-shaders";
import {
  computeModuleScrollTarget,
  computeScrollModuleState,
  ECOSYSTEM_MODULE_IDS,
  ECOSYSTEM_MODULE_MAP,
  ECOSYSTEM_MODULES,
  getModuleIndex,
  getModuleVisualAsset,
  getNextLiveModuleIndex,
  isEcosystemModuleId,
  type EcosystemModuleId,
} from "@/features/home/sections/ecosystem/ecosystem-data";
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
    style,
  }: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    className?: string;
    sizes?: string;
    priority?: boolean;
    style?: Record<string, string>;
  }) =>
    createElement("img", {
      src,
      alt,
      width,
      height,
      className,
      style,
    }),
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

import {
  EcosystemMapSection,
  type EcosystemTranslator,
  type EcosystemVisualsTranslator,
} from "@/features/home/sections/ecosystem";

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

describe("Ecosystem scroll math, artifact catalog & GLSL shader guards", () => {
  it("computes scroll module state accurately across boundaries and out-of-bounds clamping", () => {
    expect(computeScrollModuleState(0, 6)).toEqual({
      progress: 0,
      continuousIndex: 0,
      activeIndex: 0,
      nextIndex: 1,
      blend: 0,
      displayIndex: 0,
    });

    expect(computeScrollModuleState(0.2, 6)).toEqual({
      progress: 0.2,
      continuousIndex: 1,
      activeIndex: 1,
      nextIndex: 2,
      blend: 0,
      displayIndex: 1,
    });

    expect(computeScrollModuleState(0.5, 6)).toEqual({
      progress: 0.5,
      continuousIndex: 2.5,
      activeIndex: 2,
      nextIndex: 3,
      blend: 0.5,
      displayIndex: 3,
    });

    expect(computeScrollModuleState(1, 6)).toEqual({
      progress: 1,
      continuousIndex: 5,
      activeIndex: 5,
      nextIndex: 5,
      blend: 0,
      displayIndex: 5,
    });

    expect(computeScrollModuleState(-0.75, 6).progress).toBe(0);
    expect(computeScrollModuleState(-0.75, 6).activeIndex).toBe(0);
    expect(computeScrollModuleState(1.85, 6).progress).toBe(1);
    expect(computeScrollModuleState(1.85, 6).activeIndex).toBe(5);
    expect(computeScrollModuleState(Number.NaN, 6).activeIndex).toBe(0);
    expect(computeScrollModuleState(0.4, 1).activeIndex).toBe(0);
  });

  it("computes deterministic module scroll targets matching inverse progress math", () => {
    expect(computeModuleScrollTarget(0, 6, 900, 1500)).toBe(900);
    expect(computeModuleScrollTarget(1, 6, 900, 1500)).toBe(1200);
    expect(computeModuleScrollTarget(2, 6, 900, 1500)).toBe(1500);
    expect(computeModuleScrollTarget(5, 6, 900, 1500)).toBe(2400);
    expect(computeModuleScrollTarget(-2, 6, 900, 1500)).toBe(900);
    expect(computeModuleScrollTarget(99, 6, 900, 1500)).toBe(2400);
    expect(computeModuleScrollTarget(2, 6, 900, 0)).toBe(900);
  });

  it("defines all 6 pure-void 960x960 WebP artifacts on disk with honest route types and no legacy room photos", () => {
    expect(ECOSYSTEM_MODULE_IDS).toEqual([
      "programs",
      "builder",
      "exercises",
      "nutrition",
      "cabinet",
      "store",
    ]);
    expect(ECOSYSTEM_MODULES).toHaveLength(6);

    const expectedPaths: Readonly<Record<EcosystemModuleId, string>> = {
      programs: "/visuals/ecosystem/artifact-01-programs.webp",
      builder: "/visuals/ecosystem/artifact-02-builder.webp",
      exercises: "/visuals/ecosystem/artifact-03-atlas.webp",
      nutrition: "/visuals/ecosystem/artifact-04-nutrition.webp",
      cabinet: "/visuals/ecosystem/artifact-05-cabinet.webp",
      store: "/visuals/ecosystem/artifact-06-store.webp",
    };

    for (const mod of ECOSYSTEM_MODULES) {
      expect(isEcosystemModuleId(mod.id)).toBe(true);
      expect(getModuleIndex(mod.id)).toBe(mod.index);

      const asset = getModuleVisualAsset(mod.id);
      expect(asset).toBe(VISUAL_ASSETS[mod.visualAssetId]);
      expect(asset.src).toBe(expectedPaths[mod.id]);
      expect(asset.mimeType).toBe("image/webp");
      expect(asset.width).toBe(960);
      expect(asset.height).toBe(960);

      const diskPath = resolve(
        process.cwd(),
        "public",
        asset.src.replace(/^\//, ""),
      );
      expect(existsSync(diskPath), `Missing WebP asset at ${diskPath}`).toBe(
        true,
      );
    }

    const visualsDir = resolve(process.cwd(), "public/visuals/ecosystem");
    const filesOnDisk = readdirSync(visualsDir).sort();
    expect(filesOnDisk).toEqual([
      "artifact-01-programs.webp",
      "artifact-02-builder.webp",
      "artifact-03-atlas.webp",
      "artifact-04-nutrition.webp",
      "artifact-05-cabinet.webp",
      "artifact-06-store.webp",
    ]);

    expect(ECOSYSTEM_MODULE_MAP.programs).toMatchObject({
      status: "live",
      routeType: "public",
      routePath: "/programs",
    });
    expect(ECOSYSTEM_MODULE_MAP.builder).toMatchObject({
      status: "live",
      routeType: "private",
      routePath: "/my-programs",
    });
    expect(ECOSYSTEM_MODULE_MAP.exercises).toMatchObject({
      status: "live",
      routeType: "public",
      routePath: "/exercises",
    });
    expect(ECOSYSTEM_MODULE_MAP.nutrition).toMatchObject({
      status: "roadmap",
      routeType: "roadmap",
      routePath: null,
    });
    expect(ECOSYSTEM_MODULE_MAP.cabinet).toMatchObject({
      status: "live",
      routeType: "private",
      routePath: "/profile",
    });
    expect(ECOSYSTEM_MODULE_MAP.store).toMatchObject({
      status: "roadmap",
      routeType: "roadmap",
      routePath: null,
    });

    expect(getNextLiveModuleIndex(3)).toBe(4);
    expect(getNextLiveModuleIndex(5)).toBe(0);
    expect(isEcosystemModuleId("unknown")).toBe(false);
  });

  it("enforces mandatory GL_FRAGMENT_PRECISION_HIGH guard and pure WebGL math helpers", () => {
    expect(ARTIFACT_FRAGMENT_SHADER_SOURCE).toContain(
      "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    );
    expect(ARTIFACT_FRAGMENT_SHADER_SOURCE).toContain("precision highp float;");
    expect(ARTIFACT_FRAGMENT_SHADER_SOURCE).toContain(
      "precision mediump float;",
    );
    expect(ARTIFACT_FRAGMENT_SHADER_SOURCE).toContain(
      "smoothstep(0.035, 0.14, luma)",
    );
    expect(ARTIFACT_VERTEX_SHADER_SOURCE).toContain("gl_Position");

    expect(clampArtifactDpr(0.5)).toBe(1);
    expect(clampArtifactDpr(1.5)).toBe(1.5);
    expect(clampArtifactDpr(3)).toBe(2);
    expect(clampArtifactDpr(Number.NaN)).toBe(1);

    expect(
      shouldEnableArtifactWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: false,
      }),
    ).toBe(true);
    expect(
      shouldEnableArtifactWebGL({
        prefersReducedMotion: true,
        hasWebGL: true,
        contextLost: false,
      }),
    ).toBe(false);
    expect(
      shouldEnableArtifactWebGL({
        prefersReducedMotion: false,
        hasWebGL: true,
        contextLost: true,
      }),
    ).toBe(false);

    expect(dampScalar(0, 1, 10, 0.016)).toBeGreaterThan(0);
    expect(dampScalar(0, 1, 10, 0.016)).toBeLessThan(1);
    expect(resolveGhostIndices(0, 1, 0.2, 6)).toEqual({
      leftIndex: 5,
      rightIndex: 1,
    });
    expect(resolveGhostIndices(2, 3, 0.7, 6)).toEqual({
      leftIndex: 2,
      rightIndex: 4,
    });
  });
});

describe("EcosystemMapSection SSR, AZ/EN i18n parity & architectural guardrails", () => {
  it("enforces 100% AZ/EN leaf-key parity, zero empty strings, and zero em-dashes across Home.ecosystemMap and Visuals", () => {
    expect(collectLeafKeys(az.Home.ecosystemMap)).toEqual(
      collectLeafKeys(en.Home.ecosystemMap),
    );
    expect(collectLeafKeys(az.Visuals)).toEqual(collectLeafKeys(en.Visuals));

    for (const text of [
      ...collectLeafStrings(az.Home.ecosystemMap),
      ...collectLeafStrings(en.Home.ecosystemMap),
      ...collectLeafStrings(az.Visuals),
      ...collectLeafStrings(en.Visuals),
    ]) {
      expect(text.trim().length).toBeGreaterThan(0);
      expect(text).not.toContain("—");
    }
  });

  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders chapter 02, headline, <canvas>, 01-06 vernier controls, honest CTAs, and zero glass/cards in %s",
    (locale, messages) => {
      mocks.activeLocale = locale;
      const eco = messages.Home.ecosystemMap;
      const visualsObj = messages.Visuals;

      const createTranslator = (): EcosystemTranslator =>
        ((key: string) => {
          const resolved = key.split(".").reduce<unknown>((current, part) => {
            if (current && typeof current === "object" && part in current) {
              return (current as Record<string, unknown>)[part];
            }
            return key;
          }, eco);
          return typeof resolved === "string" ? resolved : key;
        }) as unknown as EcosystemTranslator;

      const createVisualsTranslator = (): EcosystemVisualsTranslator =>
        ((key: string) => {
          const value = (visualsObj as Record<string, unknown>)[key];
          return typeof value === "string" ? value : key;
        }) as unknown as EcosystemVisualsTranslator;

      const renderModule = (moduleId: EcosystemModuleId): string =>
        renderToStaticMarkup(
          createElement(EcosystemMapSection, {
            locale,
            t: createTranslator(),
            visuals: createVisualsTranslator(),
            defaultModuleId: moduleId,
          }),
        );

      const programsHtml = renderModule("programs");
      expect(programsHtml).toContain('id="ecosystem"');
      expect(programsHtml).toContain('data-slot="ecosystem-chapter"');
      expect(programsHtml).toContain(">02<");
      expect(programsHtml).toContain(escapeHtml(eco.headingLine1));
      expect(programsHtml).toContain(escapeHtml(eco.headingLine2));
      expect(programsHtml).toContain("<canvas");
      expect(programsHtml).toContain('data-slot="artifact-webgl-canvas"');
      expect(programsHtml).toContain(VISUAL_ASSETS.ecosystemPrograms.src);
      expect(programsHtml).toContain(
        escapeHtml(visualsObj.ecosystemProgramsAlt),
      );
      expect(programsHtml).toContain('data-slot="ecosystem-leader-callout"');
      expect(programsHtml).toContain('data-slot="ecosystem-vernier"');
      expect(programsHtml).toContain('data-slot="ecosystem-vernier-needle"');
      expect(programsHtml).toContain('data-slot="ecosystem-action-programs"');
      expect(programsHtml).toContain(
        `href="/${locale}/programs" data-full-document-link="true"`,
      );

      expect(programsHtml.match(/role="tablist"/g) ?? []).toHaveLength(1);
      expect(programsHtml.match(/role="tab"/g) ?? []).toHaveLength(6);
      for (const mod of ECOSYSTEM_MODULES) {
        expect(programsHtml).toContain(`data-module-id="${mod.id}"`);
        expect(programsHtml).toContain(
          `data-slot="ecosystem-vernier-tab-${mod.indexCode}"`,
        );
      }

      // Zero glassmorphism, zero card wrappers, zero duplicate APEXPRO brand logo
      expect(programsHtml).not.toContain("backdrop-blur");
      expect(programsHtml).not.toContain("liquid-glass-");
      expect(programsHtml).not.toContain('data-slot="brand-logo"');
      expect(programsHtml).not.toContain("animate-pulse");
      expect(programsHtml).not.toContain("animate-ping");

      const builderHtml = renderModule("builder");
      expect(builderHtml).toContain(VISUAL_ASSETS.ecosystemBuilder.src);
      expect(builderHtml).toContain('data-slot="ecosystem-action-builder"');
      expect(builderHtml).toContain(
        `href="/${locale}/my-programs" data-private-link="true"`,
      );

      const exercisesHtml = renderModule("exercises");
      expect(exercisesHtml).toContain(VISUAL_ASSETS.ecosystemAtlas.src);
      expect(exercisesHtml).toContain('data-slot="ecosystem-action-exercises"');
      expect(exercisesHtml).toContain(
        `href="/${locale}/exercises" data-full-document-link="true"`,
      );

      const nutritionHtml = renderModule("nutrition");
      expect(nutritionHtml).toContain(VISUAL_ASSETS.ecosystemNutrition.src);
      expect(nutritionHtml).toContain(
        'data-slot="ecosystem-roadmap-pill-nutrition"',
      );
      expect(nutritionHtml).toContain('data-slot="ecosystem-jump-live"');
      expect(nutritionHtml).not.toContain(`href="/${locale}/nutrition"`);

      const cabinetHtml = renderModule("cabinet");
      expect(cabinetHtml).toContain(VISUAL_ASSETS.ecosystemCabinet.src);
      expect(cabinetHtml).toContain('data-slot="ecosystem-action-cabinet"');
      expect(cabinetHtml).toContain(
        `href="/${locale}/profile" data-private-link="true"`,
      );

      const storeHtml = renderModule("store");
      expect(storeHtml).toContain(VISUAL_ASSETS.ecosystemStore.src);
      expect(storeHtml).toContain('data-slot="ecosystem-roadmap-pill-store"');
      expect(storeHtml).toContain('data-slot="ecosystem-jump-live"');
      expect(storeHtml).not.toContain(`href="/${locale}/store"`);
    },
  );

  it("enforces pure Server Component entry, modular files, and zero browser storage, glass, next/link, or DB imports", () => {
    const dir = resolve(process.cwd(), "src/features/home/sections/ecosystem");
    const indexSrc = readFileSync(join(dir, "index.ts"), "utf8");
    const sectionSrc = readFileSync(
      join(dir, "ecosystem-map-section.tsx"),
      "utf8",
    );

    expect(indexSrc).not.toContain('"use client"');
    expect(indexSrc).toContain("EcosystemMapSection");
    expect(sectionSrc).not.toContain('"use client"');

    const entries = readdirSync(dir).sort();
    expect(entries).toEqual([
      "artifact-shaders.ts",
      "artifact-webgl-canvas.tsx",
      "ecosystem-data.ts",
      "ecosystem-map-section.tsx",
      "ecosystem-stage-client.tsx",
      "ecosystem.test.ts",
      "index.ts",
    ]);

    const sourceFiles = entries
      .filter((name) => /\.(ts|tsx)$/.test(name) && !name.endsWith(".test.ts"))
      .map((name) => join(dir, name));

    const forbidden = [
      /\b(localStorage|sessionStorage|indexedDB|IndexedDB)\b/,
      /next\/link/,
      /@\/i18n\/navigation/,
      /@\/db\//,
      /backdrop-blur/,
      /backdrop-filter/,
      /liquid-glass-/,
      /animate-pulse/,
      /animate-ping/,
    ];

    for (const file of sourceFiles) {
      const source = readFileSync(file, "utf8");
      for (const pattern of forbidden) {
        expect(
          pattern.test(source),
          `Forbidden pattern ${pattern} found in ${file}`,
        ).toBe(false);
      }
    }
  });
});
