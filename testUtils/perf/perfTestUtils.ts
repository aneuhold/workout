import type { BrowserContext, Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { PERF_TEST_CONSTANTS } from './perfTestConstants.ts';
import type { PerfThrottlingProfile } from './perfTestUtils.types.ts';
import { PerfMode, type PerfSample } from './types.ts';

/**
 * Helpers shared between the perf seed test, Playwright spec, and orchestrator.
 * Singleton so callers can `import perfTestUtils from '#testUtils/perf/perfTestUtils.ts'`.
 */
class PerfTestUtils {
  /**
   * Per-mode throttling. `Fast` simulates a decent home broadband connection
   * (10 Mbps down / 5 Mbps up / 50 ms / 2× CPU) so local and CI runners
   * converge on similar numbers. `Slow` mirrors Chrome DevTools' Slow 4G +
   * 4× CPU preset to surface regressions on cold mid-tier mobile hardware.
   */
  static readonly #throttlingProfiles: Record<PerfMode, PerfThrottlingProfile> = {
    [PerfMode.Fast]: {
      network: {
        offline: false,
        latency: 50,
        downloadThroughput: (10_240 * 1024) / 8,
        uploadThroughput: (5_120 * 1024) / 8
      },
      cpuRate: 2
    },
    [PerfMode.Slow]: {
      network: {
        offline: false,
        latency: 400,
        downloadThroughput: (400 * 1024) / 8,
        uploadThroughput: (400 * 1024) / 8
      },
      cpuRate: 4
    }
  };

  /**
   * Reads the perf user credentials from `process.env`. Loaded into the
   * environment by `vite.config.ts` from `.env`.
   */
  getPerfCreds(): { username: string; password: string } {
    const username = process.env.PERF_TEST_USERNAME;
    const password = process.env.PERF_TEST_PASSWORD;
    if (!username || !password) {
      throw new Error('PERF_TEST_USERNAME and PERF_TEST_PASSWORD must be set in .env.');
    }
    return { username, password };
  }

  /**
   * Applies the network + CPU throttling profile for the given mode. Both
   * modes throttle (just to different degrees) so local-machine and CI
   * runner numbers are directly comparable.
   *
   * @param context Playwright BrowserContext used to open the CDP session.
   * @param page Page being throttled.
   * @param mode Profile to apply (see `#throttlingProfiles`).
   */
  async applyThrottling(context: BrowserContext, page: Page, mode: PerfMode): Promise<void> {
    // CDP = Chrome DevTools Protocol. Lets us drive low-level browser controls
    // (network conditions, CPU rate) that aren't exposed on Playwright's
    // standard surface.
    const profile = PerfTestUtils.#throttlingProfiles[mode];
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', profile.network);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
  }

  /**
   * Reads the storage prefix the staged `build/` expects. Prefers
   * `build/version.json` (written by `emitVersionInfo.ts`) and falls back to
   * `build/.storage-version` for backwards compatibility with older builds.
   */
  detectStoragePrefix(): string {
    const versionJsonPath = resolve('build/version.json');
    if (existsSync(versionJsonPath)) {
      const data: unknown = JSON.parse(readFileSync(versionJsonPath, 'utf8'));
      if (
        typeof data === 'object' &&
        data !== null &&
        'storageVersion' in data &&
        typeof data.storageVersion === 'string'
      ) {
        return data.storageVersion;
      }
    }
    return readFileSync(resolve('build/.storage-version'), 'utf8').trim();
  }

  /**
   * Clears every cached document and small-tier key except `currentUser`
   * before any page script runs, forcing a full network hydration on the
   * next navigation. Touches both localStorage (small tier) and the
   * IndexedDB workout database (large tier) so the document maps in the
   * latter aren't silently served from cache.
   *
   * @param page Page to attach the init script to.
   */
  async clearDocCachesExceptAuth(page: Page): Promise<void> {
    const prefix = this.detectStoragePrefix();
    await page.addInitScript(
      ({ prefix: storagePrefix }) => {
        const keep = `${storagePrefix}currentUser`;
        const toRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const key = window.localStorage.key(i);
          if (key && key.startsWith(storagePrefix) && key !== keep) toRemove.push(key);
        }
        for (const key of toRemove) window.localStorage.removeItem(key);
        return new Promise<void>((resolveDelete) => {
          const req = indexedDB.deleteDatabase('workout');
          req.onsuccess = () => resolveDelete();
          req.onerror = () => resolveDelete();
          req.onblocked = () => resolveDelete();
        });
      },
      { prefix }
    );
  }

  /**
   * Reads all `performance.mark` entries from the page as a name → startTime
   * map (ms relative to `performance.timeOrigin`).
   *
   * @param page Page to read marks from.
   */
  async readMarks(page: Page): Promise<Record<string, number>> {
    return page.evaluate(() => {
      const result: Record<string, number> = {};
      for (const entry of performance.getEntriesByType('mark')) {
        result[entry.name] = entry.startTime;
      }
      return result;
    });
  }

  /**
   * Persists a single perf sample to a uniquely-named file under
   * `rawResultsDir` so the orchestrator can aggregate medians across all
   * repetitions.
   *
   * @param sample The sample to write.
   */
  writeSample(sample: PerfSample): void {
    mkdirSync(PERF_TEST_CONSTANTS.rawResultsDir, { recursive: true });
    const filename = `${sample.mode}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
    writeFileSync(resolve(PERF_TEST_CONSTANTS.rawResultsDir, filename), JSON.stringify(sample));
  }
}

export default new PerfTestUtils();
