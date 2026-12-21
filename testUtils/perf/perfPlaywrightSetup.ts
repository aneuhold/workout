import { APIService } from '@aneuhold/core-ts-api-lib';
import { ProjectName } from '@aneuhold/core-ts-db-lib';
import { chromium, type FullConfig } from '@playwright/test';
import { mkdirSync } from 'fs';
import { dirname } from 'path';
import { loadEnv } from 'vite';
import { PERF_TEST_CONSTANTS } from './perfTestConstants.ts';
import perfTestUtils from './perfTestUtils.ts';

/**
 * Authenticates the perf test user and saves a Playwright storageState file
 * containing the currentUser entry so each spec boots already logged in.
 *
 * @param config Playwright config injected by the test runner; only used for
 *   the project's baseURL.
 */
const perfPlaywrightSetup = async (config: FullConfig): Promise<void> => {
  // vite.config.ts loads `.env` for `pnpm dev`/`vitest`, but Playwright runs
  // under tsx and doesn't pick that up. Mirror the load here so `getPerfCreds`
  // below can read PERF_* vars from `process.env`.
  const perfEnv = loadEnv('', process.cwd(), 'PERF_');
  for (const [key, value] of Object.entries(perfEnv)) {
    if (value && !process.env[key]) process.env[key] = value;
  }

  const { username, password } = perfTestUtils.getPerfCreds();
  const auth = await APIService.validateUser({
    project: ProjectName.Workout,
    userName: username,
    password
  });
  if (!auth.success || !auth.data.accessToken || !auth.data.userInfo?.user) {
    throw new Error(`Auth failed in perfPlaywrightSetup: ${JSON.stringify(auth.errors)}`);
  }
  const { user } = auth.data.userInfo;
  const currentUserValue = JSON.stringify({
    userId: user._id,
    username: user.userName,
    password,
    accessToken: auth.data.accessToken,
    refreshTokenString: auth.data.refreshTokenString ?? null
  });

  // Detect the prefix from the staged build so we seed the key the about-to-
  // run app actually reads. The CI workflow swaps main and PR builds in and
  // out of `./build/` between perf measurements, so source-derived prefixes
  // would mismatch whichever side isn't on the current branch.
  const currentUserKey = `${perfTestUtils.detectStoragePrefix()}currentUser`;
  const baseURL = config.projects[0].use.baseURL ?? 'http://localhost:5173';
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(baseURL);
    await page.evaluate(
      ({ key, value }) => {
        window.localStorage.setItem(key, value);
      },
      { key: currentUserKey, value: currentUserValue }
    );
    mkdirSync(dirname(PERF_TEST_CONSTANTS.storageStatePath), { recursive: true });
    await context.storageState({ path: PERF_TEST_CONSTANTS.storageStatePath });
  } finally {
    await browser.close();
  }
};

export default perfPlaywrightSetup;
