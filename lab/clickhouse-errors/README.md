# Dodici errori di ClickHouse, provocati e risolti

Sono la base delle pagine [Errori ClickHouse](https://ginnytech.it/clickhouse/errori/). Un nodo ClickHouse 26.8, dati di prova.

```bash
docker compose up -d
python3 reproduce.py    # provoca ogni errore, applica la soluzione, controlla che funzioni
docker compose down -v
```

Basta Python 3.9 o successivo. Lo script ricrea il database `errori` e gli utenti `dashboard`, `analista` e `report`: eseguilo solo su un server di prova. Il risultato è in `results/errors.json`, da cui le pagine leggono SQL, messaggi e numeri.

Per riprodurre in pochi secondi alcune soglie sono abbassate (parti, memoria, tempo, query insieme). Il numero di parti create dagli insert asincroni dipende dalla macchina. Nessuna prova su un cluster.
