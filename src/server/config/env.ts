import "server-only";
import { parseEnvironment } from "@/lib/env-schema";

export const env = parseEnvironment({
  PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL,
});
