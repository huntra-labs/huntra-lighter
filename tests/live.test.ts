// Reads the live Lighter API. Skipped unless HUNTRA_LIVE=1. Run: npm run test:live
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../src/load.ts";
import { market } from "../src/markets.ts";

const live = { skip: !process.env.HUNTRA_LIVE };

// The data hash that dapp.huntra.app/api/proof gave for BTC with to = 2026-12-17 00:00 UTC.
test("BTC data to 2026-12-17 has the same hash as the Huntra studio", live, async () => {
  const d = await load(await market("BTC"), 1797465600);
  assert.equal(d.hash, "0x508b8badfbaae756fa0859a80908efc3e72149869c90bf63aace765b9984a378");
});
