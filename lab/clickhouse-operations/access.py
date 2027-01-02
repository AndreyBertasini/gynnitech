"""Chi vede quali righe? Ruoli, colonne, row policy e i tre modi in cui una riga esce lo stesso."""
from ch import ChError, error, one, rows, run, save, setup

U = {"anna": ("anna", "anna-local-only"), "bruno": ("bruno", "bruno-local-only"), "carla": ("carla", "carla-local-only")}
COUNTRIES = "SELECT paese, count() FROM negozio.ordini GROUP BY paese ORDER BY paese"

setup()
for q in ["DROP USER IF EXISTS anna, bruno, carla", "DROP ROLE IF EXISTS analista_italia, analista_estero", "DROP ROW POLICY IF EXISTS solo_italia, solo_estero ON negozio.ordini",
          "DROP ROW POLICY IF EXISTS solo_italia ON negozio.ricavi_giorno", "DROP QUOTA IF EXISTS analisti", "DROP SETTINGS PROFILE IF EXISTS analisti"]:
    run(q)
run("CREATE ROLE analista_italia")
run("CREATE ROLE analista_estero")
for name, (_, pw) in U.items():
    run(f"CREATE USER {name} IDENTIFIED BY '{pw}'")
run("GRANT SELECT(id_ordine, id_cliente, paese, importo, creato_il) ON negozio.ordini TO analista_italia, analista_estero")
run("GRANT SELECT ON negozio.ricavi_giorno TO analista_italia")
run("GRANT analista_italia TO anna")
run("GRANT SELECT(paese) ON negozio.ordini TO bruno")
totale = one("SELECT count() FROM negozio.ordini")
out = {"righe_totali": totale}

out["senza_policy"] = {"anna": one("SELECT count(paese) FROM negozio.ordini", U["anna"])}
out["colonna_vietata"] = error("SELECT email FROM negozio.ordini LIMIT 1", U["anna"])
out["asterisco"] = error("SELECT * FROM negozio.ordini LIMIT 1", U["anna"])

run("CREATE ROW POLICY solo_italia ON negozio.ordini FOR SELECT USING paese = 'IT' TO analista_italia")
out["con_policy"] = {"anna": rows(COUNTRIES, U["anna"]), "bruno_senza_policy": one("SELECT count(paese) FROM negozio.ordini", U["bruno"]), "admin": one("SELECT count() FROM negozio.ordini")}

# Fuga 1: la tabella riempita dalla vista materializzata non eredita la policy.
leak = "SELECT uniqExact(paese), sum(ordini) FROM negozio.ricavi_giorno"
out["fuga_aggregato"] = {"prima": rows(leak, U["anna"])[0]}
run("CREATE ROW POLICY solo_italia ON negozio.ricavi_giorno FOR SELECT USING paese = 'IT' TO analista_italia")
out["fuga_aggregato"]["dopo"] = rows(leak, U["anna"])[0]

# Fuga 2: una vista normale con i diritti di chi l'ha creata.
run("CREATE OR REPLACE VIEW negozio.v_ordini DEFINER = CURRENT_USER SQL SECURITY DEFINER AS SELECT paese, importo FROM negozio.ordini")
run("CREATE OR REPLACE VIEW negozio.v_ordini_invoker SQL SECURITY INVOKER AS SELECT paese, importo FROM negozio.ordini")
run("GRANT SELECT ON negozio.v_ordini TO analista_italia")
run("GRANT SELECT ON negozio.v_ordini_invoker TO analista_italia")
out["fuga_vista"] = {k: one(f"SELECT uniqExact(paese) FROM negozio.{v}", U["anna"]) for k, v in [("definer", "v_ordini"), ("invoker", "v_ordini_invoker")]}

# Due policy sullo stesso utente si sommano (OR), non si restringono.
run("CREATE ROW POLICY solo_estero ON negozio.ordini FOR SELECT USING paese != 'IT' TO analista_estero")
run("GRANT analista_italia, analista_estero TO carla")
out["due_ruoli"] = {"permissive": one("SELECT count(paese) FROM negozio.ordini", U["carla"])}
run("ALTER ROW POLICY solo_estero ON negozio.ordini AS RESTRICTIVE")
out["due_ruoli"]["una_restrictive"] = one("SELECT count(paese) FROM negozio.ordini", U["carla"])

# Una restrictive da sola: con l'impostazione predefinita filtra chi non ha altre policy.
run("DROP ROW POLICY IF EXISTS solo_bruno ON negozio.ordini")
run("CREATE ROW POLICY solo_bruno ON negozio.ordini AS RESTRICTIVE FOR SELECT USING paese = 'IT' TO bruno")
out["restrictive_da_sola"] = one("SELECT count(paese) FROM negozio.ordini", U["bruno"])
run("DROP ROW POLICY solo_bruno ON negozio.ordini")
SENZA_POLICY = """SELECT DISTINCT database, table FROM system.grants
  WHERE role_name = 'analista_italia' AND access_type = 'SELECT' AND (database, table) NOT IN
  (SELECT database, table FROM system.row_policies WHERE has(apply_to_list, 'analista_italia')
   OR (apply_to_all AND NOT has(apply_to_except, 'analista_italia'))) ORDER BY ALL"""
senza_policy = lambda: [".".join(r) for r in rows(SENZA_POLICY)]
out["leggibili_senza_policy"] = senza_policy()
# Una policy assegnata a tutti protegge anche questo ruolo: la tabella deve sparire dall'elenco.
run("CREATE ROW POLICY per_tutti ON negozio.v_ordini FOR SELECT USING paese = 'IT' TO ALL")
out["leggibili_con_policy_per_tutti"] = senza_policy()
run("DROP ROW POLICY per_tutti ON negozio.v_ordini")

# Limiti: profilo non modificabile e quota oraria.
run("CREATE SETTINGS PROFILE analisti SETTINGS max_execution_time = 20, max_memory_usage = 30000000 READONLY, readonly = 2 TO analista_italia")
out["limite_memoria"] = error("SELECT uniqExact(id_ordine) FROM negozio.ordini", U["anna"])
out["alzare_il_limite"] = error("SELECT 1", U["anna"], max_memory_usage=10_000_000_000)
# Con il permesso di scrivere, a fermarla resta solo readonly.
run("GRANT INSERT ON negozio.ricavi_giorno TO analista_italia")
out["scrittura"] = error("INSERT INTO negozio.ricavi_giorno VALUES ('2026-01-01', 'IT', 1, 1)", U["anna"])
run("CREATE QUOTA analisti KEYED BY user_name FOR INTERVAL 1 hour MAX queries = 20 TO analista_italia")
# SELECT 1 non conta ai fini della quota (legge system.one): serve una tabella vera.
n = 0
while n < 50:
    try:
        run("SELECT count(paese) FROM negozio.ordini", U["anna"])
        n += 1
    except ChError as e:
        out["quota"] = {"passate": n, "code": e.code, "text": e.text.split("DB::Exception: ")[-1][:160]}
        break
out["mostra_permessi"] = [r[0] for r in rows("SHOW GRANTS FOR analista_italia")]
save("access", out)
