# Benchmark: ordine delle colonne in ORDER BY

Misura l'effetto dell'ordine delle colonne nella chiave `ORDER BY` di una tabella MergeTree su righe e byte letti da tre query.

- Dati: sintetici e deterministici, generati con `numbers()` e `cityHash64`. Nessun download.
- Motore: chDB (ClickHouse embedded), versione registrata in `risultati.json`.
- Riproduzione: `pip install chdb && python3 benchmarks/clickhouse-orderby/run.py 10000000 > benchmarks/clickhouse-orderby/risultati.json`
- `rows_read` e `bytes_read` sono deterministici; i tempi dipendono dalla macchina (confronta i rapporti, non i valori).
- Limiti: una sola tabella sintetica, una macchina, un solo processo embedded; non rappresenta un cluster distribuito né dati reali.
