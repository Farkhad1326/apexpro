import { z } from "zod";

export const environmentSchema = z.object({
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
      `Invalid environment configuration: ${result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ")}`,
    );
  }
  return result.data;
}
