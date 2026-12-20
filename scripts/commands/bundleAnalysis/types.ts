import type { WebpackStatsFiltered } from 'rollup-plugin-webpack-stats/transform';

/** One build's recorded outputs, as read back for the comparison. */
export type BundleAnalysisBuild = {
  /** What the build loads up front on each prerendered page. */
  snapshot: {
    pages: BundleAnalysisPageLoad[];
    /** Files every page loads: the SvelteKit runtime, the root layout, and their imports and CSS. */
    appShell: string[];
    /** Size of each JS and CSS output file after brotli compression, by output path. */
    brotliSizes: Record<string, number>;
  };
  /** Stats after the SvelteKit corrections. Asset sizes are sizes on disk. */
  stats: WebpackStatsFiltered;
};

/** The JS and CSS one prerendered page preloads. */
export type BundleAnalysisPageLoad = {
  /** HTML file of the page relative to the build folder, such as `exercise/new.html`. */
  page: string;
  /** Output paths relative to the build folder, such as `_app/immutable/nodes/0.BsD_84RS.js`. */
  files: string[];
};

/** One page's first load in the base and head builds. A missing side means the page doesn't exist in that build. */
export type BundleAnalysisPageComparison = {
  page: string;
  base?: BundleAnalysisLoadSize;
  head?: BundleAnalysisLoadSize;
  /** The same sizes after brotli compression, which estimates what the site sends over the wire. */
  brotli: { base?: BundleAnalysisLoadSize; head?: BundleAnalysisLoadSize };
  /** Output files whose source code changed, or that were added or removed, largest change first. */
  sourceChanges: BundleAnalysisSizeChange[];
  /**
   * Output files whose source modules are the same size in both builds, so
   * only code the bundler generates differs, such as the minified names they
   * import from other files. Largest change first. Together with
   * {@link sourceChanges}, these add up to the page's change.
   */
  importChanges: BundleAnalysisSizeChange[];
};

/** Size of the JS and CSS a page loads up front. */
export type BundleAnalysisLoadSize = {
  js: number;
  css: number;
};

/** A named size in the base and head builds. A missing side means it doesn't exist in that build. */
export type BundleAnalysisSizeChange = {
  name: string;
  base?: number;
  head?: number;
};
