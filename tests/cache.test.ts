import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { diskCache } from "../src/cache.ts";
import { load, START } from "../src/load.ts";
import { markets } from "../src/markets.ts";
import { fakeFetch } from "./fake.ts";

const tmp = () => mkdtemp(join(import.meta.dirname, ".cache-"));

test("diskCache keeps a body for each URL", async () => {
  const dir = await tmp(), c = diskCache(dir);
  assert.equal(await c.get("u"), undefined);
  await c.put("u", { code: 200, a: [1, 2] });
  assert.deepEqual(await diskCache(dir).get("u"), { code: 200, a: [1, 2] });
  assert.equal(await c.get("v"), undefined);
  await rm(dir, { recursive: true });
});

test("a second load reads finished pages from disk", async () => {
  const dir = await tmp(), cache = diskCache(dir), seen: string[] = [], fetch = fakeFetch(seen), [btc] = await markets({ fetch });
  const to = START + 1200 * 3600, a = await load(btc, to, { fetch, cache });
  const before = seen.length;
  const b = await load(btc, to, { fetch, cache });
  assert.equal(a.hash, b.hash);
  // Only the last candle page and the last funding page are not finished.
  assert.equal(seen.length - before, 2);
  assert.equal((await readdir(dir)).length, 3);
  await rm(dir, { recursive: true });
});
