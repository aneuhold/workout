import { mkdirSync } from 'fs';
import { PROJECT_ROOT } from '../../constants/projectRoot.ts';
import scriptCLIService from '../../services/ScriptCLI.service.ts';
import { BUNDLE_ANALYSIS_CONSTANTS } from './bundleAnalysisConstants.ts';
import bundleComparisonReportService from './BundleComparisonReport.service.ts';
import svelteKitBuildStatsService from './SvelteKitBuildStats.service.ts';

const labelArg = process.argv.find((a) => a.startsWith('--label='))?.split('=')[1];
const isCompare = process.argv.includes('--compare');
const { labelDir, statsFileName, tempDir } = BUNDLE_ANALYSIS_CONSTANTS;

if (isCompare) {
  const base = labelDir('main');
  const head = labelDir('pr');
  // bundle-stats treats the first file as the current build and the rest as baselines.
  scriptCLIService.run(
    `pnpm exec bundle-stats --no-compare --html --out-dir ${tempDir} ${head}/${statsFileName} ${base}/${statsFileName}`,
    PROJECT_ROOT
  );
  bundleComparisonReportService.writeReport(base, head);
} else if (labelArg) {
  mkdirSync(labelDir(labelArg), { recursive: true });
  svelteKitBuildStatsService.recordBuild(labelDir(labelArg));
} else {
  console.error(
    'Pass --label=main or --label=pr to record the current build, or --compare to write the report.'
  );
  process.exit(1);
}
