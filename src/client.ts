/** Public REST API of Lighter on Robinhood Chain. No key is necessary. */
export const LIGHTER = "https://api.rh.lighter.xyz/api/v1";

/** A store for finished pages. A finished page does not change, so a re-run can read it again with no request. */
export type Cache = { get(url: string): Promise<unknown | undefined>; put(url: string, body: unknown): Promise<void> };

export type Options = {
  /** Base URL of the API. Default: {@link LIGHTER}. */
  base?: string;
  /** A fetch function. Default: the global fetch. */
  fetch?: typeof fetch;
  /** A store for finished pages. Default: none. */
  cache?: Cache;
  /** Waits before a retry. Default: a real timer. Tests give a fast one. */
  wait?: (ms: number) => Promise<void>;
};

const sleep = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/**
 * Reads one path. Lighter permits a small number of requests for each minute.
 * A 429 reply waits and tries again up to 6 times. Other failures try again up to 3 times.
 */
export async function get<T>(path: string, finished: boolean, o: Options = {}): Promise<T> {
  const url = `${o.base ?? LIGHTER}/${path}`, store = finished ? o.cache : undefined, run = o.fetch ?? fetch, wait = o.wait ?? sleep;
  const old = await store?.get(url).catch(() => undefined);
  if (old !== undefined) return old as T;
  for (let i = 0; ; i++) {
    const r = await run(url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (r?.ok) {
      const j = (await r.json()) as T & { code: number; message?: string };
      if (j.code !== 200) throw new Error(j.message ?? "Lighter sent an error.");
      await store?.put(url, j).catch(() => {});
      return j;
    }
    if (i === (r?.status === 429 ? 6 : 3)) throw new Error(r?.status === 429 ? "Lighter has a request limit. Wait one minute and try again." : `Lighter did not reply${r ? ` (${r.status})` : ""}. Try again.`);
    await wait(Math.min(20000, 1000 * 2 ** i));
  }
}
