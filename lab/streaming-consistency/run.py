#!/usr/bin/env python3
"""Scenari di consistenza Kafka -> ClickHouse. Uso: python3 run.py <scenario...|all>

Ogni scenario parte da database e topic nuovi e scrive results/<scenario>.json.
La verità di riferimento viene dal generatore, non da ClickHouse.
"""
import json
import os
import platform
import random
import statistics
import subprocess
import sys
import time
import uuid
from decimal import Decimal

import requests
from confluent_kafka import Producer
from confluent_kafka.admin import AdminClient, NewTopic

from generator import encode, events

HERE = os.path.dirname(os.path.abspath(__file__))
CH = "http://localhost:8123/"
AUTH = ("lab", "lab-local-only")
BROKER = "localhost:9092"
PARTITIONS = 4
N = int(os.environ.get("LAB_EVENTS", 1_000_000))
SEED = 42


def q(sql, **settings):
    r = requests.post(CH, params=settings, data=sql.encode(), auth=AUTH, timeout=900)
    if r.status_code != 200:
        raise RuntimeError(f"{r.text.strip()}\nSQL: {sql}")
    return r.text.strip()


def rows(sql, **settings):
    text = q(sql + " FORMAT JSONEachRow", output_format_json_quote_64bit_integers=0,
             output_format_json_quote_decimals=1, **settings)
    return [json.loads(line) for line in text.splitlines()]


def compose(*args):
    return subprocess.run(["docker", "compose", *args], cwd=HERE, check=True,
                          capture_output=True, text=True).stdout


def wait_clickhouse():
    for _ in range(120):
        try:
            q("SELECT 1")
            return
        except (requests.RequestException, RuntimeError):
            time.sleep(0.5)
    raise RuntimeError("ClickHouse non risponde")


def new_topic(name):
    admin = AdminClient({"bootstrap.servers": BROKER})
    if name in admin.list_topics(timeout=20).topics:
        admin.delete_topics([name])[name].result()
        time.sleep(2)
    admin.create_topics([NewTopic(name, num_partitions=PARTITIONS, replication_factor=1)])[name].result()


def produce(topic, payloads):
    """Invia (chiave, valore); partizione = order_id % PARTITIONS, quindi stabile."""
    p = Producer({"bootstrap.servers": BROKER, "enable.idempotence": True, "linger.ms": 50,
                  "queue.buffering.max.messages": 500000})
    sent = 0
    for key, value in payloads:
        while True:
            try:
                p.produce(topic, value=value, partition=key % PARTITIONS)
                break
            except BufferError:
                p.poll(0.5)
        sent += 1
        if sent % 20000 == 0:
            p.poll(0)
    if p.flush(120):
        raise RuntimeError("messaggi non consegnati")
    return sent


def setup(db, topic, group, extra_settings=""):
    q(f"DROP DATABASE IF EXISTS {db} SYNC")
    q(f"CREATE DATABASE {db}")
    q(f"""CREATE TABLE {db}.queue (event_id UUID, order_id UInt64, country LowCardinality(String),
          amount Decimal(12,2), event_time DateTime('UTC'))
          ENGINE = Kafka SETTINGS kafka_broker_list='kafka:19092', kafka_topic_list='{topic}',
          kafka_group_name='{group}', kafka_format='JSONEachRow', kafka_num_consumers=1,
          kafka_max_block_size=65536, kafka_flush_interval_ms=1000{extra_settings}""")
    cols = ("event_id UUID, order_id UInt64, country LowCardinality(String), amount Decimal(12,2), "
            "event_time DateTime('UTC')")
    # 1) copia grezza con la posizione Kafka, 2) stato deduplicato, 3) aggregato per la dashboard
    q(f"CREATE TABLE {db}.raw ({cols}, k_partition UInt64, k_offset UInt64) ENGINE = MergeTree ORDER BY (k_partition, k_offset)")
    q(f"CREATE TABLE {db}.dedup ({cols}) ENGINE = ReplacingMergeTree PARTITION BY toYYYYMM(event_time) ORDER BY (event_time, event_id)")
    q(f"CREATE TABLE {db}.daily (day Date, orders UInt64, revenue Decimal(18,2)) ENGINE = SummingMergeTree ORDER BY day")


def attach_views(db):
    base = "event_id, order_id, country, amount, event_time"
    q(f"CREATE MATERIALIZED VIEW {db}.mv_raw TO {db}.raw AS SELECT {base}, _partition AS k_partition, _offset AS k_offset FROM {db}.queue")
    q(f"CREATE MATERIALIZED VIEW {db}.mv_dedup TO {db}.dedup AS SELECT {base} FROM {db}.queue")
    q(f"CREATE MATERIALIZED VIEW {db}.mv_daily TO {db}.daily AS SELECT toDate(event_time) AS day, count() AS orders, sum(amount) AS revenue FROM {db}.queue GROUP BY day")


def lag(group):
    out = compose("exec", "-T", "kafka", "/opt/kafka/bin/kafka-consumer-groups.sh",
                  "--bootstrap-server", "kafka:19092", "--describe", "--group", group)
    values = [line.split()[5] for line in out.splitlines() if line.startswith(group)]
    if len(values) < PARTITIONS or "-" in values:
        return None
    return sum(map(int, values))


def drain(db, group, timeout=600):
    """Aspetta lag zero e conteggio fermo."""
    end = time.time() + timeout
    last = None
    while time.time() < end:
        now = q(f"SELECT count() FROM {db}.raw")
        if now == last and lag(group) == 0:
            return
        last = now
        time.sleep(3)
    raise RuntimeError(f"consumo non completato: lag={lag(group)}")


def truth(n=N):
    total, count = Decimal(0), 0
    for e in events(n, SEED):
        total += Decimal(e["amount"])
        count += 1
    return {"orders": count, "revenue": str(total)}


def one(sql):
    r = rows(sql)[0]
    return {"orders": int(r["orders"]), "revenue": str(Decimal(str(r["revenue"])))}


def measure(db, t):
    views = {
        "raw": f"SELECT count() AS orders, sum(amount) AS revenue FROM {db}.raw",
        "dedup_senza_final": f"SELECT count() AS orders, sum(amount) AS revenue FROM {db}.dedup",
        "dedup_con_final": f"SELECT count() AS orders, sum(amount) AS revenue FROM {db}.dedup FINAL",
        "aggregato_mv": f"SELECT sum(orders) AS orders, sum(revenue) AS revenue FROM {db}.daily",
    }
    out = {}
    for name, sql in views.items():
        v = one(sql)
        v["errore_ordini"] = v["orders"] - t["orders"]
        v["errore_ricavi_pct"] = float(round((Decimal(v["revenue"]) - Decimal(t["revenue"])) / Decimal(t["revenue"]) * 100, 4))
        out[name] = v
    return out


def offsets_report(db):
    """Riconciliazione per posizione: distingue riconsegna, doppio invio e buchi."""
    r = rows(f"""SELECT count() AS righe, uniqExact(k_partition, k_offset) AS posizioni,
                 uniqExact(event_id) AS eventi FROM {db}.raw""")[0]
    gaps = q(f"""SELECT sum(mx - mn + 1 - n) FROM (SELECT min(k_offset) mn, max(k_offset) mx,
                 uniqExact(k_offset) n FROM {db}.raw GROUP BY k_partition)""")
    return {"righe_riconsegnate": r["righe"] - r["posizioni"],
            "messaggi_doppi_dal_produttore": r["posizioni"] - r["eventi"],
            "offset_mancanti": int(gaps), "eventi_distinti": r["eventi"]}


def payloads(n=N, dup_rate=0.0):
    """Eventi in ordine; con dup_rate>0 alcuni vengono rispediti fino a metà flusso dopo (quindi spesso in un altro blocco di insert)."""
    rng = random.Random(SEED + 1)
    pending = {}
    for i, e in enumerate(events(n, SEED)):
        item = (e["order_id"], encode(e))
        yield item
        if rng.random() < dup_rate:
            pending.setdefault(i + rng.randint(1, n // 2), []).append(item)
        for late in pending.pop(i, []):
            yield late
    for k in sorted(pending):
        yield from pending[k]


def start(name, stream):
    db, topic, group = f"s_{name}", f"t_{name}", f"g_{name}_{int(time.time())}"
    new_topic(topic)
    sent = produce(topic, stream)
    setup(db, topic, group)
    return db, topic, group, sent


def scenario_baseline(t):
    db, _, group, sent = start("baseline", payloads())
    t0 = time.time()
    attach_views(db)
    drain(db, group)
    return {"inviati": sent, "secondi_drain_approssimati": round(time.time() - t0, 1),
            "viste": measure(db, t), "offset": offsets_report(db)}


def scenario_producer_duplicates(t):
    db, _, group, sent = start("dups", payloads(dup_rate=0.02))
    q("SYSTEM STOP MERGES")
    try:
        attach_views(db)
        drain(db, group)
        before = measure(db, t)
    finally:
        q("SYSTEM START MERGES")
    for table in ("raw", "dedup", "daily"):
        q(f"OPTIMIZE TABLE {db}.{table} FINAL")
    return {"inviati": sent, "prima_del_merge": before, "dopo_optimize_final": measure(db, t),
            "offset": offsets_report(db)}


def scenario_replay(t):
    db, topic, group, _ = start("replay", payloads())
    attach_views(db)
    drain(db, group)
    q(f"DETACH TABLE {db}.queue")
    time.sleep(3)
    back = N // 10  # riavvolge il 10% di ogni partizione
    compose("exec", "-T", "kafka", "/opt/kafka/bin/kafka-consumer-groups.sh", "--bootstrap-server",
            "kafka:19092", "--group", group, "--topic", topic, "--reset-offsets",
            "--shift-by", str(-back // PARTITIONS), "--execute")
    q(f"ATTACH TABLE {db}.queue")
    drain(db, group)
    after = {"viste": measure(db, t), "offset": offsets_report(db), "messaggi_riletti": back}
    # Recovery: consumo fermo, ricostruzione dalla tabella deduplicata, scambio, consumo di nuovo attivo.
    q(f"DETACH TABLE {db}.queue PERMANENTLY")
    t0 = time.time()
    q(f"CREATE TABLE {db}.daily_new AS {db}.daily")
    q(f"INSERT INTO {db}.daily_new SELECT toDate(event_time), count(), sum(amount) FROM {db}.dedup FINAL GROUP BY 1")
    q(f"EXCHANGE TABLES {db}.daily AND {db}.daily_new")
    after["ricostruzione_secondi"] = round(time.time() - t0, 3)
    after["dopo_ricostruzione"] = measure(db, t)["aggregato_mv"]
    # I messaggi arrivati durante la ricostruzione devono finire nella tabella scambiata.
    q(f"ATTACH TABLE {db}.queue")
    before = int(q(f"SELECT sum(orders) FROM {db}.daily"))
    extra = 1000
    produce(topic, ((i, encode({"event_id": str(uuid.UUID(int=i, version=4)), "order_id": N + i, "country": "IT",
                                "amount": "1.00", "event_time": "2026-01-07 12:00:00"})) for i in range(extra)))
    drain(db, group)
    after["nuovi_eventi_dopo_scambio"] = {"inviati": extra, "arrivati_in_daily": int(q(f"SELECT sum(orders) FROM {db}.daily")) - before}
    return after


def crash_once(t, signal, i):
    db, _, group, _ = start(f"{signal.lower()}{i}", payloads())
    target = int(N * random.Random(100 + i).uniform(0.15, 0.7))
    attach_views(db)
    while int(q(f"SELECT count() FROM {db}.raw")) < target:
        time.sleep(0.02)
    at = int(q(f"SELECT count() FROM {db}.raw"))
    compose("kill", "-s", signal, "clickhouse") if signal == "KILL" else compose("stop", "clickhouse")
    t0 = time.time()
    compose("start", "clickhouse")
    wait_clickhouse()
    up = time.time() - t0
    drain(db, group)
    return {"righe_al_guasto": at, "secondi_al_primo_select": round(up, 1),
            "viste": measure(db, t), "offset": offsets_report(db)}


def scenario_crash(t):
    return {"segnale": "SIGKILL", "prove": [crash_once(t, "KILL", i) for i in range(10)]}


def scenario_restart(t):
    return {"segnale": "SIGTERM (stop ordinato)", "prove": [crash_once(t, "TERM", i) for i in range(5)]}


def scenario_dedup_mv(t):
    """Stesso consumo senza guasti, con deduplicate_blocks_in_dependent_materialized_views=1 nel profilo."""
    profile = "/etc/clickhouse-server/users.d/lab_dedup_mv.xml"
    xml = ("<clickhouse><profiles><default><deduplicate_blocks_in_dependent_materialized_views>1"
           "</deduplicate_blocks_in_dependent_materialized_views></default></profiles></clickhouse>")
    errors = ("SELECT ifNull(sum(value), 0) FROM system.errors WHERE name='LOGICAL_ERROR'")
    compose("exec", "-T", "clickhouse", "sh", "-c", f"echo '{xml}' > {profile}")
    try:
        q("SYSTEM RELOAD CONFIG")
        before = int(q(errors))
        db, _, group, sent = start("dedupmv", payloads())
        for table in ("raw", "dedup", "daily"):
            q(f"ALTER TABLE {db}.{table} MODIFY SETTING non_replicated_deduplication_window = 1000")
        attach_views(db)
        time.sleep(180)
        out = {"inviati": sent, "secondi_osservati": 180, "righe_raw": int(q(f"SELECT count() FROM {db}.raw")),
               "lag": lag(group), "logical_error": int(q(errors)) - before}
        q(f"DROP DATABASE {db} SYNC")
        return out
    finally:
        compose("exec", "-T", "clickhouse", "rm", "-f", profile)
        q("SYSTEM RELOAD CONFIG")


def scenario_crash_window(t):
    """Allarga di proposito la finestra tra scrittura e commit con una view lenta, poi SIGKILL.

    Due bracci: default; finestra di deduplica dei blocchi sulle tabelle.
    """
    out = {"segnale": "SIGKILL", "nota": "guasto provocato: una view con sleep(2.5) per blocco ritarda il commit", "bracci": {}}
    for arm in ("default", "solo_finestra"):
        trials = []
        for i in range(4):
            db, _, group, _ = start(f"win_{arm}{i}", payloads())
            if arm != "default":
                for table in ("raw", "dedup", "daily"):
                    q(f"ALTER TABLE {db}.{table} MODIFY SETTING non_replicated_deduplication_window = 1000")
            q(f"CREATE TABLE {db}.sink (x UInt8) ENGINE = Null")
            attach_views(db)
            q(f"CREATE MATERIALIZED VIEW {db}.mv_zz_slow TO {db}.sink AS SELECT sleep(2.5) AS x FROM (SELECT count() AS c FROM {db}.queue)")
            target = int(N * random.Random(200 + i).uniform(0.1, 0.5))
            while int(q(f"SELECT count() FROM {db}.raw")) < target:
                time.sleep(0.05)
            # cosa risulta scritto nelle tre tabelle un attimo prima del SIGKILL
            snap = rows(f"SELECT (SELECT count() FROM {db}.raw) AS raw, (SELECT count() FROM {db}.dedup) AS dedup, "
                        f"(SELECT sum(orders) FROM {db}.daily) AS aggregato")[0]
            compose("kill", "-s", "KILL", "clickhouse")
            compose("start", "clickhouse")
            wait_clickhouse()
            drain(db, group)
            trials.append({"scritto_al_guasto": snap, "viste": measure(db, t), "offset": offsets_report(db)})
            q(f"DROP DATABASE {db} SYNC")
        out["bracci"][arm] = trials
    return out


def scenario_schema_drift(t):
    """L'1% dei messaggi arriva con 'amount' rinominato in 'amount_eur'."""
    def drifted():
        for e in events(N, SEED):
            if e["order_id"] % 100 == 0:
                e["amount_eur"] = e.pop("amount")
            yield e["order_id"], encode(e)

    out = {"messaggi_con_campo_rinominato": N // 100}
    db, _, group, _ = start("drift", drifted())
    attach_views(db)
    drain(db, group)
    out["default"] = {"viste": measure(db, t), "righe_con_amount_zero": int(q(f"SELECT count() FROM {db}.raw WHERE amount = 0")),
                      "input_format_skip_unknown_fields": q("SELECT value FROM system.settings WHERE name='input_format_skip_unknown_fields'")}
    # Contromisura: rifiuta i campi sconosciuti e manda i messaggi errati in una coda di scarto.
    db, topic, group = "s_drift_strict", "t_drift", f"g_strict_{int(time.time())}"
    setup(db, topic, group, ", kafka_handle_error_mode='stream', input_format_skip_unknown_fields=0")
    q(f"CREATE TABLE {db}.dead (k_partition UInt64, k_offset UInt64, error String, message String) ENGINE = MergeTree ORDER BY (k_partition, k_offset)")
    q(f"CREATE MATERIALIZED VIEW {db}.mv_dead TO {db}.dead AS SELECT _partition AS k_partition, _offset AS k_offset, _error AS error, _raw_message AS message FROM {db}.queue WHERE length(_error) > 0")
    q(f"CREATE MATERIALIZED VIEW {db}.mv_raw TO {db}.raw AS SELECT event_id, order_id, country, amount, event_time, _partition AS k_partition, _offset AS k_offset FROM {db}.queue WHERE length(_error) = 0")
    last = None
    while True:
        now = q(f"SELECT (SELECT count() FROM {db}.raw), (SELECT count() FROM {db}.dead)")
        if now == last and lag(group) == 0:
            break
        last = now
        time.sleep(3)
    good = int(q(f"SELECT count() FROM {db}.raw"))
    dead = int(q(f"SELECT count() FROM {db}.dead"))
    out["strict"] = {"righe_valide": good, "righe_in_scarto": dead, "persi_senza_traccia": N - good - dead,
                     "righe_con_amount_zero": int(q(f"SELECT count() FROM {db}.raw WHERE amount = 0")),
                     "esempio_errore": q(f"SELECT substring(error, 1, 160) FROM {db}.dead LIMIT 1")}
    return out


def scenario_final_cost(_):
    """Costo di lettura delle tre strategie di deduplica, con e senza merge eseguiti."""
    out = {"ripetizioni": 30, "riscaldamento": 3, "duplicati": "2%", "cache": "calda", "misure": []}
    queries = {
        "senza_dedup": "SELECT toDate(event_time) d, count(), sum(amount) FROM s_cost.t GROUP BY d",
        "final": "SELECT toDate(event_time) d, count(), sum(amount) FROM s_cost.t FINAL GROUP BY d",
        "limit_1_by": "SELECT toDate(event_time) d, count(), sum(amount) FROM (SELECT event_id, event_time, amount FROM s_cost.t LIMIT 1 BY event_id) GROUP BY d",
    }
    for n in (1_000_000, 10_000_000):
        q("DROP DATABASE IF EXISTS s_cost SYNC")
        q("CREATE DATABASE s_cost")
        q("CREATE TABLE s_cost.t (event_id UUID, event_time DateTime('UTC'), amount Decimal(12,2)) ENGINE = ReplacingMergeTree PARTITION BY toYYYYMM(event_time) ORDER BY (event_time, event_id)")
        src = (f"SELECT reinterpretAsUUID(MD5(toString(number))) AS event_id, "
               f"toDateTime('2026-01-01 00:00:00','UTC') + intDiv(number*604800, {n}) AS event_time, "
               f"toDecimal64(5 + (cityHash64(number) % 49500)/100, 2) AS amount FROM numbers({n})")
        q("SYSTEM STOP MERGES s_cost.t")
        q(f"INSERT INTO s_cost.t {src}", max_insert_threads=4)
        q(f"INSERT INTO s_cost.t {src} WHERE number % 50 = 0")
        for state in ("non_unito", "dopo_optimize"):
            if state == "dopo_optimize":
                q("SYSTEM START MERGES s_cost.t")
                q("OPTIMIZE TABLE s_cost.t FINAL")
            parts = int(q("SELECT count() FROM system.parts WHERE database='s_cost' AND table='t' AND active"))
            for name, sql in queries.items():
                times, tag = [], f"cost-{n}-{state}-{name}-{int(time.time())}"
                for i in range(33):
                    r = requests.post(CH, params={"use_query_cache": 0, "wait_end_of_query": 1, "query_id": f"{tag}-{i}"}, data=(sql + " FORMAT Null").encode(), auth=AUTH, timeout=900)
                    r.raise_for_status()
                    summary = json.loads(r.headers["X-ClickHouse-Summary"])
                    if i >= 3:
                        times.append(int(summary["elapsed_ns"]) / 1e6)
                times.sort()
                q("SYSTEM FLUSH LOGS")
                peak = int(q(f"SELECT max(memory_usage) FROM system.query_log WHERE type='QueryFinish' AND query_id LIKE '{tag}-%'"))
                out["misure"].append({"righe_uniche": n, "stato": state, "parti": parts, "query": name,
                                      "mediana_ms": round(statistics.median(times), 1), "p95_ms": round(times[28], 1),
                                      "memoria_picco_mib": round(peak / 2**20, 1), "campioni_ms": [round(x, 1) for x in times]})
    return out


SCENARIOS = {f.__name__[len("scenario_"):]: f for f in (
    scenario_baseline, scenario_producer_duplicates, scenario_replay, scenario_crash,
    scenario_restart, scenario_dedup_mv, scenario_crash_window, scenario_schema_drift, scenario_final_cost)}


def environment():
    cpu = next((l.split(":")[1].strip() for l in open("/proc/cpuinfo") if l.startswith("model name")), "?")
    mem = int(open("/proc/meminfo").readline().split()[1]) // 2**20
    return {"cpu": cpu, "vcpu": os.cpu_count(), "ram_gib": mem, "kernel": platform.release(),
            "clickhouse": q("SELECT version()"), "kafka": "4.1.0 (KRaft, 1 broker)",
            "python": platform.python_version(), "eventi": N, "seed": SEED, "partizioni": PARTITIONS}


def main():
    names = list(SCENARIOS) if sys.argv[1:] in ([], ["all"]) else sys.argv[1:]
    wait_clickhouse()
    t = truth()
    for name in names:
        t0 = time.time()
        result = {"scenario": name, "ambiente": environment(), "verita": t,
                  "eseguito_utc": time.strftime("%Y-%m-%d %H:%M", time.gmtime()), "risultato": SCENARIOS[name](t)}
        with open(os.path.join(HERE, "results", f"{name}.json"), "w") as f:
            json.dump(result, f, indent=1, ensure_ascii=False)
        print(f"{name}: ok in {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
