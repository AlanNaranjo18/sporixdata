import { defineConfig, devices } from '@playwright/test';

/**
 * E2E (docs/02 §6): tablet 1280×800 y celular en horizontal 844×390.
 * En CI se usa el Chromium de Playwright; en local se puede usar el Edge o el Chrome instalados con
 * `PW_CHANNEL=msedge npm run test:e2e`.
 */
const channel = process.env.PW_CHANNEL;

export default defineConfig({
  testDir: './e2e',
  // Las capturas del README van aparte (playwright.capturas.config.ts).
  testIgnore: '**/capturas/**',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4173', ...(channel ? { channel } : {}) },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'tablet',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'celular-horizontal',
      use: { ...devices['Desktop Chrome'], viewport: { width: 844, height: 390 }, hasTouch: true },
    },
  ],
});
