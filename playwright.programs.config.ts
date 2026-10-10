import { defineConfig } from "@playwright/test";
import catalogConfig from "./playwright.catalog.config";

// Independent disposable server/database keeps accumulated fixture sign-ins below
// production per-IP limits. Real authentication/rate-limit enforcement is unchanged.
export default defineConfig({
  ...catalogConfig,
  testIgnore: [],
  testMatch: "**/programs.spec.ts",
});
