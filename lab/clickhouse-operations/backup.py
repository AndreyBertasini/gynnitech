"""Il backup si ripristina davvero? Copia completa, incrementale, disastro, ripristino e confronto."""
import time
from ch import ROWS, error, insert, one, rows, run, save, setup, timed

CHECK = "SELECT count(), sum(importo), sum(cityHash64(id_ordine, id_cliente, paese, email, importo, creato_il)) FROM {}.ordini"
STAMP = int(time.time())
FULL, INC = f"File('full_{STAMP}')", f"File('inc_{STAMP}')"


def info(name):
    r = rows(f"SELECT status, num_files, total_size, compressed_size, num_entries, files_read, error FROM system.backups WHERE name LIKE '%{name}_{STAMP}%' AND status LIKE 'BACKUP%'")[0]
    return {"stato": r[0], "file": r[1], "mib_totali": round(r[2] / 1048576, 1), "mib_scritti": round(r[3] / 1048576, 1)}


setup()
out = {"tabella": {"righe": ROWS, "mib": round(one("SELECT sum(bytes_on_disk) FROM system.parts WHERE active AND database = 'negozio' AND table = 'ordini'") / 1048576, 1)}}
out["completo"] = {"secondi": timed(f"BACKUP DATABASE negozio TO {FULL}"), **info("full")}
insert(ROWS, 50_000)
state = rows(CHECK.format("negozio"))[0]
out["incrementale"] = {"secondi": timed(f"BACKUP DATABASE negozio TO {INC} SETTINGS base_backup = {FULL}"), **info("inc")}
insert(ROWS + 50_000, 50_000)
lost = one("SELECT count() FROM negozio.ordini") - state[0]

# Il disastro: TRUNCATE lanciato sul database sbagliato. UNDROP non aiuta, perché la tabella esiste ancora.
run("TRUNCATE TABLE negozio.ordini")
out["dopo_truncate"] = {"righe": one("SELECT count() FROM negozio.ordini"), "ricavi_giorno": one("SELECT sum(ordini) FROM negozio.ricavi_giorno")}
run("DROP DATABASE IF EXISTS prova SYNC")
out["ripristino"] = {"secondi": timed(f"RESTORE DATABASE negozio AS prova FROM {INC}")}
back = rows(CHECK.format("prova"))[0]
out["ripristino"] |= {"righe": back[0], "identico_al_momento_del_backup": back == state, "righe_perse": lost}
out["sopra_tabella_piena"] = error(f"RESTORE TABLE negozio.ricavi_giorno FROM {INC}")

# Utenti e ruoli non stanno nel backup di un database: vanno copiati a parte.
run("CREATE ROLE IF NOT EXISTS lettore")
out["ruoli_nel_backup"] = error(f"RESTORE TABLE system.roles FROM {INC}")
run(f"BACKUP TABLE system.users, TABLE system.roles, TABLE system.row_policies, TABLE system.quotas, TABLE system.settings_profiles TO File('accessi_{STAMP}')")
run("DROP ROLE lettore")
run(f"RESTORE TABLE system.roles FROM File('accessi_{STAMP}')")
out["ruoli_ripristinati"] = one("SELECT count() FROM system.roles WHERE name = 'lettore'")

# Dove scrive la vista materializzata del database ripristinato?
mv = one("SELECT create_table_query FROM system.tables WHERE database = 'prova' AND name = 'mv_ricavi_giorno'")
a, b = (one(f"SELECT sum(ordini) FROM {d}.ricavi_giorno") for d in ("negozio", "prova"))
insert(ROWS + 200_000, 1_000, "prova")
out["vista_ripristinata"] = {"ddl": mv[:120], "righe_in_negozio": one("SELECT sum(ordini) FROM negozio.ricavi_giorno") - a, "righe_in_prova": one("SELECT sum(ordini) FROM prova.ricavi_giorno") - b}

# DROP per errore: UNDROP recupera senza backup, finché i file ci sono.
run("DROP TABLE prova.ordini")
run("UNDROP TABLE prova.ordini")
out["undrop"] = {"righe": one("SELECT count() FROM prova.ordini"), "finestra_secondi": int(one("SELECT value FROM system.server_settings WHERE name = 'database_atomic_delay_before_drop_table_sec'"))}

# Un incrementale senza la sua base non si ripristina.
import subprocess
subprocess.run(["docker", "compose", "exec", "-T", "clickhouse", "sh", "-c", f"mv /var/lib/clickhouse/backups/full_{STAMP} /var/lib/clickhouse/backups/spostato_{STAMP}"], check=True)
run("DROP DATABASE IF EXISTS prova2 SYNC")
out["senza_base"] = error(f"RESTORE DATABASE negozio AS prova2 FROM {INC}")
out["stato_dichiarato"] = info("inc")["stato"]
save("backup", out)
