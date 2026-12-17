import assert from "node:assert/strict";
import { test } from "node:test";
import { dataHash, sha256 } from "../src/hash.ts";

test("sha256 gives 0x hex of the UTF-8 bytes", () => {
  assert.equal(sha256("abc"), "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("dataHash covers every field and the order of the bars", () => {
  const a = { t: 0, o: 1, h: 2, l: 0.5, c: 1.5, f: 0 }, b = { t: 3600, o: 1.5, h: 2, l: 1, c: 1, f: 0.0001 };
  assert.equal(dataHash([a, b]), sha256(JSON.stringify([[0, 1, 2, 0.5, 1.5, 0], [3600, 1.5, 2, 1, 1, 0.0001]])));
  assert.notEqual(dataHash([a, b]), dataHash([b, a]));
  assert.notEqual(dataHash([a, b]), dataHash([a, { ...b, f: 0 }]));
});
