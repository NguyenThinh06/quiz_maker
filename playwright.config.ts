import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.NEXT_PUBLIC_APP_URL;
if (!baseURL)
  throw new Error("Set NEXT_PUBLIC_APP_URL before running e2e tests.");
const appURL = new URL(baseURL);
if (
  appURL.protocol !== "http:" ||
  !["localhost", "127.0.0.1", "[::1]"].includes(appURL.hostname)
) {
  throw new Error("E2E tests require a local HTTP NEXT_PUBLIC_APP_URL.");
}

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: {
    command: `npm run start -- --hostname ${appURL.hostname} --port ${appURL.port || "80"}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
