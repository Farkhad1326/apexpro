import { describe, expect, it } from "vitest";
import { assertSafeTestDatabase } from "@/lib/database-safety";

describe("test database isolation", () => {
  it.each([
    undefined,
    "postgres://u:p@ep-prod.neon.tech/apexpro_test",
    "postgres://u:p@localhost/apexpro",
    "postgres://u:p@localhost/test",
    "postgres://u:p@localhost/apexpro_test?host=production",
    "https://localhost/apexpro_test",
  ])("refuses unsafe targets without exposing credentials", (url) => {
    expect(() => assertSafeTestDatabase(url)).toThrow();
  });
  it("refuses a test URL pointing at the runtime/direct database even with different credentials", () => {
    expect(() =>
      assertSafeTestDatabase(
        "postgres://test:secret@localhost/apexpro_test",
        "postgresql://runtime:other@localhost:5432/apexpro_test",
      ),
    ).toThrow("Unsafe");
    expect(
      assertSafeTestDatabase(
        "postgres://test:secret@127.0.0.1:55432/apexpro_test",
      ),
    ).toContain("apexpro_test");
  });
});
