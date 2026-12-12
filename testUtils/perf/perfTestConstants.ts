import { resolve } from 'path';

const PERF_DIR = resolve('scripts/commands/perf');
const PERF_TEMP_DIR = resolve(PERF_DIR, 'perfTemp');

/**
 * Filesystem locations the perf pipeline reads and writes. Co-located so the
 * orchestrator, spec, seed, and global setup all agree on a single layout.
 * Only `baselinePath` is committed; everything else lives under
 * `scripts/commands/perf/perfTemp/` and is gitignored.
 */
export const PERF_TEST_CONSTANTS = {
  /**
   * Root of all throwaway perf outputs. Gitignored, so a `rm -rf` here
   * cleans every artifact a run produces.
   */
  tempDir: PERF_TEMP_DIR,

  /**
   * Parent directory for the aggregated outputs of a run: `latest.json`,
   * `pr-comment.md`, and the `raw/` subdir of per-repetition samples.
   */
  resultsDir: resolve(PERF_TEMP_DIR, 'results'),

  /**
   * One JSON file per measurement repetition, written by
   * `perfTestUtils.writeSample()` from inside the spec. `runPerf.ts` reads
   * every file here back to compute medians, then wipes the directory at the
   * start of the next run.
   */
  rawResultsDir: resolve(PERF_TEMP_DIR, 'results/raw'),

  /**
   * Playwright `storageState` file written by `perfPlaywrightSetup` after
   * authenticating the perf user. Each spec opens its context with this
   * state so the page boots already logged in (no per-test auth round-trip).
   */
  storageStatePath: resolve(PERF_TEMP_DIR, 'auth/storageState.json'),

  /**
   * Aggregated medians for the PR build, written by `runPerf.ts --label=pr`
   * in CI. Read back in the `--compare` step to diff against `mainResultsPath`.
   */
  prResultsPath: resolve(PERF_TEMP_DIR, 'results/pr.json'),

  /**
   * Aggregated medians for the main build, written by `runPerf.ts --label=main`
   * in CI. Read back in the `--compare` step to diff against `prResultsPath`.
   */
  mainResultsPath: resolve(PERF_TEMP_DIR, 'results/main.json'),

  /**
   * Rendered markdown body for the sticky PR comment. `runPerf.ts` writes
   * it; the `marocchino/sticky-pull-request-comment` action reads it via
   * its `path:` input and posts/updates the PR comment.
   */
  prCommentPath: resolve(PERF_TEMP_DIR, 'results/pr-comment.md'),

  /**
   * The committed local baseline. Only updated by `runPerf.ts` when run
   * locally (i.e. when `process.env.CI` is unset); CI uses same-runner PR vs
   * main comparison via `prResultsPath`/`mainResultsPath` instead. Locally,
   * `git diff` shows the change so the dev decides whether to commit.
   */
  localBaselinePath: resolve(PERF_DIR, 'localBaseline.json')
} as const;
