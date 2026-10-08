import { describe, expect, it } from "vitest";
import {
  safeSourceReference,
  sourceReferenceSchema,
} from "@/features/exercises/domain/source-reference";

export const invalidSourceReferences = [
  null,
  "",
  "https://",
  "https:///path",
  "https://bad host/path",
  "https://example.com:99999",
  "https://example.com/%zz",
  "https://user:pass@example.com",
  "https://example.com\\evil",
  "https://example.com/\n",
  "javascript:alert(1)",
  `https://${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(63)}.com`,
];
export const validSourceReferences = [
  "https://example.com",
  "https://www.example.com/steps?lang=en#start",
  "https://example.com:65535/a%20b",
  "https://xn--bcher-kva.de/reference",
];

describe("editorial source references and safe rendering", () => {
  it.each(invalidSourceReferences)(
    "omits malformed stored reference %j without throwing",
    (value) => {
      expect(sourceReferenceSchema.safeParse(value).success).toBe(false);
      expect(safeSourceReference(value)).toBeNull();
    },
  );
  it.each(validSourceReferences)("preserves valid reference %s", (value) => {
    expect(sourceReferenceSchema.safeParse(value).success).toBe(true);
    expect(safeSourceReference(value)).toEqual({
      href: value,
      hostname: new URL(value).hostname,
    });
  });
});
