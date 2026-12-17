import assert from "node:assert/strict";
import { test } from "node:test";
import { dataHash } from "../src/hash.ts";
import { lastHour, load, START } from "../src/load.ts";
import { markets } from "../src/markets.ts";
import { fakeFetch } from "./fake.ts";

const to = START + 1200 * 3600;

test("load reads all pages and joins funding to the bar of its hour", async () => {
  const seen: string[] = [], fetch = fakeFetch(seen), [btc] = await markets({ fetch });
  const parts: number[] = [];
  const d = await load(btc, to, { fetch, onPart: (x) => parts.push(x) });
  assert.equal(d.bars.length, 1200);
  assert.equal(d.from, START);
  assert.equal(d.bars[0].t, START);
  assert.equal(d.bars.at(-1)!.t, to - 3600);
  // Funding at START + 1h is paid by longs: 0.01% as a fraction.
  assert.equal(d.bars[0].f, 0.0001);
  assert.equal(d.bars[1].f, -0.0001);
  assert.equal(d.hash, dataHash(d.bars));
  // 3 candle pages of 500 hours and 2 funding pages of 740 hours, plus the market list.
  assert.equal(seen.filter((u) => u.includes("candles")).length, 3);
  assert.equal(seen.filter((u) => u.includes("fundings")).length, 2);
  assert.equal(parts.at(-1), 1);
});

test("load refuses less than 500 hours", async () => {
  const fetch = fakeFetch(), [btc] = await markets({ fetch });
  await assert.rejects(load(btc, START + 100 * 3600, { fetch }), /100 hours of data/);
});

test("load refuses a to that is not a full hour", async () => {
  const fetch = fakeFetch(), [btc] = await markets({ fetch });
  await assert.rejects(load(btc, to + 1, { fetch }), /full hour/);
});

test("lastHour rounds down to the hour", () => {
  assert.equal(lastHour(Date.UTC(2026, 11, 17, 10, 59) ), Date.UTC(2026, 11, 17, 10) / 1000);
});
