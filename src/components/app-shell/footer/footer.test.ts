import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildFooterLocaleHref,
  computeWordmarkSpecularPoint,
  FOOTER_COLUMNS,
  resolveFooterHref,
  SiteFooter,
  VERIFIED_FOOTER_ANCHORS,
  VERIFIED_FOOTER_ROUTES,
  WORDMARK_RESTING_SPECULAR,
  type FooterLabels,
} from "@/components/app-shell/footer";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";

function buildLabels(locale: "az" | "en"): FooterLabels {
  const shell = locale === "az" ? az.AppShell : en.AppShell;
  return {
    brand: shell.brand,
    statement: shell.footer.statement,
    chassisStamp: shell.footer.chassisStamp,
    navigationLabel: shell.footer.navigationLabel,
    languageSwitch: shell.languageSwitch,
    azShort: shell.azShort,
    enShort: shell.enShort,
    copyright: shell.footer.copyright,
    backToTop: shell.footer.backToTop,
    columns: shell.footer.columns,
    links: shell.footer.links,
  };
}

function collectLeafEntries(
  node: unknown,
  prefix = "",
): Array<[string, string]> {
  if (typeof node === "string") {
    return [[prefix, node]];
  }
  if (!node || typeof node !== "object") {
    return [];
  }
  return Object.entries(node).flatMap(([key, value]) =>
    collectLeafEntries(value, prefix ? `${prefix}.${key}` : key),
  );
}

function collectFooterSourceFiles(): string[] {
  const dir = resolve(process.cwd(), "src/components/app-shell/footer");
  return readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        /\.(ts|tsx)$/.test(entry.name) &&
        !entry.name.endsWith(".test.ts") &&
        !entry.name.endsWith(".test.tsx"),
    )
    .map((entry) => join(dir, entry.name));
}

describe("Global Footer config & specular physics (pure unit tests)", () => {
  it("maps every generated href in AZ and EN to a real verified App Router page or homepage anchor with zero dead links or duplicates", () => {
    expect(FOOTER_COLUMNS).toHaveLength(3);
    expect(FOOTER_COLUMNS.map((column) => column.id)).toEqual([
      "platform",
      "workspace",
      "index",
    ]);

    const allItems = FOOTER_COLUMNS.flatMap((column) => column.items);
    expect(allItems).toHaveLength(9);

    const uniqueIds = new Set(allItems.map((item) => item.id));
    expect(uniqueIds.size).toBe(9);

    const uniqueTargets = new Set(allItems.map((item) => item.target));
    expect(uniqueTargets.size).toBe(9);

    for (const item of allItems) {
      expect(item.fullDocument).toBe(true);
      if (item.kind === "route") {
        expect(VERIFIED_FOOTER_ROUTES).toContain(item.target);
        const pagePath = resolve(
          process.cwd(),
          "src/app/[locale]",
          item.target.replace(/^\//, ""),
          "page.tsx",
        );
        expect(
          existsSync(pagePath),
          `Expected verified App Router page at ${pagePath}`,
        ).toBe(true);
      } else {
        expect(VERIFIED_FOOTER_ANCHORS).toContain(item.target);
      }
    }

    for (const locale of ["az", "en"] as const) {
      const resolved = allItems.map((item) => resolveFooterHref(locale, item));
      expect(new Set(resolved).size).toBe(9);
      expect(resolved).toEqual([
        `/${locale}/exercises`,
        `/${locale}/programs`,
        `/${locale}/my-programs`,
        `/${locale}/my-workouts`,
        `/${locale}/profile`,
        `/${locale}/sign-in`,
        `/${locale}#pricing`,
        `/${locale}#faq`,
        `/${locale}#start`,
      ]);
      for (const href of resolved) {
        expect(href).not.toContain("/builder");
        expect(href).not.toContain("/workouts");
        expect(href).not.toContain("/login");
        expect(href).not.toContain("#cockpit-stage");
      }
    }
  });

  it("preserves clean route paths when switching between AZ and EN locales", () => {
    expect(buildFooterLocaleHref("az", "/")).toBe("/az");
    expect(buildFooterLocaleHref("en", "/")).toBe("/en");
    expect(buildFooterLocaleHref("az", "/exercises")).toBe("/az/exercises");
    expect(
      buildFooterLocaleHref("en", "/my-programs/plan-1?tab=days#top"),
    ).toBe("/en/my-programs/plan-1");
  });

  it("computes clamped specular percentages safely on normal, out-of-bounds, and degenerate inputs", () => {
    const rect = { left: 100, top: 200, width: 1000, height: 200 };
    expect(computeWordmarkSpecularPoint(600, 300, rect)).toEqual({
      xPercent: 50,
      yPercent: 50,
    });
    expect(computeWordmarkSpecularPoint(100, 200, rect)).toEqual({
      xPercent: 0,
      yPercent: 0,
    });
    expect(computeWordmarkSpecularPoint(1100, 400, rect)).toEqual({
      xPercent: 100,
      yPercent: 100,
    });
    expect(computeWordmarkSpecularPoint(-50, 900, rect)).toEqual({
      xPercent: 0,
      yPercent: 100,
    });

    // Degenerate / non-finite fallback to calm resting reflection over EX
    expect(
      computeWordmarkSpecularPoint(500, 300, {
        left: 0,
        top: 0,
        width: 0,
        height: 200,
      }),
    ).toEqual(WORDMARK_RESTING_SPECULAR);
    expect(computeWordmarkSpecularPoint(Number.NaN, 300, rect)).toEqual(
      WORDMARK_RESTING_SPECULAR,
    );
    expect(
      computeWordmarkSpecularPoint(500, Number.POSITIVE_INFINITY, rect),
    ).toEqual(WORDMARK_RESTING_SPECULAR);
  });
});

describe("Global Footer SSR, a11y, and boundary invariants (AZ and EN)", () => {
  it.each([
    ["az", "YUXARI · 01"],
    ["en", "TOP · 01"],
  ] as const)(
    "renders the 3 borderless bands, machined APEXPRO SVG wordmark, locale switcher, and back-to-top button in %s",
    (locale, expectedTopLabel) => {
      const labels = buildLabels(locale);
      const html = renderToStaticMarkup(
        createElement(SiteFooter, {
          locale,
          path: "/",
          navVariant: "public",
          labels,
        }),
      );

      // Semantic <footer> landmark + 3 horizontal bands
      expect(html).toContain('<footer data-slot="app-footer"');
      expect(html).toContain('data-slot="footer-matrix"');
      expect(html).toContain('data-slot="footer-statement"');
      expect(html).toContain(labels.statement);
      expect(html).toContain('data-slot="footer-chassis-stamp"');
      expect(html).toContain(labels.chassisStamp);
      expect(html).toContain("2026");

      // Columns 01, 02, 03 + all 9 verified links with >= 44px touch targets
      expect(html).toContain(labels.columns.platform);
      expect(html).toContain(labels.columns.workspace);
      expect(html).toContain(labels.columns.index);
      expect(html).toContain("01 ·");
      expect(html).toContain("02 ·");
      expect(html).toContain("03 ·");
      expect(html).toContain("min-h-11");
      expect(html).toContain("focus-visible:outline-2");

      for (const column of FOOTER_COLUMNS) {
        for (const item of column.items) {
          const href = resolveFooterHref(locale, item);
          expect(html).toContain(`href="${href}"`);
          expect(html).toContain(labels.links[item.labelKey]);
        }
      }

      // Decorative machined titanium SVG wordmark (aria-hidden, 3 aligned SVG layers)
      expect(html).toContain('aria-hidden="true" data-slot="footer-watermark"');
      expect(html).toContain('data-slot="footer-wordmark-stage"');
      expect(html).toContain('data-slot="footer-wordmark-svg"');
      expect(html).toContain('data-slot="footer-wordmark-sheen"');
      expect(html).toContain('data-slot="footer-wordmark-rim"');
      expect(html).toContain(`>${labels.brand}</text>`);
      expect(html).toContain('stroke="var(--brand)"');

      // Band 3 colophon: © 2026 APEXPRO, AZ/EN toggle, mechanical ↑ YUXARI · 01 / ↑ TOP · 01
      expect(html).toContain("© 2026 APEXPRO");
      expect(html).toContain('data-slot="footer-locale-switcher"');
      expect(html).toContain('href="/az"');
      expect(html).toContain('href="/en"');
      expect(html).toContain('data-slot="footer-locale-active-dot"');
      expect(html).toContain('type="button" data-slot="footer-back-to-top"');
      expect(html).toContain("↑");
      expect(html).toContain(expectedTopLabel);

      // Strict anti-slop bans: zero newsletter inputs/forms, zero WebGL, zero glassmorphism
      expect(html).not.toContain("<input");
      expect(html).not.toContain("<form");
      expect(html).not.toContain("<canvas");
      expect(html).not.toContain("backdrop-blur");
      expect(html).not.toContain("liquid-glass-");
      expect(html).not.toContain("#cockpit-stage");
      expect(html).not.toContain("—");
    },
  );

  it("renders workspace back-to-top as a smooth-scroll anchor to preserve strict workspace button E2E selectors", () => {
    const html = renderToStaticMarkup(
      createElement(SiteFooter, {
        locale: "en",
        path: "/exercises",
        navVariant: "workspace",
        labels: buildLabels("en"),
      }),
    );

    expect(html).toContain('href="/az/exercises"');
    expect(html).toContain('href="/en/exercises"');
    expect(html).toContain(
      'href="#main-content" data-slot="footer-back-to-top"',
    );
    expect(html).not.toContain("<button");
  });

  it("enforces pure Server Component wrapper, zero per-frame React state in wordmark, zero DB/storage/glass/WebGL imports, and AZ/EN i18n parity", () => {
    const files = collectFooterSourceFiles();
    expect(files.length).toBeGreaterThanOrEqual(4);

    const siteFooterSource = readFileSync(
      resolve(process.cwd(), "src/components/app-shell/footer/site-footer.tsx"),
      "utf8",
    );
    expect(siteFooterSource).not.toContain('"use client"');
    expect(siteFooterSource).not.toContain("'use client'");

    const wordmarkSource = readFileSync(
      resolve(
        process.cwd(),
        "src/components/app-shell/footer/footer-wordmark-client.tsx",
      ),
      "utf8",
    );
    expect(wordmarkSource).not.toContain("useState");
    expect(wordmarkSource).toContain("prefers-reduced-motion: reduce");
    expect(wordmarkSource).toContain("requestAnimationFrame");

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
      /<canvas/,
      /getContext\(/,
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

    // Strict AZ/EN leaf-key parity, non-empty strings, zero em-dashes
    const azEntries = collectLeafEntries(az.AppShell.footer);
    const enEntries = collectLeafEntries(en.AppShell.footer);
    expect(azEntries.map(([key]) => key).sort()).toEqual(
      enEntries.map(([key]) => key).sort(),
    );

    for (const [key, value] of [...azEntries, ...enEntries]) {
      expect(
        value.trim().length,
        `Empty footer i18n value at ${key}`,
      ).toBeGreaterThan(0);
      expect(value, `Unexpected em-dash at ${key}`).not.toContain("—");
    }
  });
});
