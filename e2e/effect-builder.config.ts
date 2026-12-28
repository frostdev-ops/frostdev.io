// The Effect Builder's browser tests: npm run build, then npm run test:effects:e2e
import { defineConfig, devices } from '@playwright/test';

// the site has no @types/node; Playwright runs this in Node
declare const process: { env: Record<string, string | undefined> };

/** The other browsers are asked for by name, because not every computer has them: npx playwright install firefox webkit, then EB_BROWSERS=firefox,webkit */
const others = (process.env.EB_BROWSERS ?? '').split(',').filter(Boolean);
const software = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };

const port = Number(process.env.EB_PORT || 4391);

export default defineConfig({
  testDir: '.',
  testMatch: ['effect-builder.spec.ts', 'effect-builder-menu.spec.ts', 'effect-mix.spec.ts'],
  outputDir: process.env.EB_E2E_OUT || '../test-results/effect-builder',
  // without a graphics chip every picture of the stage takes a while
  timeout: 120_000,
  expect: { timeout: 20_000 },
  workers: 2,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure' },
  projects: [
    // a computer without a graphics chip draws the stage with the processor
    { name: 'desktop', grepInvert: /@phone/, use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 }, launchOptions: software } },
    { name: 'phone', grep: /@phone/, use: { ...devices['Pixel 5'], launchOptions: software } },
    ...(others.includes('firefox') ? [{ name: 'firefox', grep: /@every/, use: { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } } } }] : []),
    ...(others.includes('webkit') ? [{ name: 'webkit', grep: /@every/, use: { ...devices['Desktop Safari'] } }] : []),
  ],
  // a server that somebody forgot shows an older build, so one that is there already is an error unless it is asked for: EB_REUSE=1
  webServer: { command: `npx astro preview --host 127.0.0.1 --port ${port}`, cwd: '..', url: `http://127.0.0.1:${port}/kiln/effect-builder`, reuseExistingServer: !!process.env.EB_REUSE, timeout: 30_000 },
});
