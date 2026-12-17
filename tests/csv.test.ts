import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/csv.ts";

test("toCsv writes a header and one row for each bar", () => {
  const csv = toCsv([{ t: 1782432000, o: 1, h: 2, l: 0.5, c: 1.5, f: -0.0001 }]);
  assert.equal(csv, "time,t,open,high,low,close,funding\n2026-06-26T00:00:00.000Z,1782432000,1,2,0.5,1.5,-0.0001\n");
});
