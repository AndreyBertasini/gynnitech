# Tre prove per chi gestisce ClickHouse

Sono la base di tre lezioni del corso. Dati **sintetici**: 5 milioni di ordini, sei paesi, un nodo ClickHouse 25.8.

```bash
docker compose up -d
python3 query_log.py   # quale query consuma di più, e cosa cambia con una proiezione
python3 access.py      # ruoli, colonne, row policy, e le vie da cui una riga esce lo stesso
python3 backup.py      # copia completa e incrementale, TRUNCATE, ripristino, confronto
docker compose down -v
```

Basta Python 3.9 o successivo, senza librerie. Ogni script ricrea il database `negozio` e impiega meno di dieci secondi. `access.py` crea e cancella gli utenti `anna`, `bruno` e `carla`: eseguilo solo su questo server di prova. I risultati grezzi sono in `results/`.

| Lezione | Risultati |
|---|---|
| [Trovare le query costose](https://ginnytech.it/course/real-time-analytics/query-costose/) | `query_log.json` |
| [Utenti, ruoli e row policy](https://ginnytech.it/course/real-time-analytics/permessi-e-row-policy/) | `access.json` |
| [Backup e ripristino](https://ginnytech.it/course/real-time-analytics/backup-e-ripristino/) | `backup.json` |

Limiti: durate e CPU dipendono dalla macchina, righe lette ed errori no. Il backup sta sullo stesso disco dei dati, quindi la sua velocità non dice nulla sulla produzione. Nessuna prova su un cluster con repliche.
