import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs';
import { posix, resolve } from 'path';
import webpackStats from 'rollup-plugin-webpack-stats';
import type { WebpackStatsFiltered } from 'rollup-plugin-webpack-stats/transform';
import type { Manifest, Plugin } from 'vite';
import { brotliCompressSync, constants } from 'zlib';
import { BUNDLE_ANALYSIS_CONSTANTS } from './bundleAnalysisConstants.ts';
import type { BundleAnalysisBuild, BundleAnalysisPageLoad } from './types.ts';

/**
 * Records what a SvelteKit static build ships, for the bundle size report.
 *
 * `rollup-plugin-webpack-stats` describes the client build the way webpack
 * would, which doesn't match how SvelteKit loads pages. This service corrects
 * those stats with other outputs of the same build:
 *
 * - The prerendered pages. Their `<link rel="modulepreload">` and
 *   `<link rel="stylesheet">` tags list every file the browser loads up front.
 * - The Vite manifest, which lists the CSS each chunk imports
 *   (https://vite.dev/guide/backend-integration).
 * - The files on disk, whose sizes are what the site ships.
 */
class SvelteKitBuildStatsService {
  /** Matches one `<link>` tag in a prerendered page. */
  static readonly #linkTag = /<link\b[^>]*>/g;

  /**
   * Matches the pnpm store folder before a package in a module path, such as
   * `node_modules/.pnpm/runed@0.35.1_svelte@5.61.0/node_modules/runed/`, capturing
   * the folder and the package name.
   */
  static readonly #pnpmStorePackage =
    /node_modules\/\.pnpm\/([^/]+)\/node_modules\/((?:@[^/]+\/)?[^/]+)\//g;

  /**
   * Vite plugin that writes webpack-format stats of the client build for
   * {@link recordBuild}. SvelteKit also runs a server build, which the static
   * adapter never ships to the browser, so the plugin skips it.
   */
  clientStatsPlugin(): Plugin {
    // Typed by name only: the plugin's hook types are written against Rollup
    // rather than Vite's bundler, so the full object isn't assignable to `Plugin`.
    const plugin: { name: string } = webpackStats({
      fileName: BUNDLE_ANALYSIS_CONSTANTS.pluginStatsPath
    });
    return {
      ...plugin,
      applyToEnvironment: (environment) => environment.config.consumer === 'client'
    };
  }

  /**
   * Reads the build in `build/` and `.svelte-kit/` and writes the corrected
   * stats and the build snapshot into a label's folder.
   *
   * @param labelDir Folder holding the analysis outputs for one label.
   */
  recordBuild(labelDir: string): void {
    const pages = this.#readPageLoads();
    const appShell = this.#appShell(pages);

    let stats = this.#readJson(
      BUNDLE_ANALYSIS_CONSTANTS.pluginStatsPath,
      SvelteKitBuildStatsService.#isWebpackStats
    );
    stats = this.#markAppShellAsInitial(stats, appShell);
    stats = this.#attachImportedCss(
      stats,
      this.#readJson(
        BUNDLE_ANALYSIS_CONSTANTS.viteManifestPath,
        SvelteKitBuildStatsService.#isViteManifest
      )
    );
    stats = this.#useSizesOnDisk(stats);
    stats = this.#shortenPnpmStoreFolders(stats);

    const snapshot: BundleAnalysisBuild['snapshot'] = {
      pages,
      appShell: [...appShell],
      brotliSizes: this.#brotliSizes(stats)
    };
    writeFileSync(
      resolve(labelDir, BUNDLE_ANALYSIS_CONSTANTS.statsFileName),
      JSON.stringify(stats, null, 2)
    );
    writeFileSync(
      resolve(labelDir, BUNDLE_ANALYSIS_CONSTANTS.snapshotFileName),
      JSON.stringify(snapshot, null, 2)
    );
  }

  /**
   * Reads the corrected stats and the build snapshot written by {@link recordBuild}.
   *
   * @param labelDir Folder holding the analysis outputs for one label.
   */
  readBuild(labelDir: string): BundleAnalysisBuild {
    const { statsFileName, snapshotFileName } = BUNDLE_ANALYSIS_CONSTANTS;
    return {
      snapshot: this.#readJson(
        resolve(labelDir, snapshotFileName),
        SvelteKitBuildStatsService.#isBuildSnapshot
      ),
      stats: this.#readJson(
        resolve(labelDir, statsFileName),
        SvelteKitBuildStatsService.#isWebpackStats
      )
    };
  }

  /**
   * Checks the top-level shape of webpack-format stats.
   *
   * @param value Parsed JSON.
   */
  static #isWebpackStats(value: unknown): value is WebpackStatsFiltered {
    return (
      SvelteKitBuildStatsService.#isRecord(value) &&
      Array.isArray(value.assets) &&
      Array.isArray(value.chunks) &&
      Array.isArray(value.modules)
    );
  }

  /**
   * Checks that every manifest entry names its output file.
   *
   * @param value Parsed JSON.
   */
  static #isViteManifest(value: unknown): value is Manifest {
    return (
      SvelteKitBuildStatsService.#isRecord(value) &&
      Object.values(value).every(
        (chunk) => SvelteKitBuildStatsService.#isRecord(chunk) && typeof chunk.file === 'string'
      )
    );
  }

  /**
   * Checks the top-level shape of a build snapshot.
   *
   * @param value Parsed JSON.
   */
  static #isBuildSnapshot(value: unknown): value is BundleAnalysisBuild['snapshot'] {
    return (
      SvelteKitBuildStatsService.#isRecord(value) &&
      Array.isArray(value.pages) &&
      Array.isArray(value.appShell) &&
      SvelteKitBuildStatsService.#isRecord(value.brotliSizes)
    );
  }

  /**
   * Checks that a value is a plain object.
   *
   * @param value Value to check.
   */
  static #isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  /**
   * Lists the JS and CSS each prerendered page preloads. Pages without any,
   * such as plain HTML files copied from `static/`, aren't SvelteKit pages and
   * are skipped.
   */
  #readPageLoads(): BundleAnalysisPageLoad[] {
    const { buildDir } = BUNDLE_ANALYSIS_CONSTANTS;
    return readdirSync(buildDir, { recursive: true, encoding: 'utf-8' })
      .filter((page) => page.endsWith('.html'))
      .sort()
      .map((page) => ({
        page,
        files: this.#preloadedFiles(page, readFileSync(resolve(buildDir, page), 'utf-8'))
      }))
      .filter(({ files }) => files.length > 0);
  }

  /**
   * Reads the `modulepreload` and `stylesheet` links of a prerendered page.
   * Hrefs are relative to the page (`./_app/...`, `../_app/...`) or to the site
   * root (`/_app/...`), so each one is resolved to a path from the build folder.
   *
   * @param page HTML file relative to the build folder.
   * @param html Contents of that file.
   */
  #preloadedFiles(page: string, html: string): string[] {
    const files = new Set<string>();
    for (const [tag] of html.matchAll(SvelteKitBuildStatsService.#linkTag)) {
      const rel = /\brel="([^"]+)"/.exec(tag)?.[1];
      const href = /\bhref="([^"]+)"/.exec(tag)?.[1];
      if (!href || (rel !== 'modulepreload' && rel !== 'stylesheet')) continue;
      files.add(
        href.startsWith('/')
          ? href.slice(1)
          : posix.normalize(posix.join(posix.dirname(page), href))
      );
    }
    return [...files];
  }

  /**
   * Finds the files every page loads, which is what a visitor downloads on
   * their first page whichever page that is.
   *
   * @param pages What each page loads.
   */
  #appShell(pages: BundleAnalysisPageLoad[]): Set<string> {
    const [first, ...rest] = pages;
    return new Set(
      (first?.files ?? []).filter((file) => rest.every((page) => page.files.includes(file)))
    );
  }

  /**
   * Marks a chunk as initial only when every page loads it. The plugin marks
   * every chunk Vite builds as an entry as initial, and SvelteKit builds each
   * route's component as its own entry, so without this every route counts as
   * initial.
   *
   * @param stats Stats to correct.
   * @param appShell Files every page loads.
   */
  #markAppShellAsInitial(stats: WebpackStatsFiltered, appShell: Set<string>): WebpackStatsFiltered {
    return {
      ...stats,
      chunks: stats.chunks.map((chunk) => ({
        ...chunk,
        initial: (chunk.files ?? []).some((file) => appShell.has(file))
      }))
    };
  }

  /**
   * Adds the CSS each chunk imports to that chunk's files. The plugin lists
   * only a chunk's own JS file, so bundle-stats can't tell which CSS loads with
   * which chunk and reports no initial CSS.
   *
   * @param stats Stats to correct.
   * @param manifest Vite manifest of the same build.
   */
  #attachImportedCss(stats: WebpackStatsFiltered, manifest: Manifest): WebpackStatsFiltered {
    const cssByFile = new Map(
      Object.values(manifest).map((chunk) => [chunk.file, chunk.css ?? []])
    );
    return {
      ...stats,
      chunks: stats.chunks.map((chunk) => ({
        ...chunk,
        files: (chunk.files ?? []).flatMap((file) => [file, ...(cssByFile.get(file) ?? [])])
      }))
    };
  }

  /**
   * Replaces each asset's size with its size on disk. The plugin records sizes
   * before Vite adds each chunk's preload list for dynamic imports
   * (`__vite__mapDeps`), so its sizes are smaller than the files that ship.
   *
   * @param stats Stats to correct.
   */
  #useSizesOnDisk(stats: WebpackStatsFiltered): WebpackStatsFiltered {
    return {
      ...stats,
      assets: stats.assets.map((asset) => {
        const path = resolve(BUNDLE_ANALYSIS_CONSTANTS.buildDir, asset.name);
        return existsSync(path) ? { ...asset, size: statSync(path).size } : asset;
      })
    };
  }

  /**
   * Compresses each JS and CSS output file with brotli and records its size.
   * Netlify compresses these files with brotli when it serves them, and
   * quality 6 matches the size it sends to within 1% (measured with curl
   * against the production site).
   *
   * @param stats Stats listing the output files.
   */
  #brotliSizes(stats: WebpackStatsFiltered): Record<string, number> {
    const quality = { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } };
    return Object.fromEntries(
      stats.assets
        .map(({ name }) => ({ name, path: resolve(BUNDLE_ANALYSIS_CONSTANTS.buildDir, name) }))
        .filter(({ name, path }) => /\.(?:js|css)$/.test(name) && existsSync(path))
        .map(({ name, path }) => [name, brotliCompressSync(readFileSync(path), quality).length])
    );
  }

  /**
   * Shortens the pnpm store folder in module paths. Its name holds the versions
   * of the package and its peers, so without this any of them changing reads as
   * every module of the package being removed and added. A package bundled from
   * one folder drops the folder. A package bundled from several, a duplicate,
   * keeps each folder's own version so its copies stay apart, and drops the
   * peers when that still tells the copies apart.
   *
   * @param stats Stats to correct.
   */
  #shortenPnpmStoreFolders(stats: WebpackStatsFiltered): WebpackStatsFiltered {
    const storePackage = SvelteKitBuildStatsService.#pnpmStorePackage;
    const foldersByPackage = new Map<string, Set<string>>();
    for (const { name } of stats.modules) {
      for (const [, folder, packageName] of name.matchAll(storePackage)) {
        foldersByPackage.set(
          packageName,
          (foldersByPackage.get(packageName) ?? new Set()).add(folder)
        );
      }
    }

    // Folder names start with the package and its version, then `_` and each peer.
    const withoutPeers = (folder: string) =>
      /^(?:@[^+]+\+)?[^@]+@[^_]+/.exec(folder)?.[0] ?? folder;
    const shortPaths = new Map<string, string>();
    for (const [packageName, folders] of foldersByPackage) {
      const keepsCopiesApart = new Set([...folders].map(withoutPeers)).size === folders.size;
      for (const folder of folders) {
        const shortFolder = keepsCopiesApart ? withoutPeers(folder) : folder;
        shortPaths.set(
          folder,
          folders.size === 1
            ? `node_modules/${packageName}/`
            : `node_modules/.pnpm/${shortFolder}/node_modules/${packageName}/`
        );
      }
    }

    return {
      ...stats,
      modules: stats.modules.map((module) => ({
        ...module,
        name: module.name.replace(
          storePackage,
          (path, folder: string) => shortPaths.get(folder) ?? path
        )
      }))
    };
  }

  /**
   * Reads a JSON file and checks its shape.
   *
   * @param path File to read.
   * @param isExpected Type guard for the parsed value.
   */
  #readJson<TValue>(path: string, isExpected: (value: unknown) => value is TValue): TValue {
    const value: unknown = JSON.parse(readFileSync(path, 'utf-8'));
    if (!isExpected(value)) throw new Error(`Unexpected contents in ${path}`);
    return value;
  }
}

const svelteKitBuildStatsService = new SvelteKitBuildStatsService();
export default svelteKitBuildStatsService;
