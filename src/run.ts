import { parseArgs } from "node:util";
import { diskCache } from "./cache.ts";
import type { Options } from "./client.ts";
import { toCsv } from "./csv.ts";
import { lastHour, load } from "./load.ts";
import { market, markets } from "./markets.ts";
import { resample } from "./resample.ts";

export const HELP = `huntra-lighter: read Lighter market data on Robinhood Chain.

Usage:
  huntra-lighter markets [--json]
  huntra-lighter candles <SYMBOL> [--hours 1|4] [--to <unix>] [--json] [--cache-dir <dir>] [--no-cache]

candles writes CSV of the bars. --hours 4 joins hourly bars into 4h bars.
candles --json writes the hourly data with its hash, for huntra-backtest.
--to is the end, a full hour in unix seconds. Default: the last full hour.
Finished pages stay in ~/.cache/huntra-lighter. --no-cache reads all pages again.`;

export type Io = { out: (s: string) => void; err: (s: string) => void; fetch?: typeof fetch };

/** Runs the CLI. Returns the exit code: 0 done, 1 error, 2 usage error. */
export async function main(argv: string[], io: Io): Promise<number> {
  let a;
  try {
    a = parseArgs({ args: argv, allowPositionals: true, options: {
      json: { type: "boolean" }, hours: { type: "string", default: "1" }, to: { type: "string" },
      "cache-dir": { type: "string" }, "no-cache": { type: "boolean" }, help: { type: "boolean", short: "h" },
    } });
  } catch (e) { io.err(`${(e as Error).message}\n\n${HELP}`); return 2; }
  const [cmd, symbol] = a.positionals, v = a.values;
  if (v.help || !cmd) { io.out(HELP); return cmd || v.help ? 0 : 2; }
  const o: Options = { fetch: io.fetch, cache: v["no-cache"] ? undefined : diskCache(v["cache-dir"]) };
  try {
    if (cmd === "markets") {
      const list = await markets(o);
      if (v.json) { io.out(JSON.stringify(list, null, 2)); return 0; }
      io.out(["symbol      price  fee bps  maintenance  max leverage", ...list.map((m) =>
        `${m.symbol.padEnd(8)}${String(m.price).padStart(10)}${m.feeBps.toFixed(2).padStart(9)}${`${(m.maintenance * 100).toFixed(2)}%`.padStart(13)}${`${m.maxLeverage}x`.padStart(14)}`)].join("\n"));
      return 0;
    }
    if (cmd === "candles") {
      if (!symbol) { io.err(`Give a symbol, for example BTC.\n\n${HELP}`); return 2; }
      const hours = Number(v.hours), to = v.to === undefined ? lastHour() : Number(v.to);
      if (hours !== 1 && hours !== 4) { io.err("--hours must be 1 or 4."); return 2; }
      const d = await load(await market(symbol, o), to, o);
      io.err(`${d.market.symbol}: ${d.bars.length} hourly bars from ${new Date(d.from * 1000).toISOString()} to ${new Date(d.to * 1000).toISOString()}. Data hash ${d.hash}.`);
      io.out(v.json ? JSON.stringify(d) : toCsv(resample(d.bars, hours)).trimEnd());
      return 0;
    }
    io.err(`Unknown command ${cmd}.\n\n${HELP}`);
    return 2;
  } catch (e) { io.err((e as Error).message); return 1; }
}
