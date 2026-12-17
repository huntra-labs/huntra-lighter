# huntra-lighter

Read Lighter market data on Robinhood Chain: hourly candles, hourly funding and the list of markets.
The data hash is the same as in the [Huntra backtest studio](https://dapp.huntra.app). The same `to` gives the same hash, so anyone can check that a report used the same data.

No API key is necessary. No dependencies.

## Install

```sh
npm install github:huntra-labs/huntra-lighter#v0.1.0
```

Node.js 22 or later.

## Quickstart

```sh
npx huntra-lighter markets
npx huntra-lighter candles BTC --hours 4 --to 1797465600 > btc-4h.csv
npx huntra-lighter candles BTC --to 1797465600 --json > btc.json
```

`candles` writes the summary and the data hash to stderr:

```
BTC: 4156 hourly bars from 2026-06-26T20:00:00.000Z to 2026-12-17T00:00:00.000Z. Data hash 0x508b8badfbaae756fa0859a80908efc3e72149869c90bf63aace765b9984a378.
```

This is the same data hash that `POST https://dapp.huntra.app/api/proof` gives for BTC with `"to": 1797465600`.

From code:

```js
import { diskCache, load, market } from "huntra-lighter";

const cache = diskCache();
const btc = await market("BTC", { cache });
const data = await load(btc, 1797465600, { cache });
console.log(data.bars.length, data.hash);
```

## CLI

```
huntra-lighter markets [--json]
huntra-lighter candles <SYMBOL> [--hours 1|4] [--to <unix>] [--json] [--cache-dir <dir>] [--no-cache]
```

| Command | Output |
|---|---|
| `markets` | Active markets by 24h volume: price, taker fee in bps, maintenance margin, maximum leverage. |
| `candles` | CSV with `time,t,open,high,low,close,funding`. `--hours 4` joins hourly bars into 4h bars. |
| `candles --json` | The hourly data object with its hash. `huntra-backtest` reads this file. |

`--to` is the end of the data, a full hour in unix seconds. Default: the last full hour.
Exit codes: 0 done, 1 error, 2 usage error.

## API

| Export | Use |
|---|---|
| `markets(options)` | Active markets with `feeBps`, `maintenance` and `maxLeverage`. |
| `market(symbol, options)` | One active market. Throws for an unknown symbol. |
| `load(market, to, options)` | Hourly bars from 2026-06-26 to `to`, with funding and the data hash. |
| `resample(bars, hours)` | Joins hourly bars into bars of `hours` hours. Funding adds up. |
| `dataHash(bars)` | SHA-256 of the JSON of `[t, o, h, l, c, f]` rows, as in the studio. |
| `diskCache(dir)` | Keeps finished pages as JSON files. Default folder: `~/.cache/huntra-lighter`. |
| `toCsv(bars)` | Bars as CSV. |
| `lastHour()`, `START`, `LIGHTER` | The last full hour, the first day of data, the API base URL. |

`options` can hold `fetch`, `cache`, `base` and `wait`. For `load` it can also hold `onPart` and `parallel`.

## How the data is read

- Candles come from `/candles` in pages of 500 hours. Funding comes from `/fundings` in pages of 740 hours.
- The funding row at the end of an hour belongs to the bar of that hour. `f` is the fraction that longs paid. A negative `f` means that shorts paid.
- Only finished pages go into the cache. The last page can change, so the client reads it again each time.

## Limits

- The data is hourly. A backtest on it does not see moves inside the hour.
- Lighter permits a small number of requests for each minute. On a 429 reply the client waits and tries again, up to 6 times. Use the cache to make fewer requests.
- Price data on Lighter for Robinhood Chain starts on 2026-06-26. A market needs 500 hours of data or more.
- Past data does not promise future results.

## Tests

```sh
npm test            # offline, with a fake API
npm run test:live   # reads the live Lighter API
```

## License

Apache-2.0
