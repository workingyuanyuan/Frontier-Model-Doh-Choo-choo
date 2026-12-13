import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './apps/bench/e2e',
  outputDir: './test-results/bench',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI
    ? [['html', { outputFolder: 'playwright-report', open: 'never' }]]
    : 'list',
  use: {
    baseURL: 'http://127.0.0.1:3910',
    trace: 'retain-on-failure',
    // `html { scroll-behavior: smooth }` makes click targets move while
    // Playwright is still resolving them, so a scrolled-to control gets the
    // click stolen by whatever sat at the old coordinates. The stylesheet
    // already turns smooth scrolling off under reduced motion; run the suite
    // that way instead of adding waits to individual tests.
    reducedMotion: 'reduce',
    // On some WSL hosts headless Chromium's GPU compositor stops producing
    // frames, so every click waits forever for the element to be "stable".
    // The suite checks layout and behaviour, not GPU rendering.
    launchOptions: {
      args: [
        '--disable-gpu',
        '--disable-software-rasterizer',
        '--disable-gpu-compositing',
      ],
    },
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node scripts/serve-static.mjs apps/bench/out 3910',
    // `pnpm data:release` must test the export it just built.
    reuseExistingServer: !process.env.CI && !process.env.DATA_RELEASE,
    timeout: 120_000,
    url: `http://127.0.0.1:3910${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/`,
  },
});
