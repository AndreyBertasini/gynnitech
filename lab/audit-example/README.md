# Un database rovinato apposta, la diagnosi e la correzione

Serve a produrre l'[esempio di audit](https://ginnytech.it/clickhouse/esempio-audit/). Non è un cliente: i dati sono **sintetici** e gli errori sono stati inseriti di proposito.

```bash
docker compose -f ../postgres-clickhouse/docker-compose.yml up -d clickhouse
pip install -r ../postgres-clickhouse/requirements.txt
python3 run.py            # circa due minuti, scrive results/audit.json e results/health-check.jsonl
```

Errori inseriti in `shop.events` (20 milioni di righe):
1. `ORDER BY event_id`, una colonna che nessuna dashboard filtra;
2. `PARTITION BY (giorno, paese)`, cioè 1.080 partizioni;
3. ogni colonna `Nullable(String)`, numeri e date compresi;
4. una mutation che non può riuscire, lasciata in coda;
5. una mutation sbagliata che **riesce**: su una colonna `Nullable` la conversione impossibile diventa `NULL` e gli importi spariscono senza errori;
6. una copia dimenticata della tabella, che si rivela l'unico posto da cui recuperarli.

La diagnosi usa solo tabelle `system.*`, tranne il controllo sugli importi mancanti, che legge i dati e quindi va concordato prima. `health-check.jsonl` è l'output delle quattro query dello strumento gratuito, con le sole righe del database `shop`.

Limiti: un nodo, una query alla volta, nessuna replica. Su un cluster vero si guardano anche replica, backup, permessi, rete e configurazione del server.
