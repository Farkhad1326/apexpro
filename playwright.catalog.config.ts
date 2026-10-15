import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/catalog-e2e",
  testIgnore: "**/programs.spec.ts",
  globalTeardown: "./scripts/catalog-e2e-teardown.ts",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "https://localhost:3443",
    ignoreHTTPSErrors: false,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "catalog-chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command:
      "node --conditions=react-server --import=tsx scripts/catalog-e2e-server.ts",
    url: "https://localhost:3443/en",
    ignoreHTTPSErrors: false,
    reuseExistingServer: false,
    stdout: "pipe",
    stderr: "pipe",
    timeout: 120000,
  },
});
