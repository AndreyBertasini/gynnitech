#!/usr/bin/env python3
"""Benchmark riproducibile: effetto dell'ordine delle colonne in ORDER BY (ClickHouse via chDB).

Uso: python3 benchmarks/clickhouse-orderby/run.py [righe] > risultati.json
Dati sintetici deterministici (funzione numbers() + cityHash64), nessun download.
Misura, per ogni layout e per ogni query: righe lette, byte letti (da system-level statistics del
risultato), tempo mediano su N ripetizioni; più byte compressi su disco per layout.
I tempi dipendono dalla macchina: confronta i rapporti, non i valori assoluti. rows_read è deterministico.
"""
import json, os, platform, statistics, sys, time

from chdb import session
import chdb

ROWS = int(sys.argv[1]) if len(sys.argv) > 1 else 10_000_000
REPEATS = 5

LAYOUTS = {
    "tempo_poi_tenant": "ORDER BY (ts, tenant)",
    "tenant_poi_tempo": "ORDER BY (tenant, ts)",
}
QUERIES = {
    "tenant_e_intervallo": "SELECT count(), sum(value) FROM {t} WHERE tenant = 'tenant_042' AND ts >= '2026-03-10 00:00:00' AND ts < '2026-03-11 00:00:00'",
    "solo_tenant": "SELECT count(), sum(value) FROM {t} WHERE tenant = 'tenant_042'",
    "solo_intervallo": "SELECT count(), sum(value) FROM {t} WHERE ts >= '2026-03-10 00:00:00' AND ts < '2026-03-11 00:00:00'",
}

s = session.Session()
s.query("CREATE DATABASE bench")
version = str(s.query("SELECT version()")).strip()

for name, order in LAYOUTS.items():
    s.query(f"""
        CREATE TABLE bench.{name} (ts DateTime, tenant LowCardinality(String), user_id UInt32, value Float64)
        ENGINE = MergeTree {order}
    """)
    s.query(f"""
        INSERT INTO bench.{name}
        SELECT
            toDateTime('2026-03-01 00:00:00') + intDiv(number, {max(ROWS // (30 * 86400), 1)}) % (30 * 86400) AS ts,
            concat('tenant_', leftPad(toString(cityHash64(number, 1) % 100), 3, '0')) AS tenant,
            toUInt32(cityHash64(number, 2) % 1000000) AS user_id,
            (cityHash64(number, 3) % 10000) / 100 AS value
        FROM numbers({ROWS})
        SETTINGS max_insert_threads = 1
    """)
    s.query(f"OPTIMIZE TABLE bench.{name} FINAL")

result = {
    "environment": {
        "rows": ROWS,
        "chdb": chdb.__version__,
        "clickhouse_version": version,
        "python": platform.python_version(),
        "platform": platform.platform(),
        "cpu_count": os.cpu_count(),
        "repeats": REPEATS,
    },
    "layouts": {},
}
for name in LAYOUTS:
    size = json.loads(str(s.query(
        f"SELECT sum(data_compressed_bytes) c, sum(data_uncompressed_bytes) u, count() parts FROM system.parts WHERE active AND database='bench' AND table='{name}' FORMAT JSONEachRow"
    )))
    result["layouts"][name] = {"order_by": LAYOUTS[name], "compressed_bytes": size["c"], "uncompressed_bytes": size["u"], "parts": size["parts"], "queries": {}}
    for qname, q in QUERIES.items():
        times, rows_read, bytes_read = [], None, None
        for _ in range(REPEATS):
            t0 = time.perf_counter()
            r = s.query(q.format(t=f"bench.{name}"), "JSON")
            times.append((time.perf_counter() - t0) * 1000)
            stats = json.loads(str(r))["statistics"]
            rows_read, bytes_read = stats["rows_read"], stats["bytes_read"]
        result["layouts"][name]["queries"][qname] = {
            "rows_read": rows_read,
            "bytes_read": bytes_read,
            "median_ms": round(statistics.median(times), 1),
            "min_ms": round(min(times), 1),
        }
print(json.dumps(result, indent=2))
