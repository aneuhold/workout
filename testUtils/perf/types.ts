/**
 * On-disk shape for any persisted perf results file (`localBaseline.json`,
 * `pr.json`, `main.json`). The timestamp is always written so a file's age
 * is visible by reading it directly; it's ignored when not needed.
 */
export type PerfResultsFile = {
  timestamp: string;
  results: PerfAggregatedResults;
};

/**
 * Aggregated results split by throttling mode.
 */
export type PerfAggregatedResults = Record<PerfMode, PerfAggregatedMode>;

/**
 * Map of metric name → aggregated stats for one throttling mode. `Partial`
 * because metric keys vary between current and baseline runs.
 */
export type PerfAggregatedMode = Partial<Record<string, PerfAggregatedMetric>>;

/**
 * Aggregated samples + median for a single named metric across all repetitions.
 */
export type PerfAggregatedMetric = { samples: number[]; median: number };

/**
 * One repetition's metrics for a given throttling mode, persisted as a single
 * JSON file under `rawResultsDir` for the orchestrator to aggregate.
 */
export type PerfSample = {
  mode: PerfMode;
  metrics: Record<string, number>;
};

/**
 * Throttling profile applied to a perf measurement run. Both modes apply
 * throttling — `Fast` is meant to simulate a decent home connection so local
 * and CI numbers are directly comparable, while `Slow` mirrors Chrome's
 * Slow 4G + heavy-CPU preset and is the gate for regression detection.
 */
export enum PerfMode {
  Fast = 'fast',
  Slow = 'slow'
}
