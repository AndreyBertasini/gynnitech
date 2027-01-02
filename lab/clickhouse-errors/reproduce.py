#!/usr/bin/env python3
"""Provoca dodici errori di ClickHouse, applica la soluzione e controlla che funzioni.

Scrive results/errors.json: le pagine /clickhouse/errori/ leggono da lì SQL, messaggi e numeri.
Per riprodurre in pochi secondi alcuni limiti sono abbassati; le pagine lo dicono.
Solo libreria standard. Eseguire solo su un server di prova.
"""
import http.client
import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

URL = "http://localhost:8126/"
ADMIN = ("lab", "lab-local-only")
OUT = Path(__file__).parent / "results" / "errors.json"


class ChError(Exception):
    def __init__(self, code, text):
        super().__init__(text)
        self.code, self.text = code, text


def run(sql, user=ADMIN, **settings):
    req = urllib.request.Request(URL + "?" + urllib.parse.urlencode({"database": "errori", **settings}), data=sql.encode(),
                                 headers={"X-ClickHouse-User": user[0], "X-ClickHouse-Key": user[1]})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read().decode().strip()
    except urllib.error.HTTPError as e:
        raise ChError(int(e.headers.get("X-ClickHouse-Exception-Code", 0)), e.read().decode().strip()) from None


def wait():
    for _ in range(60):
        try:
            return run("SELECT 1", database="default")
        except (OSError, http.client.HTTPException):
            time.sleep(1)
    raise SystemExit("ClickHouse non risponde sulla porta 8126")


def clean(text):
    """Il messaggio com'è, senza il prefisso di trasporto, la versione finale e l'UUID casuale delle tabelle."""
    text = text.split("DB::Exception: ", 1)[-1]
    text = re.sub(r"\s*\(version .*\)\s*$", "", text)
    text = re.sub(r" \([0-9a-f]{8}-[0-9a-f-]{27}\)", "", text)
    return text.strip()


def fail(sql, code, user=ADMIN, **settings):
    try:
        run(sql, user, **settings)
    except ChError as e:
        assert e.code == code, f"atteso {code}, arrivato {e.code}: {e.text[:400]}"
        return clean(e.text)
    raise AssertionError(f"doveva fallire: {sql}")


def table(sql, user=ADMIN, **settings):
    return run(sql + "\nFORMAT TabSeparatedWithNames", user, **settings)


def read_rows(sql):
    """Righe lette dalla query, dal query_log."""
    qid = f"q{time.time_ns()}"
    run(sql, query_id=qid)
    run("SYSTEM FLUSH LOGS")
    return int(run(f"SELECT read_rows FROM system.query_log WHERE query_id = '{qid}' AND type = 'QueryFinish'"))


CASES = []


def case(slug, code, name, sql, message, fix, check, **extra):
    CASES.append({"slug": slug, "code": code, "name": name, "sql": sql, "message": message, "fix": fix, "check": check, **extra})
    print(f"ok {name}")


def too_many_parts():
    run("CREATE TABLE eventi (ts DateTime, utente UInt32) ENGINE = MergeTree ORDER BY ts SETTINGS parts_to_delay_insert = 0, parts_to_throw_insert = 5")
    run("SYSTEM STOP MERGES eventi")
    sql = "INSERT INTO eventi VALUES (now(), 1)"
    for _ in range(5):
        run(sql)
    msg = fail(sql, 252)
    diag = "SELECT table, partition, count() AS parti_attive\nFROM system.parts\nWHERE active AND database = 'errori' AND table = 'eventi'\nGROUP BY table, partition"
    before = table(diag)
    run("SYSTEM START MERGES eventi")
    run("OPTIMIZE TABLE eventi FINAL")
    # Cento insert di una riga in parallelo, raccolte dal server in poche parti.
    fix = "INSERT INTO eventi SETTINGS async_insert = 1, wait_for_async_insert = 1,\n    async_insert_use_adaptive_busy_timeout = 0, async_insert_busy_timeout_max_ms = 1000\nVALUES (now(), 1)"
    threads = [threading.Thread(target=run, args=(fix,)) for _ in range(100)]
    [t.start() for t in threads]
    [t.join() for t in threads]
    run("SYSTEM FLUSH LOGS")
    new_parts = int(run("SELECT count() FROM system.part_log WHERE database = 'errori' AND table = 'eventi' AND event_type = 'NewPart'")) - 5
    rows = int(run("SELECT count() FROM eventi"))
    assert rows == 105 and new_parts < 20, (rows, new_parts)
    case("too-many-parts", 252, "TOO_MANY_PARTS", sql, msg, [fix], {"sql": diag, "result": before},
         facts={"limit": 5, "inserts": 100, "rows": rows, "new_parts": new_parts})


def too_many_partitions():
    run("CREATE TABLE vendite (giorno Date, id UInt32) ENGINE = MergeTree PARTITION BY id ORDER BY giorno")
    sql = "INSERT INTO vendite SELECT toDate('2026-01-01') + number % 60, number FROM numbers(1000)"
    msg = fail(sql, 252)
    fix = ["CREATE TABLE vendite_mese (giorno Date, id UInt32)\nENGINE = MergeTree PARTITION BY toYYYYMM(giorno) ORDER BY (giorno, id)",
           "INSERT INTO vendite_mese SELECT toDate('2026-01-01') + number % 60, number FROM numbers(1000)"]
    [run(s) for s in fix]
    check = "SELECT partition, count() AS parti, sum(rows) AS righe\nFROM system.parts\nWHERE active AND database = 'errori' AND table = 'vendite_mese'\nGROUP BY partition ORDER BY partition"
    case("too-many-partitions", 252, "TOO_MANY_PARTS", sql, msg, fix, {"sql": check, "result": table(check)})


def memory_limit():
    sql = "SELECT number % 3000000 AS k, count(), uniqExact(number)\nFROM numbers(6000000)\nGROUP BY k\nFORMAT Null\nSETTINGS max_memory_usage = 200000000,\n    max_bytes_ratio_before_external_group_by = 0, max_bytes_before_external_group_by = 0"
    msg = fail(sql, 241)
    fix = sql.replace("max_bytes_before_external_group_by = 0", "max_bytes_before_external_group_by = 60000000, max_threads = 2")
    qid = f"m{time.time_ns()}"
    run(fix, query_id=qid)
    run("SYSTEM FLUSH LOGS")
    check = "SELECT formatReadableSize(memory_usage) AS picco,\n    ProfileEvents['ExternalAggregationWritePart'] AS scritture_su_disco\nFROM system.query_log\nWHERE query_id = '<id della query>' AND type = 'QueryFinish'"
    res = table(check.replace("<id della query>", qid))
    assert not res.endswith("\t0"), res
    case("memory-limit-exceeded", 241, "MEMORY_LIMIT_EXCEEDED", sql, msg, [fix], {"sql": check, "result": res}, facts={"limit_bytes": 200000000})


def timeout():
    run("CREATE TABLE log (ts DateTime, utente UInt32, ms UInt32) ENGINE = MergeTree ORDER BY (utente, ts)")
    run("INSERT INTO log SELECT toDateTime('2026-01-01 00:00:00') + number % 31536000, number % 100000, number % 500 FROM numbers(20000000)")
    run("OPTIMIZE TABLE log FINAL")
    sql = "SELECT uniqExact(cityHash64(toString(ts), toString(utente)))\nFROM log\nSETTINGS max_execution_time = 0.1"
    msg = fail(sql, 159)
    full, keyed = "SELECT count() FROM log WHERE ms > 10", "SELECT count() FROM log WHERE utente = 42"
    a, b = read_rows(full), read_rows(keyed)
    assert b < a / 100, (a, b)
    case("timeout-exceeded", 159, "TIMEOUT_EXCEEDED", sql, msg, [keyed], {"sql": "EXPLAIN indexes = 1\n" + keyed, "result": table("EXPLAIN indexes = 1 " + keyed)},
         facts={"rows_without_key": a, "rows_with_key": b})


def too_many_queries():
    run("CREATE USER IF NOT EXISTS dashboard IDENTIFIED BY 'prova-locale' SETTINGS max_concurrent_queries_for_user = 2")
    user, sql = ("dashboard", "prova-locale"), "SELECT sleep(1)"
    busy = [threading.Thread(target=run, args=("SELECT sleep(3)", user), kwargs={"database": "default"}) for _ in range(2)]
    [t.start() for t in busy]
    time.sleep(0.8)
    msg = fail(sql, 202, user, database="default")
    diag = "SELECT user, count() AS in_corso, max(round(elapsed, 1)) AS secondi\nFROM system.processes\nWHERE user = 'dashboard'\nGROUP BY user"
    during = table(diag)
    [t.join() for t in busy]
    assert run(sql, user, database="default") == "0"
    fix = "ALTER USER dashboard SETTINGS max_concurrent_queries_for_user = 10"
    run(fix)
    case("too-many-simultaneous-queries", 202, "TOO_MANY_SIMULTANEOUS_QUERIES", sql, msg, [fix], {"sql": diag, "result": during}, facts={"limit": 2})


def not_an_aggregate():
    run("CREATE TABLE ordini (paese String, canale String, importo Decimal(10, 2), creato_il DateTime) ENGINE = MergeTree ORDER BY creato_il")
    run("INSERT INTO ordini VALUES ('IT','web',10,'2026-01-01 10:00:00'), ('IT','app',20,'2026-01-02 10:00:00'), ('DE','web',30,'2026-01-03 10:00:00')")
    sql = "SELECT paese, canale, sum(importo)\nFROM ordini\nGROUP BY paese"
    msg = fail(sql, 215)
    fix = ["SELECT paese, canale, sum(importo) AS ricavi\nFROM ordini\nGROUP BY paese, canale\nORDER BY paese, canale",
           "SELECT paese, any(canale) AS un_canale, sum(importo) AS ricavi\nFROM ordini\nGROUP BY paese\nORDER BY paese"]
    run(fix[1])
    case("not-an-aggregate", 215, "NOT_AN_AGGREGATE", sql, msg, fix, {"sql": fix[0], "result": table(fix[0])})


def unknown_identifier():
    sql = "SELECT paese, sum(import) AS ricavi\nFROM ordini\nGROUP BY paese"
    msg = fail(sql, 47)
    fix = "SELECT paese, sum(importo) AS ricavi\nFROM ordini\nGROUP BY paese\nORDER BY paese"
    case("unknown-identifier", 47, "UNKNOWN_IDENTIFIER", sql, msg, [fix], {"sql": "DESCRIBE TABLE ordini", "result": table("SELECT name, type FROM system.columns WHERE database = 'errori' AND table = 'ordini'")}, after=table(fix))


def unknown_table():
    sql = "SELECT count() FROM ordine"
    msg = fail(sql, 60)
    check = "SELECT database, name\nFROM system.tables\nWHERE name ILIKE 'ordin%'\nORDER BY database, name"
    assert run("SELECT count() FROM errori.ordini", database="default") == "3"
    case("unknown-table", 60, "UNKNOWN_TABLE", sql, msg, ["SELECT count() FROM errori.ordini"], {"sql": check, "result": table(check)})


def decimal_comma():
    sql = "SELECT CAST('1.234,50' AS Decimal(10, 2))"
    msg = fail(sql, 6)
    fix = "SELECT toDecimal64(replaceOne(replaceAll('1.234,50', '.', ''), ',', '.'), 2) AS importo"
    assert run(fix) == "1234.5", run(fix)
    # Lo stesso con un CSV italiano: punto e virgola tra i campi, virgola per i decimali.
    run("CREATE TABLE listino (articolo String, prezzo Decimal(10, 2)) ENGINE = MergeTree ORDER BY articolo")
    load = "INSERT INTO listino\nSELECT articolo, toDecimal64(replaceOne(replaceAll(prezzo, '.', ''), ',', '.'), 2)\nFROM input('articolo String, prezzo String')\nSETTINGS format_csv_delimiter = ';'\nFORMAT CSV\n\"penna\";\"1,20\"\n\"scrivania\";\"1.234,50\""
    run(load)
    check = "SELECT articolo, prezzo\nFROM listino\nORDER BY articolo"
    res = table(check)
    assert res.endswith("scrivania\t1234.5"), res
    case("cannot-parse-text", 6, "CANNOT_PARSE_TEXT", sql, msg, [fix, load], {"sql": check, "result": res})


def illegal_type():
    run("CREATE TABLE grezzi (importo String) ENGINE = MergeTree ORDER BY tuple()")
    run("INSERT INTO grezzi VALUES ('10.50'), ('4.50'), ('n/d')")
    sql = "SELECT sum(importo) FROM grezzi"
    msg = fail(sql, 43)
    fix = "SELECT sum(toDecimal64OrZero(importo, 2)) AS totale,\n    countIf(toDecimal64OrNull(importo, 2) IS NULL) AS righe_non_numeriche\nFROM grezzi"
    res = table(fix)
    assert res.endswith("15\t1"), res
    case("illegal-type-of-argument", 43, "ILLEGAL_TYPE_OF_ARGUMENT", sql, msg, [fix], {"sql": fix, "result": res})


def readonly():
    run("CREATE USER IF NOT EXISTS analista IDENTIFIED BY 'prova-locale' SETTINGS readonly = 1")
    run("GRANT SELECT, INSERT ON errori.ordini TO analista")
    user, sql = ("analista", "prova-locale"), "INSERT INTO ordini VALUES ('FR','web',5,'2026-01-04 10:00:00')"
    msg = fail(sql, 164, user)
    check = "SELECT name, value\nFROM system.settings\nWHERE name = 'readonly'"
    res = table(check, user)
    fix = "ALTER USER analista SETTINGS readonly = 0"
    run(fix)
    run(sql, user)
    case("readonly", 164, "READONLY", sql, msg, [fix], {"sql": check, "result": res})


def access_denied():
    run("CREATE USER IF NOT EXISTS report IDENTIFIED BY 'prova-locale'")
    user, sql = ("report", "prova-locale"), "SELECT paese, sum(importo) FROM errori.ordini GROUP BY paese"
    msg = fail(sql, 497, user, database="default")
    fix = "GRANT SELECT(paese, importo) ON errori.ordini TO report"
    run(fix)
    run(sql, user, database="default")
    check = "SHOW GRANTS FOR report"
    case("access-denied", 497, "ACCESS_DENIED", sql, msg, [fix], {"sql": check, "result": run(check)})


def main():
    wait()
    for s in ["DROP DATABASE IF EXISTS errori SYNC", "CREATE DATABASE errori", "DROP USER IF EXISTS dashboard, analista, report"]:
        run(s, database="default")
    for f in (too_many_parts, too_many_partitions, memory_limit, timeout, too_many_queries, not_an_aggregate,
              unknown_identifier, unknown_table, decimal_comma, illegal_type, readonly, access_denied):
        f()
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({"clickhouse": run("SELECT version()"), "cases": CASES}, indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
