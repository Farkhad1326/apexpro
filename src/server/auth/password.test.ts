import { expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/server/auth/password";

it("encodes Argon2id parameters, random salts and rejects wrong/malformed hashes", async () => {
  const password = "a-long-test-password";
  const hashed = await hashPassword(password);
  expect(hashed).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=1\$/);
  expect(await hashPassword(password)).not.toBe(hashed);
  expect(await verifyPassword({ hash: hashed, password })).toBe(true);
  expect(await verifyPassword({ hash: hashed, password: "incorrect" })).toBe(
    false,
  );
  expect(await verifyPassword({ hash: "malformed", password })).toBe(false);
});
