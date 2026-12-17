import assert from "node:assert/strict";
import { test } from "node:test";
import { get, type Cache } from "../src/client.ts";

const reply = (status: number, body: unknown = { code: 200 }) => new Response(JSON.stringify(body), { status });
const fast = async () => {};

test("a 429 waits and tries again", async () => {
  const waits: number[] = [];
  let calls = 0;
  const fetch = (async () => (++calls < 3 ? reply(429) : reply(200, { code: 200, x: 1 }))) as typeof globalThis.fetch;
  const j = await get<{ x: number }>("p", false, { fetch, wait: async (ms) => { waits.push(ms); } });
  assert.equal(j.x, 1);
  assert.deepEqual(waits, [1000, 2000]);
});

test("a 429 stops after 7 requests with a clear error", async () => {
  let calls = 0;
  const fetch = (async () => (calls++, reply(429))) as typeof globalThis.fetch;
  await assert.rejects(get("p", false, { fetch, wait: fast }), /request limit/);
  assert.equal(calls, 7);
});

test("other failures stop after 4 requests", async () => {
  let calls = 0;
  const fetch = (async () => (calls++, reply(500))) as typeof globalThis.fetch;
  await assert.rejects(get("p", false, { fetch, wait: fast }), /did not reply \(500\)/);
  assert.equal(calls, 4);
});

test("a body with a code other than 200 is an error", async () => {
  const fetch = (async () => reply(200, { code: 400, message: "bad market" })) as typeof globalThis.fetch;
  await assert.rejects(get("p", false, { fetch, wait: fast }), /bad market/);
});

test("only finished pages use the cache", async () => {
  const map = new Map<string, unknown>(), cache: Cache = { get: async (u) => map.get(u), put: async (u, b) => void map.set(u, b) };
  let calls = 0;
  const fetch = (async () => (calls++, reply(200, { code: 200, n: calls }))) as typeof globalThis.fetch;
  await get("a", false, { fetch, cache });
  assert.equal(map.size, 0);
  await get("b", true, { fetch, cache });
  assert.deepEqual(await get("b", true, { fetch, cache }), { code: 200, n: 2 });
  assert.equal(calls, 2);
});
