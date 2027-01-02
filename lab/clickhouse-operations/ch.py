"""Client HTTP minimo e tabella comune ai tre esperimenti. Solo libreria standard."""
import http.client
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

URL = "http://localhost:8125/"
ADMIN = ("lab", "lab-local-only")
OUT = Path(__file__).parent / "results"
ROWS = 5_000_000


class ChError(Exception):
    """Errore di ClickHouse: codice numerico e testo."""
    def __init__(self, code, text):
        super().__init__(text)
        self.code, self.text = code, text


def run(sql, user=ADMIN, **settings):
    req = urllib.request.Request(URL + "?" + urllib.parse.urlencode(settings), data=sql.encode(),
                                 headers={"X-ClickHouse-User": user[0], "X-ClickHouse-Key": user[1]})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return r.read().decode()
    except urllib.error.HTTPError as e:
        raise ChError(int(e.headers.get("X-ClickHouse-Exception-Code", 0)), e.read().decode().strip()[:400]) from None


def rows(sql, user=ADMIN, **settings):
    return json.loads(run(sql + "\nFORMAT JSONCompact", user, output_format_json_quote_64bit_integers=0, **settings))["data"]


def one(sql, user=ADMIN, **settings):
    return rows(sql, user, **settings)[0][0]


def error(sql, user=ADMIN, **settings):
    """Il codice e il nome dell'errore atteso. Se la query passa, l'esperimento è sbagliato e si ferma."""
    try:
        run(sql, user, **settings)
    except ChError as e:
        return {"code": e.code, "name": (re.findall(r"\(([A-Z_]{4,})\)", e.text) or ["SCONOSCIUTO"])[-1], "text": e.text.split("DB::Exception: ")[-1][:230]}
    raise AssertionError(f"doveva fallire: {sql}")


def timed(sql, **settings):
    t = time.perf_counter()
    run(sql, **settings)
    return round(time.perf_counter() - t, 3)


def wait(seconds=60):
    """Dopo `docker compose up -d` il server si avvia, si configura e si riavvia: fino ad allora rifiuta le connessioni."""
    for _ in range(seconds):
        try:
            return run("SELECT 1")
        except (OSError, http.client.HTTPException):
            time.sleep(1)
    raise SystemExit("ClickHouse non risponde sulla porta 8125")


def setup():
    """5 milioni di ordini di un anno, sei paesi, e i ricavi giornalieri tenuti da una vista materializzata."""
    wait()
    run("DROP DATABASE IF EXISTS negozio SYNC")
    run("CREATE DATABASE negozio")
    run("""CREATE TABLE negozio.ordini (id_ordine UInt64, id_cliente UInt32, paese LowCardinality(String),
        email String, importo Decimal(10, 2), creato_il DateTime) ENGINE = MergeTree ORDER BY creato_il""")
    run("""CREATE TABLE negozio.ricavi_giorno (giorno Date, paese LowCardinality(String), ordini UInt64, ricavi Decimal(18, 2))
        ENGINE = SummingMergeTree ORDER BY (giorno, paese)""")
    run("""CREATE MATERIALIZED VIEW negozio.mv_ricavi_giorno TO negozio.ricavi_giorno AS
        SELECT toDate(creato_il) AS giorno, paese, count() AS ordini, sum(importo) AS ricavi FROM negozio.ordini GROUP BY giorno, paese""")
    insert(0, ROWS)
    run("OPTIMIZE TABLE negozio.ordini FINAL")


def insert(start, n, database="negozio"):
    run(f"""INSERT INTO {database}.ordini SELECT number, cityHash64(number) % 200000,
        ['IT', 'IT', 'IT', 'DE', 'FR', 'ES', 'AT', 'PL'][1 + cityHash64(number, 1) % 8],
        concat('cliente', toString(cityHash64(number) % 200000), '@example.com'),
        5 + cityHash64(number, 2) % 20000 / 100, toDateTime('2026-01-01 00:00:00') + intDiv(number * 31536000, {ROWS + 100_000})
        FROM numbers({start}, {n})""")


def save(name, data):
    OUT.mkdir(exist_ok=True)
    data = {"clickhouse": one("SELECT version()"), **data}
    (OUT / f"{name}.json").write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
    print(json.dumps(data, indent=1, ensure_ascii=False))
