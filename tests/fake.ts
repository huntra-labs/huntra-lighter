// A fake Lighter API for tests. Prices go up 1 each hour. Longs pay 0.01% each hour.
export const DETAILS = {
  code: 200,
  order_book_details: [
    { symbol: "ETH", market_id: 0, status: "active", taker_fee: "0.0200", last_trade_price: 3000, daily_price_change: 1, daily_quote_token_volume: 5e6, open_interest: 100, min_initial_margin_fraction: 500, maintenance_margin_fraction: 300 },
    { symbol: "BTC", market_id: 1, status: "active", taker_fee: "0.0200", last_trade_price: 90000, daily_price_change: -1, daily_quote_token_volume: 9e6, open_interest: 10, min_initial_margin_fraction: 500, maintenance_margin_fraction: 300 },
    { symbol: "OLD", market_id: 9, status: "inactive", taker_fee: "0.0200", last_trade_price: 1, daily_price_change: 0, daily_quote_token_volume: 9e9, open_interest: 0, min_initial_margin_fraction: 1000, maintenance_margin_fraction: 500 },
  ],
};

export function fakeFetch(seen: string[] = []): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = new URL(String(input)), q = url.searchParams;
    seen.push(url.pathname + url.search);
    const json = (b: unknown) => new Response(JSON.stringify(b));
    if (url.pathname.endsWith("/orderBookDetails")) return json(DETAILS);
    if (url.pathname.endsWith("/candles")) {
      const a = Number(q.get("start_timestamp")), b = Number(q.get("end_timestamp")), c = [];
      for (let t = Math.ceil(a / 3.6e6) * 3.6e6; t <= b; t += 3.6e6) { const p = t / 3.6e6 % 1000; c.push({ t, o: p, h: p + 2, l: p - 1, c: p + 1 }); }
      return json({ code: 200, c });
    }
    if (url.pathname.endsWith("/fundings")) {
      const a = Number(q.get("start_timestamp")), b = Number(q.get("end_timestamp")), fundings = [];
      for (let t = Math.ceil(a / 3600) * 3600; t <= b; t += 3600) fundings.push({ timestamp: t, rate: "0.0100", direction: t % 7200 ? "long" : "short" });
      return json({ code: 200, fundings });
    }
    return new Response("{}", { status: 404 });
  }) as typeof fetch;
}
