import { defineConfig } from '@playwright/test';

// Uses the Chrome already installed on the machine (channel: 'chrome'), so no browser download is needed.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: { baseURL: 'http://localhost:4310', channel: 'chrome', viewport: { width: 1280, height: 800 }, trace: 'retain-on-failure' },
  webServer: { command: 'npx vite build && npx vite preview --port 4310 --strictPort', url: 'http://localhost:4310', reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
