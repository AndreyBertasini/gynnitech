# Metodo

- Verità di riferimento calcolata dal generatore, mai dal database sotto test.
- Ogni scenario parte da database e topic nuovi.
- Classi dei numeri: MISURATO (results/*.json), CALCOLATO, DA FONTE, IPOTESI. Le proporzioni dei guasti (2% di doppi, 10% di rilettura, 1% di campi rinominati) sono IPOTESI scelte da noi: il risultato dice come reagisce il sistema, non quanto spesso accade.
- Crash: prove ripetute con punto di kill pseudo-casuale a seed fisso. `kill` del container non equivale a mancanza di corrente (la page cache del sistema resta).
- Latenze: 3 esecuzioni di riscaldamento, 30 misurate, cache calda, tempo lato server. p95 su 30 campioni è indicativo.

## Fonti
| Fonte | Affermazione | Accesso |
|---|---|---|
| https://clickhouse.com/docs/integrations/kafka/kafka-table-engine | il Kafka engine è at-least-once | 2026-12-30, via Context7 |
| https://clickhouse.com/docs/guides/developer/deduplicating-inserts-on-retries | deduplica degli insert e materialized view | 2026-12-30, via Context7 |
