"""Conti, non misure: quanto costa lo stesso cruscotto su BigQuery a consumo, e quante ore resta acceso un motore che si paga a tempo.

Uso: python3 costs.py  (solo libreria standard). Prezzi ufficiali letti il 1 gennaio 2027, in dollari, senza IVA.
"""
import json
import random
import statistics
from pathlib import Path

TIB = 2 ** 40
BQ_PER_TIB, BQ_FREE_TIB = 6.25, 1          # cloud.google.com/bigquery/pricing, on-demand
CH_BASIC_ACTIVE_6H, CH_BASIC_ALWAYS_ON, CH_SCALE = 66.52, 186.27, 499.38  # esempi della documentazione ClickHouse Cloud, AWS us-east-1
CH_BASIC_UNIT_HOUR = 0.2181                # clickhouse.com/pricing

# Righe e lunghezze medie dei testi contate sulla tabella trips di lab/postgres-clickhouse.
ROWS, ROWS_SEPT, ROWS_WEEK = 20_000_000, 5_011_114, 1_249_490
DATETIME, NUMERIC, INT, FLOAT = 8, 16, 8, 8
text = lambda avg: 2 + avg                 # STRING in BigQuery: 2 byte più il testo UTF-8
ZONE, ZONE_SEPT, ZONE_WEEK, PAY = text(21.1653), text(21.2122), text(21.2952), text(3)

q = {  # byte logici letti: tutte le colonne citate, per tutte le righe delle partizioni toccate
    "ricavi_per_giorno": {"no_partition": ROWS * (DATETIME + NUMERIC), "partition_by_day": ROWS * (DATETIME + NUMERIC)},
    "zone_migliori_settembre": {"no_partition": ROWS * (DATETIME + NUMERIC + ZONE), "partition_by_day": ROWS_SEPT * (DATETIME + NUMERIC + ZONE_SEPT)},
    "una_zona_una_settimana": {"no_partition": ROWS * (DATETIME + NUMERIC + ZONE), "partition_by_day": ROWS_WEEK * (DATETIME + NUMERIC + ZONE_WEEK)},
    "mance_per_pagamento_e_ora": {"no_partition": ROWS * (DATETIME + PAY + 2 * NUMERIC), "partition_by_day": ROWS * (DATETIME + PAY + 2 * NUMERIC)},
}
row = 2 * DATETIME + 3 * INT + FLOAT + 3 * NUMERIC + PAY + ZONE + text(21.3938)
out = {"prices_read": "2027-01-01", "bigquery": {"mb_per_query": {k: {a: round(b / 1e6, 1) for a, b in v.items()} for k, v in q.items()}, "table_gb": round(ROWS * row / 1e9, 2)}}
for layout in ("no_partition", "partition_by_day"):
    b = sum(v[layout] for v in q.values())
    usd = b / TIB * BQ_PER_TIB
    out["bigquery"][layout] = {"mb_per_opening": round(b / 1e6), "usd_per_opening": round(usd, 4), "free_openings_month": int(BQ_FREE_TIB * TIB / b),
                               **{f"openings_month_at_{n}": int((p / BQ_PER_TIB + BQ_FREE_TIB) * TIB / b) for n, p in (("ch_basic_6h", CH_BASIC_ACTIVE_6H), ("ch_basic_24h", CH_BASIC_ALWAYS_ON), ("ch_scale", CH_SCALE))}}
out["bigquery"]["tib_month_at"] = {n: round(p / BQ_PER_TIB + BQ_FREE_TIB, 1) for n, p in (("ch_basic_6h", CH_BASIC_ACTIVE_6H), ("ch_basic_24h", CH_BASIC_ALWAYS_ON), ("ch_scale", CH_SCALE))}


def active_hours(openings, idle_s, query_s=3, minimum_s=60, hours=8, days=2000, seed=7):
    """Ore accese al giorno se le aperture cadono a caso in `hours` ore e il motore si spegne dopo `idle_s` senza query."""
    rnd, tot = random.Random(seed), []
    for _ in range(days):
        on = 0.0; start = end = None
        for t in sorted(rnd.uniform(0, hours * 3600) for _ in range(openings)):
            if end is None or t > end:
                if end is not None: on += max(end - start, minimum_s)
                start = t
            end = t + query_s + idle_s
        on += max(end - start, minimum_s)
        tot.append(on / 3600)
    return round(statistics.mean(tot), 2)


out["active_hours_per_day"] = {n: {f"idle_{i}s": active_hours(n, i) for i in (60, 300, 600)} for n in (5, 20, 50, 200)}
out["always_on_month_hours"] = 720
out["clickhouse_basic_compute_usd_month"] = {"200_openings_idle_300s": round(out["active_hours_per_day"][200]["idle_300s"] * 30 * CH_BASIC_UNIT_HOUR, 2), "always_on": round(720 * CH_BASIC_UNIT_HOUR, 2)}
(Path(__file__).parent / "results/costs.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
print(json.dumps(out, indent=1))
