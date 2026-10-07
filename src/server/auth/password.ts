import "server-only";
import { hash, verify } from "@node-rs/argon2";

// @node-rs/argon2 declares an ambient const enum, incompatible with isolatedModules.
// Its documented Argon2id discriminant is 2; verify the encoded PHC in tests.
export const passwordOptions = {
  algorithm: 2,
  memoryCost: 65_536,
  timeCost: 3,
  parallelism: 1,
  outputLen: 32,
} as const;
export const hashPassword = (password: string) =>
  hash(password, passwordOptions);
export async function verifyPassword(input: {
  hash: string;
  password: string;
}): Promise<boolean> {
  try {
    return await verify(input.hash, input.password);
  } catch {
    return false;
  }
}
