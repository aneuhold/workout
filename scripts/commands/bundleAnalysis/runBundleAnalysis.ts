import { mkdirSync } from 'fs';
import { PROJECT_ROOT } from '../../constants/projectRoot.js';
import scriptCLIService from '../../services/ScriptCLI.service.js';
import { BUNDLE_ANALYSIS_CONSTANTS } from './bundleAnalysisConstants.js';
import bundleComparisonReportService from './BundleComparisonReport.service.js';
import svelteKitBuildStatsService from './SvelteKitBuildStats.service.js';

const labelArg = process.argv.find((a) => a.startsWith('--label='))?.split('=')[1];
const isCompare = process.argv.includes('--compare');
const { labelDir, statsFileName, tempDir } = BUNDLE_ANALYSIS_CONSTANTS;

if (isCompare) {
  const base = labelDir('before');
  const head = labelDir('after');
  // bundle-stats treats the first file as the current build and the rest as baselines.
  scriptCLIService.run(
    `pnpm exec bundle-stats --no-compare --html --out-dir ${tempDir} ${head}/${statsFileName} ${base}/${statsFileName}`,
    PROJECT_ROOT
  );
  bundleComparisonReportService.writeReport(base, head);
} else if (labelArg) {
  scriptCLIService.run(
    'pnpm exec vite build -c scripts/commands/bundleAnalysis/vite.bundleAnalysis.config.ts',
    PROJECT_ROOT
  );
  mkdirSync(labelDir(labelArg), { recursive: true });
  svelteKitBuildStatsService.recordBuild(labelDir(labelArg));
} else {
  console.error(
    'Pass --label=<name> to analyze the current build, or --compare to build the report.'
  );
  process.exit(1);
}
