import { createHash } from "node:crypto";
import type { Bar } from "./types.ts";

/** SHA-256 of a UTF-8 string, as 0x hex. Same value as viem `sha256(stringToHex(text))`. */
export const sha256 = (text: string): `0x${string}` => `0x${createHash("sha256").update(text).digest("hex")}`;

/** The data hash of the Huntra studio: SHA-256 of the JSON of [t, o, h, l, c, f] rows of hourly bars. */
export const dataHash = (bars: Bar[]) => sha256(JSON.stringify(bars.map((b) => [b.t, b.o, b.h, b.l, b.c, b.f])));
