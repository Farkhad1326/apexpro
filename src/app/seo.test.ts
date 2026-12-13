import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/config/env", () => ({
  env: {
    PUBLIC_SITE_URL: "https://apexpro.example",
  },
}));

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

const PRIVATE_PREFIXES = [
  "/sign-in",
  "/sign-up",
  "/verify-email",
  "/reset-password",
  "/profile",
  "/my-programs",
  "/my-workouts",
  "/admin",
  "/qa",
] as const;

describe("SEO sitemap and robots policy", () => {
  it("lists localized public launch routes including /programs and excludes all private/auth/admin routes", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toEqual([
      "https://apexpro.example/az",
      "https://apexpro.example/en",
      "https://apexpro.example/az/exercises",
      "https://apexpro.example/en/exercises",
      "https://apexpro.example/az/programs",
      "https://apexpro.example/en/programs",
    ]);

    for (const entry of entries) {
      expect(entry.alternates?.languages?.az).toBeDefined();
      expect(entry.alternates?.languages?.en).toBeDefined();
      for (const forbidden of PRIVATE_PREFIXES) {
        expect(entry.url).not.toContain(forbidden);
      }
    }
  });

  it("allows only public launch routes, disallows private/auth/admin paths, and links sitemap.xml", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    expect(rules).toBeDefined();
    expect(rules?.allow).toEqual(
      expect.arrayContaining([
        "/az$",
        "/en$",
        "/az/exercises",
        "/en/exercises",
        "/az/programs",
        "/en/programs",
      ]),
    );
    const disallow = Array.isArray(rules?.disallow)
      ? rules.disallow
      : rules?.disallow
        ? [rules.disallow]
        : [];
    expect(disallow).toContain("/");
    expect(disallow).toContain("/api");
    for (const locale of ["az", "en"]) {
      for (const route of PRIVATE_PREFIXES) {
        expect(disallow).toContain(`/${locale}${route}`);
      }
    }
    expect(config.sitemap).toBe("https://apexpro.example/sitemap.xml");
  });
});
