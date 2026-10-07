import { describe, expect, it } from "vitest";
import { errorCodes, failure, success, type Result } from "@/lib/result";

describe("application results", () => {
  it("narrows the success and failure branches", () => {
    const result: Result<{ id: string }> = success({ id: "foundation" });
    expect(result.ok && result.data.id).toBe("foundation");
    const failed = failure("VALIDATION_FAILED", {
      fieldErrors: { title: ["REQUIRED"] },
      requestId: "request-1",
    });
    expect(failed).toEqual({
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        fieldErrors: { title: ["REQUIRED"] },
        requestId: "request-1",
      },
    });
  });

  it.each(errorCodes)("serializes %s without exception internals", (code) => {
    const details = {
      requestId: "request-2",
      stack: "private",
      sql: "private",
      secret: "private",
    };
    expect(JSON.parse(JSON.stringify(failure(code, details)))).toEqual({
      ok: false,
      error: { code, requestId: "request-2" },
    });
  });
});
