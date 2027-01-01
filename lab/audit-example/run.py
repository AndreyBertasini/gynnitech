"""Costruisce un database con errori noti, lo diagnostica dalle tabelle di sistema, lo corregge e rimisura."""
import json, re, statistics, sys, time
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE.parent / "postgres-clickhouse"))
from run import ch  # noqa: E402

N = 20_000_000
c = ch()
rows = lambda s: c.query(s).result_rows
cmd = lambda s, **k: c.command(s, **k)

GEN = f"""SELECT generateUUIDv4(number) AS event_id,
  toDateTime('2026-09-01 00:00:00', 'UTC') + cityHash64('t', number) % (90 * 86400) AS ts,
  1 + cityHash64('s', number) % 400 AS shop_id,
  ['IT','IT','IT','IT','FR','DE','ES','AT','CH','SI','HR','PT','BE','NL','PL'][1 + cityHash64('c', number) % 15] AS country,
  ['view','view','view','view','view','view','cart','cart','checkout','order'][1 + cityHash64('e', number) % 10] AS event_type,
  if(event_type = 'order', round(5 + (cityHash64('a', number) % 20000) / 100, 2), 0) AS amount,
  ['ios','android','web'][1 + cityHash64('p', number) % 3] AS platform
FROM numbers({N})"""

COLS = ["event_id", "ts", "shop_id", "country", "event_type", "amount", "platform"]


def build():
    cmd("DROP DATABASE IF EXISTS shop SYNC"); cmd("CREATE DATABASE shop")
    cmd("SYSTEM FLUSH LOGS"); cmd("TRUNCATE TABLE IF EXISTS system.query_log")
    cmd(f"""CREATE TABLE shop.events ({', '.join(x + ' Nullable(String)' for x in COLS)}) ENGINE = MergeTree
        PARTITION BY (toDate(parseDateTimeBestEffortOrZero(ifNull(ts, ''))), country) ORDER BY event_id SETTINGS allow_nullable_key = 1""")
    cmd(f"INSERT INTO shop.events SELECT {', '.join(f'toString({x})' for x in COLS)} FROM ({GEN})",
        settings={"max_partitions_per_insert_block": 2000, "max_insert_threads": 4})
    cmd("CREATE TABLE shop.events_backup_old ENGINE = MergeTree ORDER BY tuple() AS SELECT * FROM shop.events")
    for _ in range(90):  # si misura solo a merge finiti, altrimenti il lavoro di fondo falsa i tempi
        if rows("SELECT count() FROM system.merges WHERE database = 'shop'")[0][0] == 0:
            break
        time.sleep(1)


def break_mutations():
    """Due correzioni sbagliate. La prima «riesce»: su una colonna Nullable la conversione impossibile diventa NULL
    e gli importi spariscono senza errori. La seconda fallisce e resta in coda a riprovare."""
    where = "WHERE event_type = 'order' AND country = 'SI'"
    cmd(f"ALTER TABLE shop.events UPDATE amount = toString(toDecimal64(platform, 2)) {where} SETTINGS mutations_sync = 1")
    cmd(f"ALTER TABLE shop.events UPDATE amount = toString(toDecimal64(assumeNotNull(platform), 2)) {where}")
    for _ in range(90):
        if rows("SELECT countIf(latest_fail_reason != '') FROM system.mutations WHERE database = 'shop'")[0][0]:
            return
        time.sleep(1)
    raise SystemExit("la mutation non ha ancora riportato un errore")


T = lambda new: {"ts": "ts" if new else "parseDateTimeBestEffort(ts)", "amt": "amount" if new else "toFloat64(amount)", "shop": "42" if new else "'42'"}
DASH = {
    "negozio_oggi": "SELECT event_type, count() n, round(sum({amt}), 2) v FROM {t} WHERE shop_id = {shop} AND {ts} >= '2026-11-29 00:00:00' GROUP BY event_type ORDER BY event_type",
    "negozio_90_giorni": "SELECT toDate({ts}) d, countIf(event_type = 'order') n, round(sum({amt}), 2) v FROM {t} WHERE shop_id = {shop} GROUP BY d ORDER BY d",
    "ordini_per_paese": "SELECT country, count() n, round(sum({amt}), 2) v FROM {t} WHERE event_type = 'order' GROUP BY country ORDER BY country",
}


def timed(sql):
    c.query(sql); ts = []
    for _ in range(5):
        t0 = time.perf_counter(); r = c.query(sql); ts.append((time.perf_counter() - t0) * 1000)
    return {"ms": round(statistics.median(ts), 1), "rows_read": int(r.summary["read_rows"]), "mb_read": round(int(r.summary["read_bytes"]) / 1e6, 1)}, r.result_rows


def measure(table, new):
    res, vals = {}, {}
    for name, s in DASH.items():
        res[name], vals[name] = timed(s.format(t=table, **T(new)))
    return res, {k: [tuple(round(float(x), 2) if isinstance(x, float) else str(x) for x in r) for r in v] for k, v in vals.items()}


def diagnose():
    """Solo tabelle di sistema: nessuna riga di business."""
    time.sleep(3); cmd("SYSTEM FLUSH LOGS")
    d = {}
    d["tables"] = [dict(zip(["table", "parts", "partitions", "rows", "mb", "uncompressed_mb"], r)) for r in rows(
        "SELECT table, count(), uniqExact(partition), sum(rows), round(sum(bytes_on_disk)/1e6), round(sum(data_uncompressed_bytes)/1e6) FROM system.parts WHERE active AND database='shop' GROUP BY table ORDER BY table")]
    d["keys"] = [dict(zip(["table", "sorting_key", "partition_key"], r)) for r in rows("SELECT name, sorting_key, partition_key FROM system.tables WHERE database='shop' ORDER BY name")]
    d["column_types"] = [dict(zip(["table", "type", "columns"], r)) for r in rows("SELECT table, type, count() FROM system.columns WHERE database='shop' GROUP BY table, type ORDER BY table, type")]
    d["mutations_done"] = [r[0] for r in rows("SELECT command FROM system.mutations WHERE database='shop' AND is_done")]
    m = rows("SELECT table, command, parts_to_do, is_done, latest_fail_reason FROM system.mutations WHERE database='shop' AND NOT is_done")
    d["mutations_pending"] = [{"table": r[0], "command": r[1], "parts_to_do": r[2], "fail": re.sub(r"\s+", " ", r[4])[:160]} for r in m]
    d["top_queries"] = [dict(zip(["query", "runs", "avg_read_rows", "share_of_read_bytes_pct"], r)) for r in rows(
        """SELECT substringUTF8(normalizeQuery(any(query)), 1, 150), count(), round(avg(read_rows)), round(100 * sum(read_bytes) / sum(sum(read_bytes)) OVER (), 1)
           FROM system.query_log WHERE type='QueryFinish' AND query_kind='Select' AND has(databases, 'shop') GROUP BY normalized_query_hash ORDER BY sum(read_bytes) DESC LIMIT 5""")]
    d["tables_never_read"] = [r[0] for r in rows(
        """SELECT name FROM system.tables WHERE database='shop' AND concat('shop.', name) NOT IN
           (SELECT arrayJoin(tables) FROM system.query_log WHERE type='QueryFinish' AND query_kind='Select')""")]
    return d


def check_data():
    """Unica lettura di dati di business, da concordare prima: quanti importi mancano e se la copia li ha ancora."""
    k = "countIf(event_type = 'order')", "countIf(event_type = 'order' AND amount IS NULL)", "round(sumIf(toFloat64(amount), event_type = 'order'), 2)"
    r = {t: dict(zip(["orders", "orders_without_amount", "revenue"], rows(f"SELECT {', '.join(k)} FROM shop.{t}")[0])) for t in ("events", "events_backup_old")}
    r["missing_by_country"] = [list(x) for x in rows("SELECT country, count() FROM shop.events WHERE event_type = 'order' AND amount IS NULL GROUP BY country")]
    r["missing_revenue_pct"] = round((r["events"]["revenue"] / r["events_backup_old"]["revenue"] - 1) * 100, 2)
    return r


def health_check():
    """Le quattro query dello strumento gratuito, prese dal file pubblico così come sono."""
    sql = (ROOT / "public/downloads/clickhouse-health-check.sql").read_text()
    sql = "\n".join(x for x in sql.splitlines() if not x.startswith("--"))
    out = [c.raw_query(s).decode().strip() for s in sql.split(";") if s.strip()]
    # Sullo stesso server girano altri esperimenti: si tengono solo le tabelle di questo.
    lines = [x for x in "\n".join(out).splitlines() if x and json.loads(x).get("database", "shop") == "shop"]
    (HERE / "results/health-check.jsonl").write_text("\n".join(lines) + "\n")


def fix():
    cmd("KILL MUTATION WHERE database='shop' AND NOT is_done SYNC")
    cmd("""CREATE TABLE shop.events_new (event_id UUID, ts DateTime('UTC'), shop_id UInt32, country LowCardinality(String), event_type LowCardinality(String),
        amount Decimal(12,2), platform LowCardinality(String)) ENGINE = MergeTree PARTITION BY toYYYYMM(ts) ORDER BY (shop_id, ts)""")
    cmd("""INSERT INTO shop.events_new SELECT toUUID(assumeNotNull(event_id)), parseDateTimeBestEffort(assumeNotNull(ts), 'UTC'), toUInt32(assumeNotNull(shop_id)), assumeNotNull(country),
        assumeNotNull(event_type), toDecimal64(assumeNotNull(amount), 2), assumeNotNull(platform)
        FROM (SELECT * FROM shop.events WHERE NOT (event_type = 'order' AND country = 'SI')
              UNION ALL SELECT * FROM shop.events_backup_old WHERE event_type = 'order' AND country = 'SI')""", settings={"max_insert_threads": 4})
    cmd("OPTIMIZE TABLE shop.events_new FINAL")
    old = rows("SELECT count(), uniqExact(event_id), round(sum(toFloat64(amount)), 2) FROM shop.events_backup_old")[0]
    new = rows("SELECT count(), uniqExact(event_id), round(toFloat64(sum(amount)), 2) FROM shop.events_new")[0]
    assert old == new, (old, new)
    cmd("EXCHANGE TABLES shop.events AND shop.events_new")
    return {"rows": old[0], "distinct_event_id": old[1], "amount": old[2], "equal": True}


def main():
    out = {"clickhouse": c.server_version, "rows": N}
    t0 = time.time(); build(); print("build", round(time.time() - t0))
    before, v1 = measure("shop.events", False)
    break_mutations()
    out["diagnosis"] = diagnose(); health_check()
    out["data_check"] = check_data()
    out["before"] = before
    out["reconciliation"] = fix()
    out["after"], v2 = measure("shop.events", True)
    for k in v1:
        assert [tuple(str(x).rstrip("0").rstrip(".") if "." in str(x) else str(x) for x in r) for r in v1[k]] == [tuple(str(x).rstrip("0").rstrip(".") if "." in str(x) else str(x) for x in r) for r in v2[k]], (k, v1[k][:2], v2[k][:2])
    out["after_tables"] = [dict(zip(["table", "parts", "partitions", "mb"], r)) for r in rows(
        "SELECT table, count(), uniqExact(partition), round(sum(bytes_on_disk)/1e6) FROM system.parts WHERE active AND database='shop' AND table='events' GROUP BY table")]
    (HERE / "results/audit.json").write_text(json.dumps(out, indent=1, default=str, ensure_ascii=False))
    print(json.dumps(out, indent=1, default=str, ensure_ascii=False))
    cmd("DROP DATABASE shop SYNC")


if __name__ == "__main__":
    main()
