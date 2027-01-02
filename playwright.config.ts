import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './artifacts/qa/test-results',
  timeout: 180000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? (process.env.E2E_EXPORT_DIR ? 'http://127.0.0.1:8094' : 'http://localhost:8081'),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL } },
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', channel: process.env.PLAYWRIGHT_CHANNEL },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: process.env.E2E_EXPORT_DIR ? 'node scripts/serve-export.mjs' : 'npm run web -- --port 8081',
        url: process.env.E2E_EXPORT_DIR ? 'http://127.0.0.1:8094' : 'http://localhost:8081',
        reuseExistingServer: !process.env.CI,
        timeout: 120000,
      },
});
