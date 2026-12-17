import assert from "node:assert/strict";
import { test } from "node:test";
import { market, markets } from "../src/markets.ts";
import { fakeFetch } from "./fake.ts";

test("markets lists active markets by volume with fee, margin and leverage", async () => {
  const list = await markets({ fetch: fakeFetch() });
  assert.deepEqual(list.map((m) => m.symbol), ["BTC", "ETH"]);
  assert.equal(list[0].feeBps, 2);
  assert.equal(list[0].maintenance, 0.03);
  assert.equal(list[0].maxLeverage, 20);
  assert.equal(list[0].oi, 900000);
});

test("market finds a symbol in any case and refuses an unknown one", async () => {
  assert.equal((await market("eth", { fetch: fakeFetch() })).id, 0);
  await assert.rejects(market("OLD", { fetch: fakeFetch() }), /no active market OLD/);
});
