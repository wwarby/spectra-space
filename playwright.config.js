import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  timeout: 30_000,

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'e2e-report' }],
    ['json', { outputFile: 'e2e-results.json' }]
  ],

  use: {
    baseURL: 'http://localhost:1420',
    viewport: { width: 1020, height: 720 },
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'mock-data',
      testMatch: /(?<!real-fs)\.spec\.js$/,
    },
    {
      name: 'real-fs',
      testMatch: /real-fs\.spec\.js$/,
      workers: 1,
    }
  ],

  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:1420',
    reuseExistingServer: true,
    timeout: 30_000
  }
});
