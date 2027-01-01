"""Dove PostgreSQL vince: cercare, aggiornare e inserire una riga alla volta. Richiede `run.py load`."""
import json, random, re, statistics, subprocess, time
from pathlib import Path

from run import Q, ch, pg

HERE = Path(__file__).parent
con, c = pg(), ch()
random.seed(42)
ids = [r[0] for r in con.execute("SELECT trip_id FROM trips TABLESAMPLE SYSTEM (0.05) LIMIT 2000").fetchall()]
random.shuffle(ids)


def ms(f, args):
    f(args[0]); ts = []
    for a in args[1:]:
        t0 = time.perf_counter(); f(a); ts.append((time.perf_counter() - t0) * 1000)
    return {"median_ms": round(statistics.median(ts), 2), "p95_ms": round(sorted(ts)[int(len(ts) * .95)], 2), "n": len(ts)}


out = {"postgres": con.execute("SHOW server_version").fetchone()[0], "clickhouse": c.server_version}
# Costo del solo giro client-server, da sottrarre mentalmente a tutto il resto
out["empty_query"] = {"postgres": ms(lambda _: con.execute("SELECT 1").fetchall(), range(200)), "clickhouse_http": ms(lambda _: c.query("SELECT 1").result_rows, range(200))}

# Cinquemila corse esistenti, le stesse per i due motori: cercare un numero che non c'è costa meno.
con.execute("DROP TABLE IF EXISTS lookup_ids")
con.execute("CREATE TABLE lookup_ids AS SELECT row_number() OVER () k, trip_id FROM (SELECT trip_id FROM trips TABLESAMPLE SYSTEM (1) ORDER BY hashint8(trip_id) LIMIT 5000) s")
con.execute("ALTER TABLE lookup_ids ADD PRIMARY KEY (k)"); con.execute("ANALYZE lookup_ids")
ids5k = [r[0] for r in con.execute("SELECT trip_id FROM lookup_ids").fetchall()]
# Una tabella ClickHouse regolata apposta per questo: blocchi dell'indice da 256 righe invece di 8192.
c.command("DROP TABLE IF EXISTS trips_lookup")
c.command("CREATE TABLE trips_lookup ENGINE = MergeTree ORDER BY trip_id SETTINGS index_granularity = 256 AS SELECT * FROM trips_copy")
c.command("OPTIMIZE TABLE trips_lookup FINAL")

# 1. Una riga per chiave, con gli strumenti di carico delle due basi: un client Python falserebbe il confronto.
def sh(service, cmd, stdin):
    p = subprocess.run(["docker", "compose", "exec", "-T", service, "sh", "-c", cmd], input=stdin, capture_output=True, text=True, cwd=HERE)
    assert p.returncode == 0, p.stderr[-800:]
    return p.stdout + p.stderr


def pgbench(clients, secs=8):
    script = "\\set k random(1, 5000)\nSELECT t.* FROM lookup_ids l JOIN trips t USING (trip_id) WHERE l.k = :k;\n"
    o = sh("postgres", f"cat > /tmp/q.sql && pgbench -n -M prepared -U lab -f /tmp/q.sql -c {clients} -j 4 -T {secs} taxi", script)
    return {"per_second": round(float(re.search(r"tps = ([\d.]+)", o)[1])), "average_ms": float(re.search(r"latency average = ([\d.]+)", o)[1])}


def chbench(table, clients, secs=8, extra=""):
    qs = "\n".join(f"SELECT * FROM {table} WHERE trip_id = {i}" for i in ids5k) + "\n"
    o = sh("clickhouse", f"clickhouse-benchmark -u lab --password lab-local-only -c {clients} -t {secs} --randomize --delay 0 {extra}", qs)
    qps = float(re.findall(r" QPS: ([\d.]+)", o)[-1])
    return {"per_second": round(qps), "average_ms": round(clients * 1000 / qps, 2)}


def rows_read(sql):
    tag = f"/* {random.random()} */"
    c.query(sql + tag); c.command("SYSTEM FLUSH LOGS")
    return c.query("SELECT read_rows FROM system.query_log WHERE type = 'QueryFinish' AND position(query, {t:String}) > 0 AND query_kind = 'Select' AND position(query, 'query_log') = 0", parameters={"t": tag}).result_rows[0][0]


out["lookup"] = {f"{k}_clients": {"postgres_primary_key": pgbench(k), "clickhouse_order_by_trip_id": chbench("trips_copy", k), "clickhouse_tuned_for_lookup": chbench("trips_lookup", k, extra="--max_threads 1"), "clickhouse_order_by_zone_time": chbench("trips", k)} for k in (1, 32)}
out["lookup"]["rows_read"] = {t: rows_read(f"SELECT * FROM {t} WHERE trip_id = {ids[0]} ") for t in ("trips_copy", "trips")}

# 3. Aggiornare una riga, su una copia da un milione di righe
con.execute("DROP TABLE IF EXISTS small"); con.execute("CREATE TABLE small AS SELECT * FROM trips ORDER BY trip_id LIMIT 1000000")
con.execute("ALTER TABLE small ADD PRIMARY KEY (trip_id)"); con.execute("ANALYZE small")
c.command("DROP TABLE IF EXISTS small")
c.command("CREATE TABLE small ENGINE = MergeTree ORDER BY trip_id SETTINGS enable_block_number_column = 1, enable_block_offset_column = 1 AS SELECT * FROM trips ORDER BY trip_id LIMIT 1000000")
c.command("OPTIMIZE TABLE small FINAL")
sid = [r[0] for r in con.execute("SELECT trip_id FROM small ORDER BY random() LIMIT 300").fetchall()]
out["update_one_row"] = {
    "postgres": ms(lambda i: con.execute("UPDATE small SET tip_amount = tip_amount + 1 WHERE trip_id = %s", (i,)), sid[:200]),
    "clickhouse_mutation": ms(lambda i: c.command(f"ALTER TABLE small UPDATE tip_amount = tip_amount + 1 WHERE trip_id = {i} SETTINGS mutations_sync = 1"), sid[:30]),
    "clickhouse_lightweight_update": ms(lambda i: c.command(f"UPDATE small SET tip_amount = tip_amount + 1 WHERE trip_id = {i}", settings={"allow_experimental_lightweight_update": 1}), sid[30:130])}

# 4. Inserire una riga alla volta
con.execute("DROP TABLE IF EXISTS ins"); con.execute("CREATE TABLE ins (id bigint PRIMARY KEY, v text)")
c.command("CREATE OR REPLACE TABLE ins (id UInt64, v String) ENGINE = MergeTree ORDER BY id")
c.command("SYSTEM STOP MERGES ins")  # per contare le parti create, prima che i merge le uniscano
out["insert_one_row"] = {"postgres": ms(lambda i: con.execute("INSERT INTO ins VALUES (%s, 'x')", (i,)), range(300)),
                         "clickhouse": ms(lambda i: c.command(f"INSERT INTO ins VALUES ({i}, 'x')"), range(300))}
out["insert_one_row"]["clickhouse_parts_created"] = c.query("SELECT count() FROM system.parts WHERE active AND table = 'ins' AND database = currentDatabase()").result_rows[0][0]
c.command("SYSTEM START MERGES ins")

# 5. Le stesse quattro query del cruscotto su un solo milione di righe
con.execute("CREATE STATISTICS IF NOT EXISTS small_day ON (pickup_datetime::date) FROM small"); con.execute("CREATE STATISTICS IF NOT EXISTS small_hour ON (extract(hour FROM pickup_datetime)::int) FROM small"); con.execute("ANALYZE small")
c.command("CREATE OR REPLACE TABLE small2 ENGINE = MergeTree ORDER BY (pickup_ntaname, pickup_datetime) AS SELECT * FROM trips ORDER BY trip_id LIMIT 1000000")
out["dashboard_1m_rows"] = {}
for n, q in Q.items():
    a, b = q["pg"].format(t="small"), q["ch"].format(t="small2")
    out["dashboard_1m_rows"][n] = {"postgres_no_extra_index": ms(lambda _: con.execute(a).fetchall(), range(8))["median_ms"], "clickhouse": ms(lambda _: c.query(b).result_rows, range(8))["median_ms"]}
for t in ("small", "ins", "lookup_ids"):
    con.execute(f"DROP TABLE {t}")
for t in ("small", "small2", "ins", "trips_lookup"):
    c.command(f"DROP TABLE {t}")
(HERE / "results/oltp.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
