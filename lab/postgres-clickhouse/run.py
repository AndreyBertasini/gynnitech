"""Stesso cruscotto su PostgreSQL e ClickHouse. Uso: run.py download|load|measure [cartella]."""
import glob, gzip, json, os, platform, statistics, sys, time, urllib.request
from pathlib import Path

import clickhouse_connect
import psycopg

HERE = Path(__file__).parent
SRC = "https://datasets-documentation.s3.eu-west-3.amazonaws.com/nyc-taxi/trips_{}.gz"
COLS = ["trip_id", "vendor_id", "pickup_datetime", "dropoff_datetime", "passenger_count",
        "trip_distance", "fare_amount", "tip_amount", "total_amount", "payment_type",
        "pickup_ntaname", "dropoff_ntaname"]

# prepare_threshold=None: altrimenti psycopg riusa un piano preparato e ignora statistiche e parametri cambiati dopo.
pg = lambda: psycopg.connect("host=127.0.0.1 port=5433 user=lab password=lab-local-only dbname=taxi", autocommit=True, prepare_threshold=None)


def ch():
    for _ in range(60):  # il server HTTP risponde qualche secondo dopo l'avvio del container
        try:
            return clickhouse_connect.get_client(host="127.0.0.1", port=8124, username="lab", password="lab-local-only",
                                                 settings={"use_query_cache": 0}, send_receive_timeout=1800)
        except Exception:
            time.sleep(1)
    raise SystemExit("ClickHouse non risponde sulla porta 8124")


PG_DDL = """
DROP TABLE IF EXISTS trips CASCADE;
CREATE TABLE trips (
  trip_id bigint PRIMARY KEY, vendor_id smallint, pickup_datetime timestamp NOT NULL, dropoff_datetime timestamp,
  passenger_count smallint, trip_distance double precision, fare_amount numeric(12,2), tip_amount numeric(12,2),
  total_amount numeric(12,2), payment_type text, pickup_ntaname text, dropoff_ntaname text)"""
# Indici pensati per queste query, compreso uno di copertura: PostgreSQL deve poter giocare bene.
PG_IDX = ["CREATE INDEX trips_time ON trips (pickup_datetime)",
          "CREATE INDEX trips_zone_time ON trips (pickup_ntaname, pickup_datetime) INCLUDE (total_amount)"]

# PostgreSQL non conosce quanti giorni o ore distinti esistono dentro un timestamp: senza queste statistiche
# stima milioni di gruppi e rinuncia al piano parallelo.
PG_STATS = ["CREATE STATISTICS IF NOT EXISTS trips_day ON (pickup_datetime::date) FROM trips",
            "CREATE STATISTICS IF NOT EXISTS trips_hour ON (extract(hour FROM pickup_datetime)::int) FROM trips",
            "ANALYZE trips"]
# L'alternativa vera alla migrazione: una tabella riassuntiva dentro PostgreSQL.
PG_SUMMARY = """CREATE MATERIALIZED VIEW IF NOT EXISTS trips_summary AS
  SELECT date_trunc('hour', pickup_datetime) h, pickup_ntaname z, payment_type p, count(*) n,
         sum(total_amount) total, sum(tip_amount) tip, sum(fare_amount) fare FROM trips GROUP BY 1, 2, 3"""
SUMMARY_Q = {
    "ricavi_per_giorno": "SELECT h::date d, sum(n)::bigint, sum(total) FROM trips_summary GROUP BY 1 ORDER BY 1",
    "zone_migliori_settembre": "SELECT z, sum(n)::bigint c, sum(total) FROM trips_summary WHERE h >= '2015-09-01' AND h < '2015-10-01' GROUP BY 1 ORDER BY c DESC, z LIMIT 10",
    "una_zona_una_settimana": "SELECT h, sum(n)::bigint, sum(total) FROM trips_summary WHERE z = 'Midtown-Midtown South' AND h >= '2015-09-14' AND h < '2015-09-21' GROUP BY 1 ORDER BY 1",
    "mance_per_pagamento_e_ora": "SELECT p, extract(hour FROM h)::int, sum(n)::bigint, sum(tip), sum(fare) FROM trips_summary GROUP BY 1, 2 ORDER BY 1, 2",
}

CH_COLS = """trip_id UInt32, vendor_id UInt8, pickup_datetime DateTime, dropoff_datetime DateTime, passenger_count UInt8,
  trip_distance Float64, fare_amount Decimal(12,2), tip_amount Decimal(12,2), total_amount Decimal(12,2),
  payment_type LowCardinality(String), pickup_ntaname LowCardinality(String), dropoff_ntaname LowCardinality(String)"""
CH_TABLES = {"trips_copy": "trip_id",                          # copiata tale e quale dalla chiave primaria
             "trips": "(pickup_ntaname, pickup_datetime)"}     # disegnata sulle query

ZONE = "Midtown-Midtown South"
Q = {
    "ricavi_per_giorno": {
        "pg": "SELECT pickup_datetime::date d, count(*), sum(total_amount) FROM {t} GROUP BY 1 ORDER BY 1",
        "ch": "SELECT toDate(pickup_datetime) d, count(), sum(total_amount) FROM {t} GROUP BY d ORDER BY d"},
    "zone_migliori_settembre": {
        "pg": "SELECT pickup_ntaname z, count(*) n, sum(total_amount) FROM {t} WHERE pickup_datetime >= '2015-09-01' AND pickup_datetime < '2015-10-01' GROUP BY 1 ORDER BY n DESC, z LIMIT 10",
        "ch": "SELECT pickup_ntaname z, count() n, sum(total_amount) FROM {t} WHERE pickup_datetime >= '2015-09-01' AND pickup_datetime < '2015-10-01' GROUP BY z ORDER BY n DESC, z LIMIT 10"},
    "una_zona_una_settimana": {
        "pg": f"SELECT date_trunc('hour', pickup_datetime) h, count(*), sum(total_amount) FROM {{t}} WHERE pickup_ntaname = '{ZONE}' AND pickup_datetime >= '2015-09-14' AND pickup_datetime < '2015-09-21' GROUP BY 1 ORDER BY 1",
        "ch": f"SELECT toStartOfHour(pickup_datetime) h, count(), sum(total_amount) FROM {{t}} WHERE pickup_ntaname = '{ZONE}' AND pickup_datetime >= '2015-09-14' AND pickup_datetime < '2015-09-21' GROUP BY h ORDER BY h"},
    "mance_per_pagamento_e_ora": {
        "pg": "SELECT payment_type p, extract(hour FROM pickup_datetime)::int h, count(*), sum(tip_amount), sum(fare_amount) FROM {t} GROUP BY 1, 2 ORDER BY 1, 2",
        "ch": "SELECT payment_type p, toHour(pickup_datetime) h, count(), sum(tip_amount), sum(fare_amount) FROM {t} GROUP BY p, h ORDER BY p, h"},
}


def download(d):
    Path(d).mkdir(parents=True, exist_ok=True)
    for i in range(20):
        urllib.request.urlretrieve(SRC.format(i), f"{d}/trips_{i}.gz")


def load(d):
    files = sorted(glob.glob(f"{d}/trips_*.gz"))
    assert len(files) == 20, f"attesi 20 file, trovati {len(files)}"
    out, c = {}, ch()
    for t, order in CH_TABLES.items():
        c.command(f"DROP TABLE IF EXISTS {t}")
        c.command(f"CREATE TABLE {t} ({CH_COLS}) ENGINE = MergeTree ORDER BY {order}")
    con = pg()
    con.execute(PG_DDL)
    t0 = time.time()
    with con.cursor() as cur, cur.copy(f"COPY trips ({','.join(COLS)}) FROM STDIN") as cp:
        for f in files:
            with gzip.open(f, "rt", encoding="utf-8", errors="replace", newline="") as fh:
                idx = None
                for line in fh:
                    p = line.rstrip("\n").split("\t")
                    if idx is None:
                        idx = [p.index(x) for x in COLS]
                        continue
                    cp.write("\t".join(p[i] for i in idx) + "\n")
    out["pg_copy_s"] = round(time.time() - t0, 1)
    t0 = time.time()
    for i in PG_IDX:
        con.execute(i)
    con.execute("VACUUM ANALYZE trips")
    out["pg_index_vacuum_s"] = round(time.time() - t0, 1)
    # ClickHouse legge direttamente da PostgreSQL: è la copia storica di una migrazione vera.
    host = os.environ.get("PG_HOST_FOR_CH", "postgres:5432")
    for t in CH_TABLES:
        t0 = time.time()
        c.command(f"INSERT INTO {t} SELECT {','.join(COLS)} FROM postgresql('{host}', 'taxi', 'trips', 'lab', 'lab-local-only')",
                  settings={"max_execution_time": 1800})
        c.command(f"OPTIMIZE TABLE {t} FINAL")
        out[f"ch_{t}_copy_s"] = round(time.time() - t0, 1)
    print(out)
    (HERE / "results/load.json").write_text(json.dumps(out, indent=1))


def norm(rows):
    return [tuple(str(v) if not isinstance(v, float) else f"{v:.2f}" for v in r) for r in rows]


def measure():
    con, c = pg(), ch()
    res = {"machine": {"cpu": platform.processor() or platform.machine(), "cores": os.cpu_count()},
           "postgres": con.execute("SHOW server_version").fetchone()[0], "clickhouse": c.server_version, "queries": {}}
    n = con.execute("SELECT count(*), sum(total_amount), count(DISTINCT trip_id) FROM trips").fetchone()
    for t in CH_TABLES:
        m = c.query(f"SELECT count(), sum(total_amount), uniqExact(trip_id) FROM {t}").result_rows[0]
        assert norm([n]) == norm([m]), (t, n, m)
    res["reconciliation"] = {"rows": n[0], "sum_total_amount": str(n[1]), "distinct_trip_id": n[2], "equal": True}
    res["disk_mb"] = {
        "postgres_table": con.execute("SELECT round(pg_table_size('trips')/1e6)").fetchone()[0],
        "postgres_indexes": con.execute("SELECT round(pg_indexes_size('trips')/1e6)").fetchone()[0],
        **{f"clickhouse_{t}": c.query(f"SELECT round(sum(bytes_on_disk)/1e6) FROM system.parts WHERE active AND table='{t}' AND database=currentDatabase()").result_rows[0][0] for t in CH_TABLES}}
    res["disk_mb"] = {k: int(v) for k, v in res["disk_mb"].items()}
    def timeit(f, n=5):
        f(); ts = []
        for _ in range(n):
            t0 = time.perf_counter(); rows = f(); ts.append((time.perf_counter() - t0) * 1000)
        return rows, round(statistics.median(ts), 1)

    def scans(sql):
        nodes = []
        def walk(p):
            if "Scan" in p["Node Type"]:
                nodes.append(("Parallel " if p.get("Parallel Aware") else "") + p["Node Type"])
            [walk(x) for x in p.get("Plans", [])]
        walk(con.execute("EXPLAIN (FORMAT JSON) " + sql).fetchone()[0][0]["Plan"])
        return nodes

    con.execute("DROP MATERIALIZED VIEW IF EXISTS trips_summary")
    con.execute("DROP STATISTICS IF EXISTS trips_day, trips_hour"); con.execute("ANALYZE trips")
    ref = {}
    for name, q in Q.items():
        sql = q["pg"].format(t="trips")
        ref[name], ms = timeit(lambda: con.execute(sql).fetchall(), 3)
        res["queries"][name] = {"postgres_indexes_ms": ms, "postgres_indexes_plan": scans(sql)}
    for s in PG_STATS:
        con.execute(s)
    # Due valori di random_page_cost, e si tiene il migliore: il confronto deve favorire PostgreSQL, non noi.
    for name, q in Q.items():
        sql, tries = q["pg"].format(t="trips"), []
        for cost in ("1.1", "4"):
            con.execute(f"SET random_page_cost = {cost}")
            rows, ms = timeit(lambda: con.execute(sql).fetchall(), 3)
            assert norm(rows) == norm(ref[name])
            tries.append((ms, cost, scans(sql)))
        best = min(tries)
        res["queries"][name] |= {"postgres_tuned_ms": best[0], "postgres_tuned_random_page_cost": best[1], "postgres_tuned_plan": best[2]}
    con.execute("RESET random_page_cost")
    t0 = time.time(); con.execute(PG_SUMMARY); res["postgres_summary_build_s"] = round(time.time() - t0, 1)
    con.execute("ANALYZE trips_summary")
    res["postgres_summary_rows"] = con.execute("SELECT count(*) FROM trips_summary").fetchone()[0]
    for name, sql in SUMMARY_Q.items():
        rows, ms = timeit(lambda: con.execute(sql).fetchall())
        assert norm(rows) == norm(ref[name]), (name, rows[:2], ref[name][:2])
        res["queries"][name]["postgres_summary_ms"] = ms
    for name, q in Q.items():
        r = res["queries"][name]
        for t in CH_TABLES:
            def run():
                x = c.query(q["ch"].format(t=t)); run.s = x.summary; return x.result_rows
            rows, r[f"clickhouse_{t}_ms"] = timeit(run, 7)
            assert norm([tuple(v) for v in ref[name]]) == norm(rows), (name, t, ref[name][:2], rows[:2])
            r[f"clickhouse_{t}_rows_read"] = int(run.s["read_rows"]); r[f"clickhouse_{t}_mb_read"] = round(int(run.s["read_bytes"]) / 1e6, 1)
        r["speedup_vs_best_postgres"] = round(min(r["postgres_indexes_ms"], r["postgres_tuned_ms"]) / r["clickhouse_trips_ms"], 1)
        print(name, r)
    (HERE / "results/measure.json").write_text(json.dumps(res, indent=1, default=str))


if __name__ == "__main__":
    {"download": lambda: download(sys.argv[2]), "load": lambda: load(sys.argv[2]), "measure": measure}[sys.argv[1]]()
