# Changelog

## v0.1.0

- `markets` and `market`: active Lighter markets with taker fee, maintenance margin and maximum leverage.
- `load`: hourly candles and funding from 2026-06-26 to a full hour, with the same pages and data hash as the Huntra studio.
- `get`: API client. A 429 reply waits and tries again up to 6 times.
- `diskCache`: keeps finished pages as JSON files.
- `resample` from 1h to 4h bars, `toCsv`, `dataHash`.
- CLI `huntra-lighter markets` and `huntra-lighter candles <SYMBOL> [--hours 1|4] [--to <unix>] [--json]`.
