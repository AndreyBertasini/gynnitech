"""Quale query costa di più? Carico misto, poi system.query_log letto in due modi: per durata e per totale."""
import time
from ch import ADMIN, error, one, rows, run, save, setup

TILE = "SELECT count(), sum(importo) FROM negozio.ordini WHERE id_cliente = {}"
REPORT = "SELECT toMonth(creato_il) AS mese, paese, uniqExact(id_cliente) AS clienti, uniqExact(email) AS indirizzi FROM negozio.ordini GROUP BY mese, paese"
EXPORT = "SELECT * FROM negozio.ordini ORDER BY importo DESC LIMIT 100000 FORMAT Null"

TOP = """SELECT log_comment AS origine, count() AS volte, round(avg(query_duration_ms), 1) AS ms_medi,
  sum(query_duration_ms) AS ms_totali, sum(read_rows) AS righe_lette,
  round(sum(ProfileEvents['OSCPUVirtualTimeMicroseconds']) / 1000) AS cpu_ms, round(max(memory_usage) / 1048576, 1) AS mib_picco
FROM system.query_log
WHERE type = 'QueryFinish' AND event_time >= toDateTime({since}) AND log_comment LIKE 'lab:{phase}%'
GROUP BY log_comment, normalized_query_hash ORDER BY {order} DESC"""


def workload(phase):
    for i in range(400):
        run(TILE.format(i * 37), log_comment=f"lab:{phase}:scheda-cliente")
    run(REPORT, log_comment=f"lab:{phase}:report-mensile")
    run(EXPORT, log_comment=f"lab:{phase}:esportazione")


def top(since, phase, order):
    keys = ["origine", "volte", "ms_medi", "ms_totali", "righe_lette", "cpu_ms", "mib_picco"]
    return [dict(zip(keys, r)) for r in rows(TOP.format(since=since, phase=phase, order=order))]


setup()
since = int(time.time())
workload("prima")
limite = error(REPORT, ADMIN, max_memory_usage=50_000_000, log_comment="lab:prima:report-mensile")
run("SYSTEM FLUSH LOGS")
before = {"per_durata": top(since, "prima", "avg(query_duration_ms)"), "per_totale": top(since, "prima", "sum(read_rows)")}
hashes = one(f"SELECT uniqExact(normalized_query_hash) FROM system.query_log WHERE type = 'QueryFinish' AND log_comment = 'lab:prima:scheda-cliente' AND event_time >= toDateTime({since})")
texts = one(f"SELECT uniqExact(query) FROM system.query_log WHERE type = 'QueryFinish' AND log_comment = 'lab:prima:scheda-cliente' AND event_time >= toDateTime({since})")
failed = rows(f"SELECT exception_code, errorCodeToName(exception_code), count() FROM system.query_log WHERE type IN ('ExceptionBeforeStart', 'ExceptionWhileProcessing') AND log_comment LIKE 'lab:prima%' AND event_time >= toDateTime({since}) GROUP BY ALL")

size = "SELECT sum(bytes_on_disk) FROM system.parts WHERE active AND database = 'negozio' AND table = 'ordini'"
disk_before = one(size)
run("ALTER TABLE negozio.ordini ADD PROJECTION per_cliente (SELECT id_cliente, importo ORDER BY id_cliente)")
run("ALTER TABLE negozio.ordini MATERIALIZE PROJECTION per_cliente SETTINGS mutations_sync = 2")
workload("dopo")
run("SYSTEM FLUSH LOGS")
save("query_log", {
    "righe_tabella": one("SELECT count() FROM negozio.ordini"), "prima": before, "testi_diversi": texts, "impronte_diverse": hashes,
    "errori": failed, "errore_memoria": limite, "dopo": top(since, "dopo", "sum(read_rows)"),
    "disco_mib": {"prima": round(disk_before / 1048576, 1), "dopo": round(one(size) / 1048576, 1)},
    "ttl_query_log": "TTL" in one("SELECT create_table_query FROM system.tables WHERE database = 'system' AND name = 'query_log'"),
})
