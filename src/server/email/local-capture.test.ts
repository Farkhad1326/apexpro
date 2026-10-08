import { afterEach, describe, expect, it, vi } from "vitest";

const writeFile = vi.fn();
const mkdir = vi.fn();
vi.mock("node:fs/promises", () => ({ writeFile, mkdir }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.clearAllMocks();
});

function configure(
  mode: string,
  target = "postgresql://local@127.0.0.1:55433/apexpro_dev?sslmode=verify-full",
) {
  vi.stubEnv("NODE_ENV", mode);
  vi.stubEnv("LOCAL_EMAIL_CAPTURE", "file");
  vi.stubEnv("PUBLIC_SITE_URL", "http://localhost:3000");
  vi.stubEnv("DATABASE_URL", target);
}

describe("private local email capture", () => {
  it.each(["opt-out", "different-origin"])(
    "refuses capture with %s",
    async (variant) => {
      configure("development");
      if (variant === "opt-out") vi.stubEnv("LOCAL_EMAIL_CAPTURE", undefined);
      else vi.stubEnv("PUBLIC_SITE_URL", "http://127.0.0.1:3000");
      const { localEmail } = await import("@/server/email/delivery");
      await expect(
        localEmail.send({
          to: "qa@example.test",
          kind: "verification",
          url: "private-fixture",
        }),
      ).rejects.toThrow("disabled");
      expect(writeFile).not.toHaveBeenCalled();
    },
  );
  it("writes only to a fixed private ignored directory without console logging", async () => {
    configure("development");
    const log = vi.spyOn(console, "log");
    const { localEmail } = await import("@/server/email/delivery");
    await localEmail.send({
      to: "qa@example.test",
      kind: "verification",
      url: "http://localhost:3000/api/auth/verify-email?token=private-fixture",
    });
    expect(mkdir).toHaveBeenCalledWith(expect.stringContaining("manual-qa"), {
      recursive: true,
      mode: 0o700,
    });
    expect(writeFile).toHaveBeenCalledWith(
      expect.stringContaining("manual-qa"),
      expect.any(String),
      { flag: "wx", mode: 0o600 },
    );
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });
  it.each([
    [
      "production",
      "postgresql://local@127.0.0.1:55433/apexpro_dev?sslmode=verify-full",
    ],
    [
      "test",
      "postgresql://local@127.0.0.1:55433/apexpro_dev?sslmode=verify-full",
    ],
    [
      "development",
      "postgresql://local@127.0.0.1:55432/apexpro_test?sslmode=verify-full",
    ],
    [
      "development",
      "postgresql://local@remote.example:55433/apexpro_dev?sslmode=verify-full",
    ],
    ["development", "postgresql://local@127.0.0.1:55433/apexpro_dev"],
  ])(
    "refuses capture in %s against a non-approved target",
    async (mode, target) => {
      configure(mode, target);
      const { localEmail } = await import("@/server/email/delivery");
      await expect(
        localEmail.send({
          to: "qa@example.test",
          kind: "verification",
          url: "private-fixture",
        }),
      ).rejects.toThrow("disabled");
      expect(writeFile).not.toHaveBeenCalled();
    },
  );
});
