# Eventi GA4 in ClickHouse: caricare due volte senza contare due volte

Progetto dimostrativo, non un cliente. I dati sono **sintetici** e imitano la forma dell'export GA4 verso BigQuery:
una riga per evento, parametri in un array chiave/valore, tabelle giornaliere più quelle intraday.

```bash
docker compose -f ../postgres-clickhouse/docker-compose.yml up -d clickhouse
pip install -r ../postgres-clickhouse/requirements.txt
python3 run.py        # circa un minuto, scrive results/ga4.json
```

Che cosa misura:
1. il numero di sessioni con tre formule diverse, contro il valore vero (noto perché i dati sono generati);
2. che cosa succede se un giorno già caricato arriva di nuovo con gli eventi in ritardo: INSERT contro REPLACE PARTITION;
3. che cosa succede se si sommano le tabelle giornaliere e quelle intraday dello stesso giorno;
4. righe, byte e tempo delle stesse query sulla tabella con i parametri annidati e su quella appiattita.

Limiti: un nodo, distribuzioni inventate, nessuna simulazione di consenso, cookie persi o modellazione dei dati di GA4.
Le percentuali di errore dipendono da quante sessioni passano la mezzanotte e da quanti eventi arrivano tardi: qui sono parametri dichiarati in `run.py`.
