import { defineConfig, devices } from '@playwright/test';

// Outside both ephemeral ranges on the dev host: Windows hands out 1024-14999
// and WSL2 mirrored networking shares it, so a Windows app's outgoing
// connection once held 3910 and every e2e run failed with EADDRINUSE. Linux
// uses 32768+ (44620-48715 here).
const E2E_PORT = 23910;

export default defineConfig({
  testDir: './apps/bench/e2e',
  outputDir: './test-results/bench',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  // The default is half the CPUs; the runner does nothing else meanwhile.
  workers: process.env.CI ? '100%' : undefined,
  // On CI Playwright otherwise fetches the PR's base commit for the report,
  // which ran into its own three-second timeout on every shard.
  captureGitInfo: { commit: false, diff: false },
  reporter: process.env.CI
    ? [['html', { outputFolder: 'playwright-report', open: 'never' }]]
    : 'list',
  use: {
    baseURL: `http://127.0.0.1:${E2E_PORT}`,
    trace: 'retain-on-failure',
    // `html { scroll-behavior: smooth }` makes click targets move while
    // Playwright is still resolving them, so a scrolled-to control gets the
    // click stolen by whatever sat at the old coordinates. The stylesheet
    // already turns smooth scrolling off under reduced motion; run the suite
    // that way instead of adding waits to individual tests.
    // Playwright has no `use.reducedMotion`; it is a browser context option.
    contextOptions: { reducedMotion: 'reduce' },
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
  // A test runs on both viewports unless its tag says that one is enough:
  // `@desktop` where the viewport changes nothing it checks, `@mobile` where
  // it sets up a phone itself.
  projects: [
    {
      name: 'desktop-chromium',
      grepInvert: /@mobile\b/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chromium',
      grepInvert: /@desktop\b/,
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: `node scripts/serve-static.mjs apps/bench/out ${E2E_PORT}`,
    // Ready when the server says so, not when a URL answers. Given `url` or
    // `port`, Playwright first connects to see whether a server is already
    // up, before it starts the command. Under WSL2 mirrored networking a
    // connect to a closed loopback port is dropped instead of refused, so
    // that probe sat out the kernel's two-minute TCP timeout on every run.
    // With neither set nothing is probed and no running server is reused: a
    // port that is already bound fails the run (EADDRINUSE), so the suite
    // always tests the export that was just built.
    wait: {
      stdout: new RegExp(
        `^Serving .+ on http://127\\.0\\.0\\.1:${E2E_PORT}\\r?$`,
        'm',
      ),
    },
    timeout: 120_000,
  },
});
