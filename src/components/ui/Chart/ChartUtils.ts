// This file comes directly from svelte-shadcn

import type { Tooltip } from 'layerchart';
import { type Component, getContext, setContext } from 'svelte';

export enum ChartTheme {
  Light = 'Light',
  Dark = 'Dark'
}

export const CHART_THEME_SELECTORS: Record<ChartTheme, string> = {
  [ChartTheme.Light]: '',
  [ChartTheme.Dark]: '.dark'
};

export type ChartConfig = {
  [k in string]: {
    label?: string;
    icon?: Component;
  } & ({ color?: string; theme?: never } | { color?: never; theme: Record<ChartTheme, string> });
};

export type TooltipPayload = Tooltip.TooltipSeries;

function isRecord(value: unknown): value is { [key: string]: unknown } {
  return typeof value === 'object' && value !== null;
}

function getStringProp(obj: unknown, key: string): string | undefined {
  if (!isRecord(obj)) return undefined;
  const value = obj[key];
  return typeof value === 'string' ? value : undefined;
}

// Helper to extract item config from a payload.
export function getPayloadConfigFromPayload(
  config: ChartConfig,
  payload: TooltipPayload,
  key: string,
  data?: unknown
) {
  let configLabelKey: string = key;

  if (payload.key === key) {
    configLabelKey = payload.key;
  } else if (payload.label === key) {
    configLabelKey = payload.label;
  } else {
    const nested =
      getStringProp(payload, key) ?? getStringProp(payload.config, key) ?? getStringProp(data, key);
    if (nested !== undefined) {
      configLabelKey = nested;
    }
  }

  return configLabelKey in config ? config[configLabelKey] : config[key];
}

type ChartContextValue = {
  config: ChartConfig;
};

const chartContextKey = Symbol('chart-context');

export function setChartContext(value: ChartContextValue) {
  return setContext(chartContextKey, value);
}

export function useChart() {
  return getContext<ChartContextValue>(chartContextKey);
}
