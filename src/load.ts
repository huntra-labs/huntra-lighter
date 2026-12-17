import { get, type Options } from "./client.ts";
import { dataHash } from "./hash.ts";
import type { Bar, Data, Market } from "./types.ts";

/** 2026-06-26 00:00 UTC, the first day of price data on Lighter for Robinhood Chain. */
export const START = 1782432000;
const HOUR = 3600; // one reply holds 500 candles or 750 funding rows, or less

/** The start of the last complete hour, in unix seconds. */
export const lastHour = (now = Date.now()) => Math.floor(now / 1000 / HOUR) * HOUR;

export type LoadOptions = Options & {
  /** Called after each page with the part that is done, from 0 to 1. */
  onPart?: (done: number) => void;
  /** Requests at the same time. Default 4. */
  parallel?: number;
};

/**
 * Reads every hourly candle and funding row of one market from {@link START} to `to`.
 * The pages and the hash are the same as in the Huntra studio, so the same `to` gives the same hash.
 */
export async function load(market: Market, to: number, o: LoadOptions = {}): Promise<Data> {
  if (!Number.isInteger(to) || to % HOUR || to <= START) throw new Error("to must be a full hour in unix seconds, after 2026-06-26.");
  const prices = new Map<number, number[]>(), funding = new Map<number, number>(), jobs: (() => Promise<void>)[] = [];
  const pages = (hours: number, read: (a: number, b: number, finished: boolean) => Promise<void>) => {
    for (let a = START; a < to; a += hours * HOUR) { const end = a + hours * HOUR; jobs.push(() => read(a, Math.min(end, to), end < to - HOUR)); }
  };
  pages(500, async (a, b, finished) => {
    const r = await get<{ c?: { t: number; o: number; h: number; l: number; c: number }[] }>(`candles?market_id=${market.id}&resolution=1h&start_timestamp=${a * 1000}&end_timestamp=${b * 1000 - 1}&count_back=0`, finished, o);
    for (const x of r.c ?? []) if (x.t / 1000 >= a && x.t / 1000 < b) prices.set(x.t / 1000, [x.o, x.h, x.l, x.c]);
  });
  pages(740, async (a, b, finished) => {
    const r = await get<{ fundings?: { timestamp: number; rate: string; direction: string }[] }>(`fundings?market_id=${market.id}&resolution=1h&start_timestamp=${a + 1}&end_timestamp=${b}&count_back=0`, finished, o);
    for (const x of r.fundings ?? []) if (x.timestamp > a && x.timestamp <= b) funding.set(x.timestamp, (Number(x.rate) / 100) * (x.direction === "long" ? 1 : -1));
  });
  let next = 0, done = 0;
  const worker = async () => { while (next < jobs.length) { await jobs[next++](); o.onPart?.(++done / jobs.length); } };
  await Promise.all(Array.from({ length: o.parallel ?? 4 }, worker));
  // The funding row at the end of an hour belongs to the bar of that hour.
  const bars: Bar[] = [...prices].sort((x, y) => x[0] - y[0]).map(([t, [o, h, l, c]]) => ({ t, o, h, l, c, f: funding.get(t + HOUR) ?? 0 }));
  if (bars.length < 500) throw new Error(`${market.symbol} has ${bars.length} hours of data. A backtest needs 500 hours or more.`);
  return { market, from: bars[0].t, to, bars, hash: dataHash(bars) };
}
