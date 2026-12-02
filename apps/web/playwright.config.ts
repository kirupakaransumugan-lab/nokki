import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests (tests/e2e). They run against an app you start yourself (`pnpm dev`, or a deployed URL),
 * because starting the server also starts the background jobs against your database.
 *
 *   E2E_BASE_URL   where the app runs (default http://localhost:3000)
 *   E2E_EMAIL / E2E_PASSWORD   optional test account; without them the signed-in tests are skipped
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
