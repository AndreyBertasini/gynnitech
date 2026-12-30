# Consistenza Kafka → ClickHouse

```bash
docker compose up -d
pip install -r requirements.txt
python3 -m unittest tests/test_generator.py
python3 run.py all                 # circa 30-40 minuti, 1 milione di eventi
LAB_EVENTS=100000 python3 run.py baseline replay   # prova veloce
docker compose down -v             # azzera
```

Scenari: `baseline`, `producer_duplicates`, `replay`, `crash`, `restart`, `crash_window`, `dedup_mv`, `schema_drift`, `final_cost`.
Ambiente di ogni esecuzione e dati grezzi in `results/`. Le credenziali nel compose valgono solo per il laboratorio locale
(porte legate a 127.0.0.1).
