# Quanto costa lo stesso cruscotto

Conti, non misure: nessuna query è stata eseguita su BigQuery o Snowflake. Serve solo Python, senza librerie.

```bash
python3 costs.py     # scrive results/costs.json
```

- **BigQuery a consumo:** byte logici delle colonne lette dalle quattro query di [`postgres-clickhouse`](../postgres-clickhouse/), con e senza partizioni per giorno.
- **Motori che si pagano a tempo** (Snowflake, ClickHouse Cloud): ore accese al giorno con aperture casuali e tre tempi di spegnimento.

I prezzi sono in testa allo script, in dollari, IVA esclusa, letti il 1 gennaio 2027 sulle pagine ufficiali. Prima di usarli controlla il listino della tua regione.
