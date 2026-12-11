import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  // OPS-3: refuse to run when the database holds any centre without settings.demo === true.
  globalSetup: "./tests/helpers/demo-guard.ts",
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3004",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: /\.centre\.spec\.ts$/,
    },
    // *.centre.spec.ts change centre-wide settings (e.g. rewards on/off), so they run after everything else.
    {
      name: "centre-settings",
      use: { ...devices["Desktop Chrome"] },
      testMatch: /\.centre\.spec\.ts$/,
      dependencies: ["chromium"],
    },
  ],
  webServer: {
    command: "PORT=3004 npm run dev",
    url: "http://localhost:3004",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
