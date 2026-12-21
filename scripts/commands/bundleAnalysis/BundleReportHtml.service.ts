import type {
  BundleAnalysisLoadSize,
  BundleAnalysisPageComparison,
  BundleAnalysisSizeChange
} from './types.ts';

/**
 * Renders the bundle size report as one HTML page: a summary of the app
 * shell, a table of every page's first load, and the bundle-stats report.
 */
class BundleReportHtmlService {
  static readonly #pageCss = `
  :root {
    color-scheme: light dark;
    --bg: light-dark(#ffffff, #19191c); --fg: light-dark(#1f2328, #e6e6e8); --muted: light-dark(#59636e, #a7a7aa);
    --border: light-dark(#d1d9e0, #36363c); --panel: light-dark(#f6f8fa, #232327);
    --grew: light-dark(#c92a35, #e7878e); --shrank: light-dark(#2b9426, #92d28f);
  }
  body { margin: 0; padding: 24px; background: var(--bg); color: var(--fg); font: 14px/1.45 system-ui, sans-serif; }
  main { max-width: 1280px; margin: 0 auto; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 17px; margin: 28px 0 8px; }
  p { margin: 4px 0 12px; color: var(--muted); }
  code { font: 12px ui-monospace, Menlo, monospace; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
  .card { background: var(--panel); border: 1px solid var(--border); border-radius: 6px; padding: 10px 12px; }
  .card .label { color: var(--muted); font-size: 12px; }
  .card .value { font-size: 20px; font-weight: 600; }
  .pages { font-size: 13px; }
  .pages > * { border-bottom: 1px solid var(--border); }
  .row { display: grid; grid-template-columns: minmax(0, 1fr) repeat(4, 8rem) 7rem; gap: 8px; padding: 6px 8px; }
  .row.head { color: var(--muted); font-weight: 600; }
  summary.row { cursor: pointer; }
  summary.row:hover { background: var(--panel); }
  summary.row::-webkit-details-marker { display: none; }
  .row .page { display: list-item; list-style: disclosure-closed inside; }
  .row .page::marker { font-size: 14px; }
  div.row .page::marker { color: transparent; }
  details[open] > summary.row .page { list-style-type: disclosure-open; }
  .changes { padding: 0 8px 10px calc(8px + 1.2em); }
  .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .brotli { display: block; }
  .brotli::before { content: 'brotli: '; color: var(--muted); }
  .grew { color: var(--grew); font-weight: 600; } .shrank { color: var(--shrank); font-weight: 600; } .same { color: var(--muted); }
  details ul { margin: 6px 0 0; padding-left: 18px; }
  .shell-changes { margin-top: 10px; }
  iframe { display: block; width: 100%; height: 90vh; min-height: 900px; margin-top: 12px; border: 1px solid var(--border); border-radius: 6px; box-sizing: border-box; }
  `;

  /**
   * Overrides variables bundle-stats defines on `:root` and `body`: its
   * content width, so the treemap uses the full width of the window, and its
   * colors when the reader prefers a dark color scheme. bundle-stats has no
   * dark theme of its own, and every color in its UI comes from these variables.
   */
  static readonly #bundleStatsCss = `
  :root body { --max-width: none; }
  @media (prefers-color-scheme: dark) {
    :root {
      color-scheme: dark;
      --color-light: var(--color-gray-900);
      --color-dark: var(--color-gray-25);
      --color-gray-50: var(--color-gray-800);
      --color-red-dark: var(--color-red-300);
      --color-blue-dark: var(--color-blue-300);
      --color-green-dark: var(--color-green-300);
      --color-yellow-dark: var(--color-yellow-300);
      --color-red-25: color-mix(in srgb, var(--color-red-500) 12%, var(--color-gray-900));
      --color-red-50: color-mix(in srgb, var(--color-red-500) 20%, var(--color-gray-900));
      --color-red-100: color-mix(in srgb, var(--color-red-500) 35%, var(--color-gray-900));
      --color-red-200: color-mix(in srgb, var(--color-red-500) 45%, var(--color-gray-900));
      --color-blue-25: color-mix(in srgb, var(--color-blue-500) 12%, var(--color-gray-900));
      --color-blue-50: color-mix(in srgb, var(--color-blue-500) 20%, var(--color-gray-900));
      --color-blue-100: color-mix(in srgb, var(--color-blue-500) 35%, var(--color-gray-900));
      --color-blue-200: color-mix(in srgb, var(--color-blue-500) 45%, var(--color-gray-900));
      --color-green-25: color-mix(in srgb, var(--color-green-500) 12%, var(--color-gray-900));
      --color-green-50: color-mix(in srgb, var(--color-green-500) 20%, var(--color-gray-900));
      --color-green-100: color-mix(in srgb, var(--color-green-500) 35%, var(--color-gray-900));
      --color-green-200: color-mix(in srgb, var(--color-green-500) 45%, var(--color-gray-900));
      --color-yellow-25: color-mix(in srgb, var(--color-yellow-500) 12%, var(--color-gray-900));
      --color-yellow-50: color-mix(in srgb, var(--color-yellow-500) 20%, var(--color-gray-900));
      --color-yellow-100: color-mix(in srgb, var(--color-yellow-500) 35%, var(--color-gray-900));
      --color-yellow-200: color-mix(in srgb, var(--color-yellow-500) 45%, var(--color-gray-900));
    }
    body {
      --color-background: var(--color-gray-900);
      --color-text-ultra-light: var(--color-gray-300);
      --color-text-light: var(--color-gray-200);
      --color-text: var(--color-gray-100);
      --color-text-dark: var(--color-gray-100);
      --color-text-ultra-dark: var(--color-gray-25);
      --color-heading: var(--color-gray-25);
      --color-accent-light: var(--color-blue-300);
      --color-accent: var(--color-blue-400);
      --color-accent-dark: var(--color-blue-300);
      --color-highlight: var(--color-gray-800);
      --color-outline: var(--color-gray-700);
      --color-outline-dark: var(--color-gray-500);
      --color-backdrop: rgb(0 0 0 / 30%);
      --color-shadow: rgb(0 0 0 / 50%);
    }
  }`;

  /**
   * Renders the full report page.
   *
   * @param report Report contents.
   * @param report.appShell Files every page loads, in both builds.
   * @param report.pages Every page's first load in both builds.
   * @param report.bundleStatsHtml Report written by the bundle-stats CLI.
   */
  page(report: {
    appShell: BundleAnalysisPageComparison;
    pages: BundleAnalysisPageComparison[];
    bundleStatsHtml: string;
  }): string {
    const { appShell, pages } = report;
    const shellChanges = this.#changes(appShell);
    const changedPages = pages.filter(
      (page) => page.sourceChanges.length + page.importChanges.length > 0
    ).length;
    const bundleStats = report.bundleStatsHtml.replace(
      '</head>',
      () => `<style>${BundleReportHtmlService.#bundleStatsCss}</style></head>`
    );
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bundle size report</title>
<style>${BundleReportHtmlService.#pageCss}</style>
</head>
<body><main>
<h1>Bundle size report</h1>
<p>Sizes match the bundle-stats report at the bottom. Brotli sizes estimate what the site sends over the wire: each JS and CSS file compressed with brotli, as Netlify serves it. A page's first load is the JS and CSS in the <code>modulepreload</code> and <code>stylesheet</code> links of its prerendered HTML. Code loaded later with <code>import()</code> isn't counted.</p>
<div class="cards">
${this.#card('App shell JS', appShell, 'js')}
${this.#card('App shell CSS', appShell, 'css')}
<div class="card"><div class="label">Pages whose first load changed</div><div class="value">${changedPages} of ${pages.length}</div></div>
</div>
<div class="shell-changes"><strong>What changed in the app shell:</strong> ${shellChanges ? `<details><summary>${this.#fileCount(appShell.sourceChanges.length)}</summary>${shellChanges}</details>` : '<span class="same">nothing</span>'}</div>
<h2>First load per page</h2>
<p>The app shell above is loaded by every page below, so everything below includes that.</p>
<p>Keep in mind that all the below are for first load. They may load more after the page loads if async is used.</p>
${this.#pagesTable(pages)}
<h2>Whole bundle (bundle-stats)</h2>
<p>"Initial" in this report means the app shell. Sizes here are uncompressed.</p>
</main>
<iframe title="bundle-stats report" srcdoc="${this.#escape(bundleStats)}"></iframe>
</body>
</html>
`;
  }

  /**
   * Renders the size of one file type with its change, then the same after
   * brotli compression.
   *
   * @param label Card heading.
   * @param files Files compared across the two builds.
   * @param type File type to show.
   */
  #card(
    label: string,
    files: BundleAnalysisPageComparison,
    type: keyof BundleAnalysisLoadSize
  ): string {
    const { base, head, brotli } = files;
    return `<div class="card"><div class="label">${label}</div><div class="value">${this.#bytes(head?.[type])}</div><div>was ${this.#bytes(base?.[type])} · ${this.#delta(base?.[type], head?.[type])}</div><div class="brotli">${this.#bytes(brotli.head?.[type])} · ${this.#delta(brotli.base?.[type], brotli.head?.[type])}</div></div>`;
  }

  /**
   * Renders the per-page table. Clicking a row with changes expands its
   * changed files below the row.
   *
   * @param pages Every page's first load in both builds.
   */
  #pagesTable(pages: BundleAnalysisPageComparison[]): string {
    return `<div class="pages">
<div class="row head"><span>Page</span><span class="num">JS</span><span class="num">CSS</span><span class="num">Total</span><span class="num">Change</span><span class="num">Changed files</span></div>
${pages.map((page) => this.#row(page)).join('\n')}
</div>`;
  }

  /**
   * Renders one table row, as a dropdown when the page's files changed.
   *
   * @param page Loaded files in both builds.
   */
  #row(page: BundleAnalysisPageComparison): string {
    const { base, head, brotli } = page;
    const total = (size?: BundleAnalysisLoadSize) => size && size.js + size.css;
    const cell = (size: string, brotliSize: string) =>
      `<span class="num">${size}<span class="brotli">${brotliSize}</span></span>`;
    const cells = `<span class="page"><code>${this.#escape(page.page)}</code></span>
${cell(this.#bytes(head?.js), this.#bytes(brotli.head?.js))}
${cell(this.#bytes(head?.css), this.#bytes(brotli.head?.css))}
${cell(this.#bytes(total(head)), this.#bytes(total(brotli.head)))}
${cell(this.#delta(total(base), total(head)), this.#delta(total(brotli.base), total(brotli.head)))}
<span class="num">${this.#fileCount(page.sourceChanges.length)}</span>`;
    const changes = this.#changes(page);
    return changes
      ? `<details><summary class="row">${cells}</summary><div class="changes">${changes}</div></details>`
      : `<div class="row">${cells}</div>`;
  }

  /**
   * Renders the output files whose source code changed, then one line with
   * the total change of the files where only minified import names changed.
   * Together they add up to the change of the files compared. Returns
   * `undefined` when no file changed.
   *
   * @param page One set of files in both builds, such as a page's first load.
   */
  #changes(page: BundleAnalysisPageComparison): string | undefined {
    const { sourceChanges, importChanges } = page;
    if (sourceChanges.length + importChanges.length === 0) return undefined;
    const sum = (side: 'base' | 'head') =>
      importChanges.reduce((total, change) => total + (change[side] ?? 0), 0);
    const imports =
      importChanges.length === 0
        ? ''
        : `<div class="same">Renamed imports in ${this.#fileCount(importChanges.length)} with no source change: ${this.#delta(sum('base'), sum('head'))}</div>`;
    return `${this.#changeList(sourceChanges)}${imports}`;
  }

  /**
   * Renders a number of files, such as `1 file` or `3 files`.
   *
   * @param count Number of files.
   */
  #fileCount(count: number): string {
    return `${count} ${count === 1 ? 'file' : 'files'}`;
  }

  /**
   * Renders a list of size changes.
   *
   * @param changes Changes, largest first.
   */
  #changeList(changes: BundleAnalysisSizeChange[]): string {
    if (changes.length === 0) return '';
    const items = changes.map(
      (change) =>
        `<li><code>${this.#escape(change.name)}</code> ${this.#delta(change.base, change.head)}</li>`
    );
    return `<ul>${items.join('')}</ul>`;
  }

  /**
   * Renders a size change such as `+1.24 KiB`, colored by direction.
   *
   * @param base Size in the base build, if it exists there.
   * @param head Size in the head build, if it exists there.
   */
  #delta(base: number | undefined, head: number | undefined): string {
    if (base === undefined && head === undefined) return '';
    const diff = (head ?? 0) - (base ?? 0);
    const note = base === undefined ? ' (new)' : head === undefined ? ' (removed)' : '';
    if (diff === 0) return `<span class="same">no change${note}</span>`;
    const sign = diff > 0 ? '+' : '−';
    return `<span class="${diff > 0 ? 'grew' : 'shrank'}">${sign}${this.#bytes(Math.abs(diff))}${note}</span>`;
  }

  /**
   * Formats a byte count in binary units (1 KiB = 1024 bytes), as bundle-stats does.
   *
   * @param size Byte count, or `undefined` when the item doesn't exist.
   */
  #bytes(size: number | undefined): string {
    if (size === undefined) return '—';
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KiB`;
    return `${(size / 1024 / 1024).toFixed(2)} MiB`;
  }

  /**
   * Escapes text for use in HTML content and attribute values.
   *
   * @param text Raw text.
   */
  #escape(text: string): string {
    return text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }
}

const bundleReportHtmlService = new BundleReportHtmlService();
export default bundleReportHtmlService;
