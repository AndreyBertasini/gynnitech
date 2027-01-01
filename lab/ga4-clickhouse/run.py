"""Esperimento GA4 -> ClickHouse. Tutto il dataset nasce in SQL da numeri interi: stesso seme, stessi dati."""
import json, statistics, sys, time
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "postgres-clickhouse"))
from run import ch  # noqa: E402  stesso client, stessa porta

SESSIONS, USERS, DAYS = 2_000_000, 600_000, 90
START = "2026-09-01"
LATE_SHARE = 3          # per cento degli eventi che arriva dopo il primo caricamento del giorno
DAY = "2026-11-20"      # giorno usato per le prove di ricarico

c = ch()
q = lambda s, **k: c.query(s, **k).result_rows
one = lambda s: q(s)[0][0]

# h(k) = numero pseudocasuale deterministico a partire dalla sessione s
SESS = f"""
SELECT number AS s,
  concat(toString(1000000000 + cityHash64('u', cityHash64('a', s) % {USERS}) % 1000000000), '.', toString(cityHash64('a', s) % {USERS})) AS user_pseudo_id,
  toUInt32(toUnixTimestamp(toDateTime('{START} 00:00:00', 'UTC'))) + cityHash64('d', s) % {DAYS} * 86400
    + toUInt32(intDiv((cityHash64('t1', s) % 86400) + (cityHash64('t2', s) % 86400), 2) + 14400) % 86400 AS started,
  3 + cityHash64('n', s) % 8 + if(cityHash64('m', s) % 10 = 0, 15, 0) AS n_events,
  ['google','google','google','(direct)','(direct)','facebook','newsletter','bing'][1 + cityHash64('c', s) % 8] AS source,
  ['cpc','organic','organic','(none)','(none)','paid_social','email','organic'][1 + cityHash64('c', s) % 8] AS medium,
  cityHash64('p', s) % 100 < 3 AS buys
FROM numbers({SESSIONS})"""

EVENTS = f"""
SELECT s, user_pseudo_id, toUInt32(started) AS ga_session_id, source, medium, e,
  toDateTime64(started, 6, 'UTC') + toIntervalSecond(e * (20 + cityHash64('g', s) % 60)) + toIntervalMicrosecond(cityHash64('us', s, e) % 1000000) AS event_time,
  multiIf(e = 0, 'session_start', e = n_events - 1 AND buys, 'purchase', e % 4 = 1, 'page_view', e % 4 = 2, 'scroll', e % 4 = 3, 'view_item', 'user_engagement') AS event_name,
  concat('https://shop.example/p/', toString(cityHash64('pg', s, e) % 5000)) AS page,
  if(event_name = 'purchase', toDecimal64(10 + (cityHash64('v', s) % 19000) / 100, 2), toDecimal64(0, 2)) AS revenue,
  cityHash64('late', s, e) % 100 < {LATE_SHARE} AS late
FROM ({SESS}) ARRAY JOIN range(n_events) AS e"""

PARAMS = """
  ['ga_session_id','page_location','source','medium','engagement_time_msec','ga_session_number'] AS `event_params.key`,
  [NULL, page, source, medium, NULL, NULL] AS `event_params.string_value`,
  [toInt64(ga_session_id), NULL, NULL, NULL, toInt64(cityHash64('eng', s, e) % 30000), toInt64(1 + s % 5)] AS `event_params.int_value`"""

DDL = [
    # Forma dell'export: i parametri restano un array di coppie chiave/valore.
    """CREATE OR REPLACE TABLE ga4_raw (event_date Date, event_time DateTime64(6, 'UTC'), event_name LowCardinality(String), user_pseudo_id String,
       event_params Nested(key LowCardinality(String), string_value Nullable(String), int_value Nullable(Int64)),
       purchase_revenue Decimal(12,2)) ENGINE = MergeTree PARTITION BY event_date ORDER BY (event_name, event_time)""",
    # Forma da interrogare: i parametri che servono diventano colonne.
    """CREATE OR REPLACE TABLE ga4_events (event_date Date, event_time DateTime64(6, 'UTC'), event_name LowCardinality(String), user_pseudo_id String,
       ga_session_id UInt32, source LowCardinality(String), medium LowCardinality(String), page_location String, purchase_revenue Decimal(12,2))
       ENGINE = MergeTree PARTITION BY event_date ORDER BY (event_name, user_pseudo_id, event_time)""",
]
P = lambda k, t: f"event_params.{t}_value[indexOf(event_params.key, '{k}')]"
FLATTEN = f"""SELECT event_date, event_time, event_name, user_pseudo_id, toUInt32(assumeNotNull({P('ga_session_id','int')})) AS ga_session_id,
  assumeNotNull({P('source','string')}) AS source, assumeNotNull({P('medium','string')}) AS medium,
  assumeNotNull({P('page_location','string')}) AS page_location, purchase_revenue FROM ga4_raw"""

KEY = "(user_pseudo_id, ga_session_id)"


def timed(sql):
    c.query(sql); ts = []
    for _ in range(5):
        t0 = time.perf_counter(); r = c.query(sql); ts.append((time.perf_counter() - t0) * 1000)
    return {"ms": round(statistics.median(ts), 1), "rows_read": int(r.summary["read_rows"]), "mb_read": round(int(r.summary["read_bytes"]) / 1e6, 1)}, r.result_rows


def main():
    out = {"clickhouse": c.server_version, "params": {"sessions": SESSIONS, "users": USERS, "days": DAYS, "late_share_pct": LATE_SHARE}}
    for d in DDL:
        c.command(d)
    big = {"max_partitions_per_insert_block": 200, "max_insert_threads": 4}
    c.command(f"INSERT INTO ga4_raw SELECT toDate(event_time) AS event_date, event_time, event_name, user_pseudo_id, {PARAMS}, revenue FROM ({EVENTS})", settings=big)
    c.command(f"INSERT INTO ga4_events {FLATTEN}", settings=big)
    for t in ("ga4_raw", "ga4_events"):
        c.command(f"OPTIMIZE TABLE {t} FINAL")
    out["events"] = one("SELECT count() FROM ga4_events")
    out["disk_mb"] = {t: one(f"SELECT round(sum(bytes_on_disk)/1e6) FROM system.parts WHERE active AND table='{t}' AND database=currentDatabase()") for t in ("ga4_raw", "ga4_events")}

    # 1. Tre modi di contare le sessioni
    pct = lambda v: round((v / SESSIONS - 1) * 100, 2)
    alone, pair = one("SELECT uniqExact(ga_session_id) FROM ga4_events"), one(f"SELECT uniqExact{KEY} FROM ga4_events")
    daily = one(f"SELECT sum(n) FROM (SELECT event_date, uniqExact{KEY} n FROM ga4_events GROUP BY event_date)")
    out["sessions"] = {"truth": SESSIONS, "ga_session_id_alone": [alone, pct(alone)], "user_plus_session": [pair, pct(pair)], "sum_of_daily": [daily, pct(daily)]}
    # Lo stesso errore con meno traffico: un decimo e un centesimo delle sessioni sugli stessi 90 giorni
    for k in (10, 100):
        n, a = q(f"SELECT uniqExact{KEY} n, uniqExact(ga_session_id) FROM ga4_events WHERE cityHash64('k', user_pseudo_id, ga_session_id) % {k} = 0")[0]
        out["sessions"][f"ga_session_id_alone_traffic_1_{k}"] = [n, a, round((a / n - 1) * 100, 2)]

    # 2. Il giorno arriva due volte: prima senza gli eventi in ritardo, poi completo
    day_src = f"SELECT event_date, event_time, event_name, user_pseudo_id, ga_session_id, source, medium, page_location, purchase_revenue FROM ga4_events WHERE event_date = '{DAY}'"
    late = f"cityHash64('late', user_pseudo_id, event_time) % 100 < {LATE_SHARE}"
    for t in ("day_append", "day_replace", "day_staging", "day_daily", "day_intraday"):
        c.command(f"CREATE OR REPLACE TABLE {t} AS ga4_events")
    for t in ("day_append", "day_replace"):
        c.command(f"INSERT INTO {t} {day_src} AND NOT ({late})")
    first = q("SELECT count(), sum(purchase_revenue) FROM day_append")[0]
    c.command(f"INSERT INTO day_append {day_src}")
    c.command(f"INSERT INTO day_staging {day_src}")
    for _ in range(2):  # due volte apposta: rieseguire non deve cambiare nulla
        c.command(f"ALTER TABLE day_replace REPLACE PARTITION '{DAY}' FROM day_staging")
    truth = q(f"SELECT count(), sum(purchase_revenue) FROM ({day_src})")[0]
    row = lambda r: {"events": r[0], "revenue": str(r[1]), "events_pct": round((r[0] / truth[0] - 1) * 100, 2), "revenue_pct": round((float(r[1]) / float(truth[1]) - 1) * 100, 2)}
    out["reload_day"] = {"day": DAY, "truth": row(truth), "first_load": row(first),
                         "append_again": row(q("SELECT count(), sum(purchase_revenue) FROM day_append")[0]),
                         "replace_partition_twice": row(q("SELECT count(), sum(purchase_revenue) FROM day_replace")[0])}
    # 3. Giornaliera + intraday dello stesso giorno (intraday ferma alle 18)
    c.command(f"INSERT INTO day_daily {day_src}")
    c.command(f"INSERT INTO day_intraday {day_src} AND toHour(event_time) < 18")
    out["daily_plus_intraday"] = row(q("SELECT count(), sum(purchase_revenue) FROM (SELECT * FROM day_daily UNION ALL SELECT * FROM day_intraday)")[0])

    # 4. Stesse domande, due forme della tabella
    raw_sess = f"(user_pseudo_id, {P('ga_session_id','int')})"
    queries = {
        "ricavi_per_canale": (f"SELECT concat({P('source','string')}, ' / ', {P('medium','string')}) ch, count() n, sum(purchase_revenue) FROM ga4_raw WHERE event_name='purchase' GROUP BY ch ORDER BY n DESC, ch",
                              "SELECT concat(source, ' / ', medium) ch, count() n, sum(purchase_revenue) FROM ga4_events WHERE event_name='purchase' GROUP BY ch ORDER BY n DESC, ch"),
        "pagine_piu_viste": (f"SELECT {P('page_location','string')} p, count() n FROM ga4_raw WHERE event_name='page_view' AND event_date >= '2026-11-01' GROUP BY p ORDER BY n DESC, p LIMIT 10",
                             "SELECT page_location p, count() n FROM ga4_events WHERE event_name='page_view' AND event_date >= '2026-11-01' GROUP BY p ORDER BY n DESC, p LIMIT 10"),
        "sessioni_per_canale": (f"SELECT {P('medium','string')} m, uniqExact{raw_sess} n FROM ga4_raw GROUP BY m ORDER BY m",
                                f"SELECT medium m, uniqExact{KEY} n FROM ga4_events GROUP BY m ORDER BY m"),
    }
    out["queries"] = {}
    for name, (a, b) in queries.items():
        ra, va = timed(a); rb, vb = timed(b)
        assert [tuple(map(str, x)) for x in va] == [tuple(map(str, x)) for x in vb], name
        out["queries"][name] = {"raw": ra, "flat": rb}
    for t in ("day_append", "day_replace", "day_staging", "day_daily", "day_intraday"):
        c.command(f"DROP TABLE {t}")
    (HERE / "results/ga4.json").write_text(json.dumps(out, indent=1, default=str))
    print(json.dumps(out, indent=1, default=str))


if __name__ == "__main__":
    main()
