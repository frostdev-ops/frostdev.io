// The command palette's browser tests: npm run build, then
//   KP_API_SITE=<a local DocFX build of the Kiln API reference> npm run test:palette:e2e
// e2e/serve.mjs serves dist/ with the API reference at /kiln/api/ and Kiln AI on a mocked OpenRouter (no model calls,
// no real data). Without KP_API_SITE the API reference tests are skipped.
import { defineConfig, devices } from '@playwright/test';

// the site has no @types/node; Playwright runs this in Node
declare const process: { env: Record<string, string | undefined> };

const port = Number(process.env.KP_PORT || 4390);

export default defineConfig({
  testDir: '.',
  testMatch: ['palette.spec.ts', 'wiki.spec.ts'],
  outputDir: process.env.KP_E2E_OUT || '../test-results/palette',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 2,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', testMatch: 'palette.spec.ts', use: { ...devices['Pixel 7'] } },
    { name: 'firefox', testMatch: 'wiki.spec.ts', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testMatch: 'wiki.spec.ts', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `node e2e/serve.mjs ${port}`,
    cwd: '..',
    url: `http://127.0.0.1:${port}/kiln/wiki`,
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
