import { readFileSync, writeFileSync } from 'fs';
import { posix } from 'path';
import type { WebpackStatsFiltered } from 'rollup-plugin-webpack-stats/transform';
import { BUNDLE_ANALYSIS_CONSTANTS } from './bundleAnalysisConstants.js';
import bundleReportHtmlService from './BundleReportHtml.service.js';
import svelteKitBuildStatsService from './SvelteKitBuildStats.service.js';
import type {
  BundleAnalysisBuild,
  BundleAnalysisLoadSize,
  BundleAnalysisPageComparison,
  BundleAnalysisSizeChange
} from './types.js';

/**
 * Compares the base and head builds per prerendered page and writes the
 * bundle size report: the app shell, every page's first load, and the
 * bundle-stats report for the whole bundle. Sizes match bundle-stats' asset
 * sizes.
 */
class BundleComparisonReportService {
  /** Matches the content hash in a CSS file name, such as `.BVuTUaPt` in `0.BVuTUaPt.css`. */
  static readonly #cssHash = /\.[\w-]{8}(?=\.css$)/;

  /**
   * Writes the report to the comparison report path.
   *
   * the bundle-stats CLI has already written its report for the same two builds.
   *
   * @param baseDir Folder holding the base build's analysis outputs.
   * @param headDir Folder holding the head build's analysis outputs.
   */
  writeReport(baseDir: string, headDir: string): void {
    const { bundleStatsHtmlPath, comparisonReportPath } = BUNDLE_ANALYSIS_CONSTANTS;
    const base = svelteKitBuildStatsService.readBuild(baseDir);
    const head = svelteKitBuildStatsService.readBuild(headDir);
    const html = bundleReportHtmlService.page({
      appShell: this.#comparePage(
        'App shell',
        base,
        base.snapshot.appShell,
        head,
        head.snapshot.appShell
      ),
      pages: this.#comparePages(base, head),
      bundleStatsHtml: readFileSync(bundleStatsHtmlPath, 'utf-8')
    });
    writeFileSync(comparisonReportPath, html);
    console.log(`Wrote ${comparisonReportPath}`);
  }

  /**
   * Pairs every page across the two builds, largest change in first-load size
   * first. A page that loads only the app shell in both builds, such as the
   * SPA fallback page, is left out, since the app shell is reported on its own.
   *
   * @param base Base build.
   * @param head Head build.
   */
  #comparePages(
    base: BundleAnalysisBuild,
    head: BundleAnalysisBuild
  ): BundleAnalysisPageComparison[] {
    const baseFiles = new Map(base.snapshot.pages.map(({ page, files }) => [page, files]));
    const headFiles = new Map(head.snapshot.pages.map(({ page, files }) => [page, files]));
    const isAppShell = (build: BundleAnalysisBuild, files?: string[]) =>
      files !== undefined &&
      files.length === build.snapshot.appShell.length &&
      build.snapshot.appShell.every((file) => files.includes(file));
    const total = (size?: BundleAnalysisLoadSize) => (size ? size.js + size.css : 0);
    return [...new Set([...baseFiles.keys(), ...headFiles.keys()])]
      .filter(
        (page) => !isAppShell(base, baseFiles.get(page)) || !isAppShell(head, headFiles.get(page))
      )
      .map((page) => this.#comparePage(page, base, baseFiles.get(page), head, headFiles.get(page)))
      .sort(
        (a, b) =>
          Math.abs(total(b.head) - total(b.base)) - Math.abs(total(a.head) - total(a.base)) ||
          a.page.localeCompare(b.page)
      );
  }

  /**
   * Compares one set of files that loads together, such as a page's first load,
   * across the two builds.
   *
   * @param page Name shown in the report.
   * @param base Base build.
   * @param baseFiles Files the page loads in the base build, if the page exists there.
   * @param head Head build.
   * @param headFiles Files the page loads in the head build, if the page exists there.
   */
  #comparePage(
    page: string,
    base: BundleAnalysisBuild,
    baseFiles: string[] | undefined,
    head: BundleAnalysisBuild,
    headFiles: string[] | undefined
  ): BundleAnalysisPageComparison {
    return {
      page,
      base: baseFiles && this.#loadSize(baseFiles, (file) => this.#fileSize(base, file)),
      head: headFiles && this.#loadSize(headFiles, (file) => this.#fileSize(head, file)),
      brotli: {
        base:
          baseFiles && this.#loadSize(baseFiles, (file) => base.snapshot.brotliSizes[file] ?? 0),
        head: headFiles && this.#loadSize(headFiles, (file) => head.snapshot.brotliSizes[file] ?? 0)
      },
      ...this.#fileChanges(base, baseFiles ?? [], head, headFiles ?? [])
    };
  }

  /**
   * Adds up the size of a set of output files by type.
   *
   * @param files Output paths.
   * @param sizeOf Size of one output file.
   */
  #loadSize(files: string[], sizeOf: (file: string) => number): BundleAnalysisLoadSize {
    const sum = (extension: string) =>
      files
        .filter((file) => file.endsWith(extension))
        .reduce((total, file) => total + sizeOf(file), 0);
    return { js: sum('.js'), css: sum('.css') };
  }

  /**
   * Reads an output file's size from the corrected stats, which is its size on disk.
   *
   * @param build Build the file belongs to.
   * @param file Output path.
   */
  #fileSize(build: BundleAnalysisBuild, file: string): number {
    return build.stats.assets.find((asset) => asset.name === file)?.size ?? 0;
  }

  /**
   * Lists the output files of one page whose size differs between the builds,
   * split by whether their source code changed. File names change whenever
   * content changes, so each head file is paired by {@link #counterpartKey}. A file with
   * no match counts as added or removed, so the changes always add up to the
   * page's change.
   *
   * @param base Base build.
   * @param baseFiles Files the page loads in the base build.
   * @param head Head build.
   * @param headFiles Files the page loads in the head build.
   */
  #fileChanges(
    base: BundleAnalysisBuild,
    baseFiles: string[],
    head: BundleAnalysisBuild,
    headFiles: string[]
  ): Pick<BundleAnalysisPageComparison, 'sourceChanges' | 'importChanges'> {
    const describe = (
      build: BundleAnalysisBuild,
      files: string[],
      keyOf: (file: string, modules: { name: string }[]) => string
    ) => {
      const sizes = new Map<string, number>();
      const labels = new Map<string, string>();
      const sources = new Map<string, string>();
      const modulesByKey = new Map<string, Set<string>>();
      for (const file of files) {
        const modules = this.#chunkModules(build.stats, file);
        let key = keyOf(file, modules);
        if (sizes.has(key)) key = file;
        sizes.set(key, this.#fileSize(build, file));
        labels.set(key, this.#fileLabel(build.stats, file));
        if (modules.length > 0) {
          sources.set(key, modules.map(({ name, size }) => `${name} ${size}`).join('\n'));
          modulesByKey.set(key, new Set(modules.map(({ name }) => name)));
        }
      }
      return { sizes, labels, sources, modulesByKey };
    };
    const before = describe(base, baseFiles, (file) => this.#fileKey(file));
    const after = describe(
      head,
      headFiles,
      (file, modules) => this.#counterpartKey(modules, before.modulesByKey) ?? this.#fileKey(file)
    );
    const labels = new Map([...before.labels, ...after.labels]);
    const changes = this.#sizeChanges(before.sizes, after.sizes);
    const isImportChange = ({ name }: BundleAnalysisSizeChange) =>
      before.sources.has(name) && before.sources.get(name) === after.sources.get(name);
    const withLabel = (change: BundleAnalysisSizeChange) => ({
      ...change,
      name: labels.get(change.name) ?? change.name
    });
    return {
      sourceChanges: changes.filter((change) => !isImportChange(change)).map(withLabel),
      importChanges: changes.filter(isImportChange).map(withLabel)
    };
  }

  /**
   * Identifies an output file by its path. A CSS file drops its content hash,
   * so it keeps its name across builds.
   *
   * @param file Output path.
   */
  #fileKey(file: string): string {
    return file.endsWith('.css') ? file.replace(BundleComparisonReportService.#cssHash, '') : file;
  }

  /**
   * Finds the key of the base file whose source modules are most like a head
   * file's, scored by the share of their combined modules they have in common.
   * This pairs a file with its counterpart even when its content hash or some
   * of its modules changed.
   *
   * @param modules Source modules bundled into the head file.
   * @param modulesByKey Source modules of each base file.
   */
  #counterpartKey(
    modules: { name: string }[],
    modulesByKey: Map<string, Set<string>>
  ): string | undefined {
    let best: { key: string; score: number } | undefined;
    for (const [key, baseModules] of modulesByKey) {
      const shared = modules.filter(({ name }) => baseModules.has(name)).length;
      const score = shared / (modules.length + baseModules.size - shared);
      if (shared > 0 && (!best || score > best.score)) best = { key, score };
    }
    return best?.key;
  }

  /**
   * Lists the source modules bundled into one output file, sorted by name,
   * with their size as the bundler rendered them.
   *
   * @param stats Corrected stats of the build.
   * @param file Output path.
   */
  #chunkModules(stats: WebpackStatsFiltered, file: string): { name: string; size: number }[] {
    const chunk = stats.chunks.find((c) => c.files?.[0] === file);
    if (!chunk) return [];
    return stats.modules
      .filter((module) => module.chunks.includes(chunk.id))
      .map(({ name, size }) => ({ name, size: size ?? 0 }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Names an output file for the report, such as `nodes/4 (4.B_D8pTz3.js)`.
   *
   * @param stats Corrected stats of the build.
   * @param file Output path.
   */
  #fileLabel(stats: WebpackStatsFiltered, file: string): string {
    const chunkName = stats.chunks.find((c) => c.files?.[0] === file)?.names?.[0];
    const fileName = posix.basename(file);
    return chunkName ? `${chunkName} (${fileName})` : fileName;
  }

  /**
   * Lists the names whose size differs between two builds, largest change first.
   *
   * @param base Sizes in the base build.
   * @param head Sizes in the head build.
   */
  #sizeChanges(base: Map<string, number>, head: Map<string, number>): BundleAnalysisSizeChange[] {
    return [...new Set([...base.keys(), ...head.keys()])]
      .map((name) => ({ name, base: base.get(name), head: head.get(name) }))
      .filter((change) => change.base !== change.head)
      .sort(
        (a, b) => Math.abs((b.head ?? 0) - (b.base ?? 0)) - Math.abs((a.head ?? 0) - (a.base ?? 0))
      );
  }
}

const bundleComparisonReportService = new BundleComparisonReportService();
export default bundleComparisonReportService;
