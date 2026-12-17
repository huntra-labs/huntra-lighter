import assert from "node:assert/strict";
import { test } from "node:test";
import { resample } from "../src/resample.ts";

const bars = Array.from({ length: 10 }, (_, i) => ({ t: i * 3600, o: i + 1, h: i + 3, l: i, c: i + 2, f: 0.001 }));

test("1h stays the same", () => assert.equal(resample(bars, 1), bars));

test("4h joins open, high, low, close and funding", () => {
  const out = resample(bars, 4);
  assert.equal(out.length, 3);
  assert.deepEqual({ ...out[0], f: Number(out[0].f.toFixed(9)) }, { t: 0, o: 1, h: 6, l: 0, c: 5, f: 0.004 });
  assert.equal(out[2].t, 8 * 3600);
});

test("a bar starts on a multiple of 4 hours", () => {
  const out = resample(bars.slice(2), 4);
  assert.deepEqual(out.map((b) => b.t), [0, 4 * 3600, 8 * 3600]);
});
