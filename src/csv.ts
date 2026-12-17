import type { Bar } from "./types.ts";

/** Bars as CSV with a header row: time (ISO), t (unix seconds), open, high, low, close, funding. */
export function toCsv(bars: Bar[]): string {
  const rows = bars.map((b) => [new Date(b.t * 1000).toISOString(), b.t, b.o, b.h, b.l, b.c, b.f].join(","));
  return ["time,t,open,high,low,close,funding", ...rows].join("\n") + "\n";
}
