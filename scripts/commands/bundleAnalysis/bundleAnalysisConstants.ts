import { resolve } from 'path';
import { PROJECT_ROOT } from '../../constants/projectRoot.ts';

const tempDir = resolve(PROJECT_ROOT, 'scripts/commands/bundleAnalysis/bundleAnalysisTemp');

/** Paths and names shared by the bundle analysis build config and scripts. */
export const BUNDLE_ANALYSIS_CONSTANTS = {
  tempDir,
  /**
   * Folder holding the analysis outputs for one label.
   *
   * @param label Name of the build, such as `before` or `after`.
   */
  labelDir: (label: string) => resolve(tempDir, label),
  /** Static site written by the SvelteKit build, including the prerendered pages. */
  buildDir: resolve(PROJECT_ROOT, 'build'),
  /** Vite manifest of the client build. */
  viteManifestPath: resolve(PROJECT_ROOT, '.svelte-kit/output/client/.vite/manifest.json'),
  /** Stats of the latest build as `rollup-plugin-webpack-stats` writes them, before the SvelteKit corrections. */
  pluginStatsPath: resolve(PROJECT_ROOT, '.svelte-kit/webpack-stats.plugin.json'),
  /** Corrected stats that bundle-stats reads. */
  statsFileName: 'webpack-stats.json',
  /** What each prerendered page loads up front. */
  snapshotFileName: 'build-snapshot.json',
  /** Report written by the bundle-stats CLI. */
  bundleStatsHtmlPath: resolve(tempDir, 'bundle-stats.html'),
  comparisonReportPath: resolve(tempDir, 'bundle-size-comparison.html')
};
