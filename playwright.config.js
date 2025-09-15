// Playwright test configuration
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  // Root tests directory
  testDir: './',

  // Match only official test files
  testMatch: ['**/*-test.js', '**/*-verification.js'],

  // Global timeout (10 minutes)
  timeout: 10 * 60 * 1000,

  // Expect timeout
  expect: {
    timeout: 15000,
  },

  // Execution
  fullyParallel: false,
  workers: 1,

  // Retries
  retries: 0,

  // Reporters
  reporter: [
    ['html'],
    ['list'],
    ['json', { outputFile: 'test-results.json' }],
  ],

  // Defaults for all tests
  use: {
    // Frontend base URL
    baseURL: 'http://localhost:3001',

    headless: false,
    slowMo: 1000,

    screenshot: 'on',
    video: 'on',
    trace: 'on',

    // Mobile-like viewport
    viewport: { width: 475, height: 950 },

    ignoreHTTPSErrors: true,
    navigationTimeout: 30000,
    actionTimeout: 15000,
  },

  // Browser projects
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 475, height: 950 },
      },
    },
  ],

  // Dev servers disabled for this environment; using port proxies
  webServer: [],
});
