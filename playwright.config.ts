import { defineConfig } from "@playwright/test";
const baseURL =
  process.env.PLAYWRIGHT_BASE_URL ||
  `http://127.0.0.1:${Number(process.env.PORT) || 3000}`;
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45000,
  expect: { timeout: 10000 },
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  use: {
    baseURL,
    launchOptions: {
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
    },
    trace: "retain-on-failure",
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: `${baseURL}/en`,
        reuseExistingServer: !process.env.CI,
        timeout: 120000,
      },
});
