import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Cache } from "./client.ts";
import { sha256 } from "./hash.ts";

/** The default folder: $XDG_CACHE_HOME/huntra-lighter, or ~/.cache/huntra-lighter. */
export const defaultCacheDir = () => join(process.env.XDG_CACHE_HOME || join(homedir(), ".cache"), "huntra-lighter");

/** Keeps finished pages as JSON files, one file for each URL. Delete the folder to clear it. */
export function diskCache(dir = defaultCacheDir()): Cache {
  const file = (url: string) => join(dir, `${sha256(url).slice(2, 34)}.json`);
  return {
    async get(url) {
      const text = await readFile(file(url), "utf8").catch(() => undefined);
      if (text === undefined) return undefined;
      const x = JSON.parse(text) as { url: string; body: unknown };
      return x.url === url ? x.body : undefined;
    },
    async put(url, body) {
      await mkdir(dir, { recursive: true });
      // Write to a new file, then rename, so a stopped run cannot leave half a file.
      const f = file(url), tmp = `${f}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify({ url, body }));
      await rename(tmp, f);
    },
  };
}
