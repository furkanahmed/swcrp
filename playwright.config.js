const path = require("node:path");
const { defineConfig } = require("@playwright/test");

// Local values (BETTER_AUTH_URL, NEXT_PUBLIC_API_URL, MONGODB_URI) come from
// .env.local so the tests use the same servers the app uses. Shell variables
// such as E2E_BASE_URL / E2E_ADMIN_EMAIL still take priority.
try {
  process.loadEnvFile(path.join(__dirname, ".env.local"));
} catch {
  // .env.local is optional when every E2E_* value is provided by the shell.
}

// One id per run keeps every test user/record easy to find and clean up.
process.env.E2E_RUN_ID ||= Date.now().toString(36);

const baseURL = (
  process.env.E2E_BASE_URL ||
  process.env.BETTER_AUTH_URL ||
  "http://localhost:3001"
).replace(/\/$/, "");

module.exports = defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.js",
  globalTeardown: "./e2e/global-teardown.js",
  timeout: 240_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    // Installed Google Chrome is used, so no Playwright browser download is needed.
    channel: "chrome",
    headless: true,
    viewport: { width: 1366, height: 900 },
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
});
