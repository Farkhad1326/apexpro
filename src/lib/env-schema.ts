import { z } from "zod";

export const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
  DATABASE_URL: z
    .url()
    .regex(/^postgres(?:ql)?:/)
    .optional(),
  DATABASE_DIRECT_URL: z
    .url()
    .regex(/^postgres(?:ql)?:/)
    .optional(),
  DATABASE_TEST_URL: z
    .url()
    .regex(/^postgres(?:ql)?:/)
    .optional(),
  WORKOUT_CLEANUP_DATABASE_URL: z
    .url()
    .regex(/^postgres(?:ql)?:/)
    .optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.email().optional(),
  LOCAL_EMAIL_CAPTURE: z.literal("file").optional(),
  AUTH_IP_HEADER: z.enum(["x-vercel-forwarded-for", "x-real-ip"]).optional(),
  PUBLIC_SITE_URL: z
    .url()
    .superRefine((value, context) => {
      // Zod refinements can also run after the URL format check has failed.
      if (!URL.canParse(value)) return;
      const url = new URL(value);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.pathname !== "/" ||
        url.search ||
        url.hash
      ) {
        context.addIssue({
          code: "custom",
          message:
            "Expected an HTTP(S) origin without credentials, path, query or fragment.",
        });
      }
    })
    .default("http://localhost:3000"),
});

export function parseEnvironment(input: Record<string, unknown>) {
  const result = environmentSchema.safeParse(input);
  if (!result.success) {
    // Do not print supplied environment values: they may contain secrets.
    throw new Error(
      `Invalid environment configuration: ${result.error.issues.map((issue) => `${issue.path.join(".")}: invalid value`).join("; ")}`,
    );
  }
  if (
    result.data.NODE_ENV === "production" &&
    !result.data.PUBLIC_SITE_URL.startsWith("https://") &&
    !["localhost", "127.0.0.1"].includes(
      new URL(result.data.PUBLIC_SITE_URL).hostname,
    )
  ) {
    throw new Error("Production PUBLIC_SITE_URL must use HTTPS.");
  }
  return result.data;
}
