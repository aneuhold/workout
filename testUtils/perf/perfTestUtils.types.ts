import type { Protocol } from 'devtools-protocol';

/**
 * Network and CPU throttling applied to a page for one perf mode.
 */
export type PerfThrottlingProfile = {
  /**
   * Inputs to CDP `Network.emulateNetworkConditions`. Throughput is bytes/sec
   * (the `Kbps * 1024 / 8` shape converts from Kbps for readability).
   */
  network: Protocol.Network.EmulateNetworkConditionsRequest;
  /** CPU slowdown factor passed to CDP `Emulation.setCPUThrottlingRate`. */
  cpuRate: Protocol.Emulation.SetCPUThrottlingRateRequest['rate'];
};
