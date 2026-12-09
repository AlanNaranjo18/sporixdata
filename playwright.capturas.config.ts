import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/** Capturas del README: `npm run capturas` (1280×800, guarda PNG en docs/capturas/). */
export default defineConfig({
  ...base,
  testDir: './e2e/capturas',
  testIgnore: [],
  retries: 0,
  projects: [
    {
      name: 'capturas',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
});
