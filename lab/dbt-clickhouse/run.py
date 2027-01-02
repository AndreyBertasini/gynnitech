"""Esegue il progetto dbt due volte, con un lotto di aggiornamenti in mezzo, e confronta i risultati con la verità."""
import json, subprocess, sys
from importlib.metadata import version
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "postgres-clickhouse"))
from run import ch  # noqa: E402

N, NEW, UPD = 10_000_000, 50_000, 20_000
c = ch()
rows = lambda s: c.query(s).result_rows
MODELS = ["orders_append", "orders_delete_insert", "orders_legacy"]
ROW = """toUInt64({id}) AS order_id, toUInt32(cityHash64('c', {id}) % 300000) AS customer_id,
  toDateTime('2026-09-01 00:00:00', 'UTC') + toUInt32({id} * 0.7) AS ordered_at,
  '{status}' AS status, toDecimal64({amount}, 2) AS amount, {upd} AS updated_at"""
AMOUNT = "5 + (cityHash64('a', {id}) % 20000) / 100"


def dbt(*args):
    res_file = HERE / "target/run_results.json"
    res_file.unlink(missing_ok=True)  # mai leggere i risultati di un'esecuzione precedente
    p = subprocess.run([str(Path(sys.executable).parent / "dbt"), *args, "--project-dir", str(HERE), "--profiles-dir", str(HERE)], capture_output=True, text=True)
    if not res_file.exists() or (args[0] == "run" and p.returncode):
        sys.exit(p.stdout + p.stderr)
    res = json.loads(res_file.read_text())["results"]
    return {r["unique_id"].split(".")[2]: {"status": r["status"], "s": round(r["execution_time"], 2), "failures": r.get("failures")} for r in res}


def state(t):
    n, d, a = rows(f"SELECT count(), uniqExact(order_id), sum(amount) FROM {t}")[0]
    return {"rows": n, "orders": d, "revenue": str(a)}


def main():
    for db in ("dbt_raw", "dbt_lab"):
        c.command(f"DROP DATABASE IF EXISTS {db} SYNC")
    c.command("CREATE DATABASE dbt_raw")
    c.command("""CREATE TABLE dbt_raw.orders (order_id UInt64, customer_id UInt32, ordered_at DateTime('UTC'), status LowCardinality(String), amount Decimal(12,2), updated_at DateTime('UTC'))
        ENGINE = ReplacingMergeTree(updated_at) ORDER BY order_id""")
    c.command(f"INSERT INTO dbt_raw.orders SELECT {ROW.format(id='number', status='paid', amount=AMOUNT.format(id='number'), upd='ordered_at')} FROM numbers({N})")
    out = {"clickhouse": c.server_version, "dbt_core": version("dbt-core"), "dbt_clickhouse": version("dbt-clickhouse"), "first_run": dbt("run")}
    out["truth_first"] = state("dbt_raw.orders FINAL")

    later = "toDateTime('2026-12-20 00:00:00', 'UTC')"
    c.command(f"INSERT INTO dbt_raw.orders SELECT {ROW.format(id=f'({N} + number)', status='paid', amount=AMOUNT.format(id=f'({N} + number)'), upd=later)} FROM numbers({NEW})")
    # Ordini vecchi rimborsati per metà: stesso order_id, importo nuovo, updated_at recente.
    c.command(f"INSERT INTO dbt_raw.orders SELECT {ROW.format(id='(number * 400)', status='part_refunded', amount='(' + AMOUNT.format(id='(number * 400)') + ') / 2', upd=later)} FROM numbers({UPD})")
    c.command("OPTIMIZE TABLE dbt_raw.orders FINAL")
    c.command("SYSTEM FLUSH LOGS"); mark = rows("SELECT now64(6)")[0][0]
    out["second_run"] = dbt("run", "--select", *MODELS)
    c.command("SYSTEM FLUSH LOGS")
    # Quante righe ha scritto dbt per ogni modello: la ricopia intera si vede qui, non nel nome della strategia.
    for m in MODELS:
        out["second_run"][m]["written_rows"] = int(c.query("""SELECT sum(written_rows) FROM system.query_log WHERE type = 'QueryFinish' AND query_kind = 'Insert'
            AND event_time_microseconds >= {t:DateTime64(6)} AND position(query, {m:String}) > 0""", parameters={"t": mark, "m": m}).result_rows[0][0])
    truth = state("dbt_raw.orders")
    out["truth_second"] = truth
    out["after_second_run"] = {}
    for m in MODELS:
        s = state(f"dbt_lab.{m}")
        s["extra_rows"] = s["rows"] - truth["rows"]
        s["revenue_diff"] = str(round(float(s["revenue"]) - float(truth["revenue"]), 2))
        s["revenue_pct"] = round((float(s["revenue"]) / float(truth["revenue"]) - 1) * 100, 3)
        out["after_second_run"][m] = s
    out["tests"] = dbt("test")
    out["sorting_key"] = {t: rows(f"SELECT sorting_key FROM system.tables WHERE database='dbt_lab' AND name='{t}'")[0][0] for t in ("orders_default", "orders_sorted")}
    out["one_customer"] = {}
    for t in ("orders_default", "orders_sorted"):
        r = c.query(f"SELECT count(), sum(amount) FROM dbt_lab.{t} WHERE customer_id = 4242")
        out["one_customer"][t] = {"rows_read": int(r.summary["read_rows"]), "mb_read": round(int(r.summary["read_bytes"]) / 1e6, 2), "result": [str(x) for x in r.result_rows[0]]}
    assert out["one_customer"]["orders_default"]["result"] == out["one_customer"]["orders_sorted"]["result"]
    (HERE / "results/dbt.json").write_text(json.dumps(out, indent=1))
    print(json.dumps(out, indent=1))
    for db in ("dbt_raw", "dbt_lab"):
        c.command(f"DROP DATABASE {db} SYNC")


if __name__ == "__main__":
    main()
