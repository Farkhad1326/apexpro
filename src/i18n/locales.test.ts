import { describe, expect, it } from "vitest";
import { isLocale, resolveLocale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";

describe("locale selection", () => {
  it.each(["az", "en"])("accepts the exact supported locale %s", (locale) => {
    expect(isLocale(locale)).toBe(true);
    expect(resolveLocale(locale)).toBe(locale);
  });
  it.each([undefined, null, "fr", "AZ", "en-US", "../en", ""])(
    "defaults invalid remembered locale %s to AZ",
    (locale) => {
      expect(isLocale(locale)).toBe(false);
      expect(resolveLocale(locale)).toBe("az");
    },
  );
  it("keeps launch message keys consistent", () => {
    const keys = (messages: object, prefix = ""): string[] =>
      Object.entries(messages)
        .flatMap(([key, value]: [string, unknown]) => {
          const path = `${prefix}${key}`;
          return value && typeof value === "object"
            ? keys(value, `${path}.`)
            : [path];
        })
        .sort();
    expect(keys(az)).toEqual(keys(en));
  });
});
