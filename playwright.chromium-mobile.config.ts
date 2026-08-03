import { defineConfig, devices } from "@playwright/test";

/**
 * Temporary Chromium-at-375x667 config. The repo's `mobile` project uses
 * WebKit (devices["iPhone SE"]), whose system libs cannot be installed in
 * this sandbox; this config runs the same specs in Chromium at the identical
 * viewport so the touch/overlap assertions actually execute.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5174",
    trace: "off",
    ...devices["iPhone SE"],
    viewport: { width: 375, height: 667 },
  },
  projects: [
    {
      name: "chromium-mobile",
      use: {
        ...devices["iPhone SE"],
        viewport: { width: 375, height: 667 },
        browserName: "chromium",
      },
    },
  ],
  webServer: {
    command: "npm run dev:e2e",
    url: "http://localhost:5174",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
