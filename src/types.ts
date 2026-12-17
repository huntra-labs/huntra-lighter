/** One bar. `t` is the start in unix seconds. `f` is the funding that longs paid in this bar, as a fraction. */
export type Bar = { t: number; o: number; h: number; l: number; c: number; f: number };

/** One active Lighter market. `feeBps` is the taker fee. `maintenance` is the maintenance margin fraction. */
export type Market = { id: number; symbol: string; price: number; change: number; volume: number; oi: number; feeBps: number; maintenance: number; maxLeverage: number };

/** Hourly data of one market from `from` to `to`, with its hash. */
export type Data = { market: Market; from: number; to: number; bars: Bar[]; hash: `0x${string}` };
