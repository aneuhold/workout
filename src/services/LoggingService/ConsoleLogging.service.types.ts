/**
 * Per-tag console styling. Node terminals take ANSI escape codes, browser consoles take
 * CSS applied through `%c` substitutions.
 */
export type ConsoleLogFormat =
  | { kind: 'node-ansi'; prefix: string; suffix: string }
  | { kind: 'browser-css'; label: string; labelStyle: string; resetStyle: string };
