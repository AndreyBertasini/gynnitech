# Un report lento su PostgreSQL, portato su ClickHouse

Progetto dimostrativo, non un cliente. Dati aperti: 20 milioni di corse dei taxi di New York, da luglio a settembre 2015
(file `trips_0.gz` … `trips_19.gz` pubblicati da ClickHouse su `datasets-documentation.s3.eu-west-3.amazonaws.com/nyc-taxi/`, circa 1,6 GB compressi).

```bash
python3 run.py download ./data         # 1,6 GB
docker compose up -d
pip install -r requirements.txt
python3 run.py load ./data
python3 run.py measure                 # results/measure.json
python3 oltp.py                        # results/oltp.json: i casi in cui ClickHouse perde
```

`run.py measure` confronta quattro query di un cruscotto in cinque condizioni:

- PostgreSQL con due indici pensati per queste query;
- PostgreSQL con statistiche sulle espressioni, tenendo il migliore fra due valori di `random_page_cost`;
- PostgreSQL con una tabella riassuntiva;
- ClickHouse con la chiave copiata da PostgreSQL;
- ClickHouse con una chiave scelta sulle query.

Per ogni query: un giro a vuoto, poi sette misure, e si tiene la mediana. I risultati vengono confrontati riga per riga: se uno differisce, lo script si ferma.

`oltp.py` misura ricerca per chiave, modifica di una riga, inserimenti singoli e lo stesso cruscotto su un milione di righe. Le ricerche usano `pgbench` e `clickhouse-benchmark` dentro i container, così il client non falsa il confronto.

Limiti: un nodo, dati in cache, nessuna scrittura in corso durante le letture. I tempi valgono per questa macchina; righe lette e spazio su disco sono più trasferibili.
