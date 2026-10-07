import "server-only";
import { parseEnvironment } from "@/lib/env-schema";

export const env = parseEnvironment({
  PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL,
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  DATABASE_DIRECT_URL: process.env.DATABASE_DIRECT_URL,
  DATABASE_TEST_URL: process.env.DATABASE_TEST_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  AUTH_IP_HEADER: process.env.AUTH_IP_HEADER,
});

/** Called lazily, so public builds do not require database/email credentials. */
export function backendEnvironment() {
  if (!env.DATABASE_URL || !env.AUTH_SECRET)
    throw new Error("Backend configuration is incomplete.");
  if (
    env.NODE_ENV === "production" &&
    (!env.RESEND_API_KEY ||
      !env.EMAIL_FROM ||
      !env.AUTH_IP_HEADER ||
      !env.PUBLIC_SITE_URL.startsWith("https://"))
  ) {
    throw new Error("Production backend configuration is incomplete.");
  }
  if (env.NODE_ENV === "production") requireDatabaseTls(env.DATABASE_URL);
  return {
    ...env,
    DATABASE_URL: env.DATABASE_URL,
    AUTH_SECRET: env.AUTH_SECRET,
  };
}

export function migrationDatabaseUrl() {
  if (!env.DATABASE_DIRECT_URL)
    throw new Error("DATABASE_DIRECT_URL is required for migrations.");
  if (env.NODE_ENV === "production")
    requireDatabaseTls(env.DATABASE_DIRECT_URL);
  return env.DATABASE_DIRECT_URL;
}

function requireDatabaseTls(url: string) {
  if (
    !["require", "verify-ca", "verify-full"].includes(
      new URL(url).searchParams.get("sslmode") ?? "",
    )
  ) {
    throw new Error("Production database connections require TLS.");
  }
}
