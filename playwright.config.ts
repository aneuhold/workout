import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:5173';
const viewport = { width: 1280, height: 800 };

/**
 * As of 5/9/2026 this is setup to be only for the performance tests. That will need to be updated
 * in order to use this for other things.
 */
export default defineConfig({
  testDir: './scripts/commands/perf',
  testMatch: /.*\.spec\.ts$/,
  globalSetup: './testUtils/perf/perfPlaywrightSetup.ts',
  fullyParallel: false,
  workers: 1,
  /**
   * A slow-profile measurement runs about 30 seconds on its own, and each
   * wait inside a measurement caps at 60 seconds, so the 30 second default
   * would cut runs short before those waits ever report.
   */
  timeout: 120_000,
  reporter: [['list']],
  outputDir: 'scripts/commands/perf/perfTemp/test-results',
  use: { baseURL, headless: true, viewport },
  // viewport is specified a second time because devices seems to override it by default.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport } }],
  webServer: {
    // I don't want to use sirv, because it seems weird as of 12/20/2026, but evidently svelte uses
    // it internally. Also using `serve` would require a config file for the fallback and
    // using an extra vite config to make vite preview work right was over complicated.
    // This is different than just using vite preview because vite preview is overridden by
    // svelte-kit, where it actually uses some .svelte-kit assets which isn't what production does.
    // Production serves everything from build. So the command below is closer to prod.
    // Note written by Anton: 12/20/2026.
    command: 'pnpm sirv build --single app.html --port 5173 --quiet',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 60_000
  }
});
