import { get, type Options } from "./client.ts";
import type { Market } from "./types.ts";

type Detail = { symbol: string; market_id: number; status: string; taker_fee: string; last_trade_price: number; daily_price_change: number; daily_quote_token_volume: number; open_interest: number; min_initial_margin_fraction: number; maintenance_margin_fraction: number };

/** Active markets, by 24h volume, with the taker fee, the maintenance margin and the maximum leverage. */
export async function markets(o: Options = {}): Promise<Market[]> {
  const { order_book_details } = await get<{ order_book_details: Detail[] }>("orderBookDetails", false, o);
  return order_book_details.filter((m) => m.status === "active").map((m) => ({
    id: m.market_id, symbol: m.symbol, price: m.last_trade_price, change: m.daily_price_change, volume: m.daily_quote_token_volume, oi: m.open_interest * m.last_trade_price,
    feeBps: Number(m.taker_fee) * 100, maintenance: m.maintenance_margin_fraction / 1e4, maxLeverage: Math.floor(1e4 / m.min_initial_margin_fraction),
  })).sort((a, b) => b.volume - a.volume);
}

/** Finds one active market by its symbol, for example BTC. */
export async function market(symbol: string, o: Options = {}): Promise<Market> {
  const m = (await markets(o)).find((x) => x.symbol.toUpperCase() === symbol.toUpperCase());
  if (!m) throw new Error(`Lighter has no active market ${symbol}.`);
  return m;
}
