# dbt e ClickHouse: tre scelte che cambiano numeri e tempi

Progetto dbt minimo che gira davvero. Dati **sintetici**: 10 milioni di ordini, poi un secondo lotto con 50.000 ordini nuovi e 20.000 ordini vecchi che cambiano stato e importo.

```bash
docker compose -f ../postgres-clickhouse/docker-compose.yml up -d clickhouse
pip install -r requirements.txt      # meglio in un ambiente virtuale
python3 run.py                       # circa un minuto, scrive results/dbt.json
```

Confronta:
- `table` con e senza `order_by`;
- modello incrementale con `append`, `delete+insert` e strategia non indicata, contro il totale vero.

Limiti: un nodo, un solo thread dbt, un solo lotto. Il tempo di `delete+insert` dipende da quante parti toccano le chiavi aggiornate.
