import assert from "node:assert/strict";
import { test } from "node:test";
import { START } from "../src/load.ts";
import { main } from "../src/run.ts";
import { fakeFetch } from "./fake.ts";

const io = () => { const out: string[] = [], err: string[] = []; return { out, err, io: { out: (s: string) => out.push(s), err: (s: string) => err.push(s), fetch: fakeFetch() } }; };
const to = String(START + 1200 * 3600);

test("markets prints a table", async () => {
  const x = io();
  assert.equal(await main(["markets", "--no-cache"], x.io), 0);
  assert.match(x.out[0], /^symbol/);
  assert.match(x.out[0], /BTC .* 2\.00 .* 3\.00% .* 20x/);
});

test("candles --hours 4 prints CSV of 4h bars", async () => {
  const x = io();
  assert.equal(await main(["candles", "BTC", "--hours", "4", "--to", to, "--no-cache"], x.io), 0);
  assert.equal(x.out[0].split("\n").length, 301);
  assert.match(x.err[0], /1200 hourly bars/);
});

test("candles --json prints the data with its hash", async () => {
  const x = io();
  assert.equal(await main(["candles", "btc", "--to", to, "--json", "--no-cache"], x.io), 0);
  const d = JSON.parse(x.out[0]);
  assert.equal(d.bars.length, 1200);
  assert.match(d.hash, /^0x[0-9a-f]{64}$/);
});

test("usage errors exit with 2, data errors with 1", async () => {
  assert.equal(await main([], io().io), 2);
  assert.equal(await main(["candles"], io().io), 2);
  assert.equal(await main(["candles", "BTC", "--hours", "2"], io().io), 2);
  assert.equal(await main(["nope"], io().io), 2);
  assert.equal(await main(["candles", "XYZ", "--to", to, "--no-cache"], io().io), 1);
});
