import webpackStats from 'rollup-plugin-webpack-stats';
import { mergeConfig, type Plugin } from 'vite';
import { viteConfig } from '../../../vite.config.js';
import { BUNDLE_ANALYSIS_CONSTANTS } from './bundleAnalysisConstants.js';

/**
 * Runs a plugin in the client build only. SvelteKit also runs a server build,
 * which the static adapter never ships to the browser.
 *
 * @param environment Build environment the plugin would run in.
 */
const clientOnly: Plugin['applyToEnvironment'] = (environment) =>
  environment.config.consumer === 'client';

/**
 * Production build config with the webpack-format stats plugin attached.
 * `SvelteKitBuildStats.service.ts` corrects the stats after the build.
 */
export default mergeConfig(viteConfig, {
  plugins: [
    {
      ...webpackStats({ fileName: BUNDLE_ANALYSIS_CONSTANTS.pluginStatsPath }),
      applyToEnvironment: clientOnly
    }
  ]
});
