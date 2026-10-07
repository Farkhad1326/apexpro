import { describe, expect, it } from "vitest";
import { parseEnvironment } from "@/lib/env-schema";

describe("environment validation", () => {
  it("allows Stage 1 without external services", () => {
    expect(parseEnvironment({})).toEqual({
      PUBLIC_SITE_URL: "http://localhost:3000",
    });
  });
  it("accepts an HTTPS origin", () => {
    expect(
      parseEnvironment({ PUBLIC_SITE_URL: "https://example.com" })
        .PUBLIC_SITE_URL,
    ).toBe("https://example.com");
  });
  it("validates backend configuration without exposing secret values", () => {
    expect(() => parseEnvironment({ AUTH_SECRET: "private" })).toThrow(
      "AUTH_SECRET: invalid value",
    );
    expect(() =>
      parseEnvironment({
        NODE_ENV: "production",
        PUBLIC_SITE_URL: "http://apex.example",
      }),
    ).toThrow("HTTPS");
    expect(() =>
      parseEnvironment({ DATABASE_URL: "https://private.example" }),
    ).toThrow("DATABASE_URL: invalid value");
  });
  it.each([
    "",
    "not-a-url",
    "ftp://example.com",
    "https://example.com/path",
    "https://example.com?key=private",
    "https://user:private@example.com",
  ])(
    "rejects invalid canonical configuration without leaking values",
    (value) => {
      expect(() => parseEnvironment({ PUBLIC_SITE_URL: value })).toThrow(
        "Invalid environment configuration: PUBLIC_SITE_URL:",
      );
      try {
        parseEnvironment({ PUBLIC_SITE_URL: value });
      } catch (error) {
        expect(String(error)).not.toContain("private");
      }
    },
  );
});
