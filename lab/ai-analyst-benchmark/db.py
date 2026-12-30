"""Caricamento in ClickHouse ed esecuzione in sola lettura."""
import csv
import io
import json

import requests

from world import DDL, MONEY

URL = "http://localhost:8124/"
ADMIN = ("lab", "lab-local-only")
READER = ("bench_ro", "bench-ro-local-only")


def post(sql, auth=ADMIN, data=None, **params):
    body = sql.encode() if data is None else data
    if data is not None:
        params["query"] = sql
    r = requests.post(URL, params=params, data=body, auth=auth, timeout=120)
    if r.status_code != 200:
        raise RuntimeError(r.text.strip()[:600])
    return r.text


def load(world):
    post("DROP DATABASE IF EXISTS bench SYNC")
    post("CREATE DATABASE bench")
    for table, ddl in DDL.items():
        post(f"CREATE TABLE bench.{table} ({ddl}) ENGINE = MergeTree ORDER BY tuple()")
        buf = io.StringIO()
        writer = csv.writer(buf)
        cols = list(world[table][0])
        for row in world[table]:
            writer.writerow([f"{row[c] / 100:.2f}" if c in MONEY else row[c] for c in cols])
        post(f"INSERT INTO bench.{table} ({', '.join(cols)}) FORMAT CSV", data=buf.getvalue().encode())
    # Il SQL scritto dal modello gira solo con questo utente: lettura, limiti, nessun altro database.
    post("DROP USER IF EXISTS bench_ro")
    post(f"CREATE USER bench_ro IDENTIFIED BY '{READER[1]}' SETTINGS readonly = 1, max_execution_time = 20, "
         "max_result_rows = 1000, result_overflow_mode = 'throw', max_memory_usage = 2000000000")
    post("GRANT SELECT ON bench.* TO bench_ro")


def query(sql, auth=READER):
    """Righe come liste di valori, nell'ordine delle colonne."""
    text = post(sql.strip().rstrip(";") + "\nFORMAT JSONCompact", auth=auth)
    return json.loads(text)["data"]
