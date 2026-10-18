import "server-only";
import { parseEnvironment } from "@/lib/env-schema";

export const env = parseEnvironment({
  PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL,
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  DATABASE_DIRECT_URL: process.env.DATABASE_DIRECT_URL,
  DATABASE_TEST_URL: process.env.DATABASE_TEST_URL,
  WORKOUT_CLEANUP_DATABASE_URL: process.env.WORKOUT_CLEANUP_DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  LOCAL_EMAIL_CAPTURE: process.env.LOCAL_EMAIL_CAPTURE,
  AUTH_IP_HEADER: process.env.AUTH_IP_HEADER,
});

/** Explicit opt-in, fixed local origin and verified persistent development target. */
export function manualQaEnabled() {
  if (env.NODE_ENV !== "development" || env.LOCAL_EMAIL_CAPTURE !== "file")
    return false;
  if (!env.DATABASE_URL) return false;
  const target = new URL(env.DATABASE_URL);
  return (
    env.PUBLIC_SITE_URL === "http://localhost:3000" &&
    target.hostname === "127.0.0.1" &&
    target.port === "55433" &&
    target.pathname === "/apexpro_dev" &&
    target.searchParams.get("sslmode") === "verify-full"
  );
}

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

/** Separate operational credential: never fall back to runtime or migration authority. */
export function workoutCleanupDatabaseUrl() {
  if (!env.WORKOUT_CLEANUP_DATABASE_URL)
    throw new Error("Workout cleanup configuration is incomplete.");
  if (env.NODE_ENV === "production")
    requireDatabaseTls(env.WORKOUT_CLEANUP_DATABASE_URL);
  return env.WORKOUT_CLEANUP_DATABASE_URL;
}
