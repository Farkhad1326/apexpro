import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { VISUAL_ASSETS } from "@/lib/visual-assets";
import {
  clampDevicePixelRatio,
  computeDampedPointer,
  computeHeroScrollProgress,
  FRAGMENT_SHADER_SOURCE,
  shouldEnableKineticWebGL,
} from "@/features/home/ui/kinetic-field-canvas";
import {
  calculateSetTelemetry,
  TELEMETRY_LIMITS,
} from "@/features/home/ui/telemetry-preview";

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
    preload?: boolean;
    sizes?: string;
  }) =>
    createElement("img", {
      src,
      alt,
      width,
      height,
      className,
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

  it("guards fragment shader highp precision with GL_FRAGMENT_PRECISION_HIGH and mediump fallback", () => {
    expect(FRAGMENT_SHADER_SOURCE).toContain(
      "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    );
    expect(FRAGMENT_SHADER_SOURCE).toContain("precision highp float;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("#else");
    expect(FRAGMENT_SHADER_SOURCE).toContain("precision mediump float;");
    expect(FRAGMENT_SHADER_SOURCE).toContain("#endif");
  });
});

describe("TelemetryPreview Epley math and bounds clamping", () => {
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
});

describe("Spatial Obsidian Homepage SSR & security invariants (AZ and EN)", () => {
  it.each([
    ["az", az],
    ["en", en],
  ] as const)(
    "renders %s Spatial Homepage with Liquid Glass AppShell, VISUAL_ASSETS, TelemetryPreview, and full-document auth links",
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

      // Liquid Glass AppShell chrome
      expect(html).toContain("liquid-glass-capsule");
      expect(html).toContain('id="apex-liquid-glass-refract"');
      expect(html).toContain('id="main-content"');

      // Glass-free Spatial Hero copy & typography mark
      expect(html).toContain(`>${messages.Home.brand}</h1>`);
      expect(html).toContain(messages.Home.hero.eyebrow);
      expect(html).toContain(messages.Home.hero.subhead);
      expect(html).toContain(messages.Home.hero.startTraining);
      expect(html).toContain(messages.Home.hero.exerciseLibrary);

      // All 5 typed VISUAL_ASSETS studio files + localized alt text
      expect(html).toContain(VISUAL_ASSETS.studioBackdrop.src);
      expect(html).toContain(VISUAL_ASSETS.heroBarbellPlates.src);
      expect(html).toContain(VISUAL_ASSETS.bentoStrength.src);
      expect(html).toContain(VISUAL_ASSETS.bentoConditioning.src);
      expect(html).toContain(VISUAL_ASSETS.bentoBiometrics.src);
      expect(html).toContain(messages.Visuals.heroBarbellPlates);
      expect(html).toContain(messages.Visuals.bentoStrength);
      expect(html).toContain(messages.Visuals.bentoConditioning);
      expect(html).toContain(messages.Visuals.bentoBiometrics);

      // Live Telemetry Playground default readouts
      expect(html).toContain('data-slot="telemetry-preview"');
      expect(html).toContain(messages.Home.telemetry.simulateAction);
      expect(html).toContain(">800</span>");
      expect(html).toContain(">126.7</span>");

      // Precision System Flow Strip & full-document links (no client <Link>)
      expect(html).toContain(`href="/${locale}/sign-in"`);
      expect(html).toContain(`href="/${locale}/exercises"`);
      expect(html).toContain(`href="/${locale}/programs"`);
      expect(html).not.toContain("data-private-content");
      expect(html).not.toContain("Home.");
    },
  );

  it("enforces public DB-free, cookie-free, storage-free, and client-Link-free boundaries across Homepage sources", () => {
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
