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
    // Ready when the server says so, not when a URL answers. Given `url` or
    // `port`, Playwright first connects to see whether a server is already
    // up, before it starts the command. Under WSL2 mirrored networking a
    // connect to a closed loopback port is dropped instead of refused, so
    // that probe sat out the kernel's two-minute TCP timeout on every run.
    // With neither set nothing is probed and no running server is reused: a
    // port that is already bound fails the run (EADDRINUSE), so the suite
    // always tests the export that was just built.
    wait: { stdout: /^Serving .+ on http:\/\/127\.0\.0\.1:3910\r?$/m },
    timeout: 120_000,
  },
});
