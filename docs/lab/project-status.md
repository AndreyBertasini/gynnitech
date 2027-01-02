# Stato al 2/1/2027

| Voce | Stato |
|---|---|
| 06: ambiente, esperimenti, risultati grezzi | completato ed eseguito; recupero provato |
| 06: crash con `deduplicate_blocks_in_dependent_materialized_views` | non misurabile con lo strumento attuale |
| 06: articolo IT ed EN | scritto; non riletto dall'autore |
| Pagina /lab/ e /en/lab/ | completata |
| 05: 500 casi, riferimenti SQL e Python | completato, 0 discordanze |
| 05: runner, punteggio, statistica | provati contro un finto server API, mai contro un modello vero |
| 05: esecuzione sui modelli, leaderboard, analisi errori, articolo | da fare: servono credenziale e budget |
| 05: domande validate da una persona diversa | da fare |
| 05: errori inseriti e tre controlli a basso costo | misurati (`mutations.json`, `plausibility.json`), articolo IT ed EN |
| PostgreSQL, GA4, dbt, audit, costi dei warehouse | misurati o calcolati, articoli e pagine IT ed EN |
| Gestione di ClickHouse: log delle query, permessi, backup | misurati, tre lezioni IT ed EN |
| 01-04, 07-10 | non iniziati |

## Stima di costo per 05 (non misurata)
Circa 4.000 chiamate, 12 milioni di token in ingresso e 2 in uscita per modello. Ai listini del 10/12/2026:
Haiku 5.5 pochi dollari, Sonnet 5.6 45-75, Opus 5.6 90-150. Prima un pilota da 50 casi con `--max-usd 1` per misurare.

## Prontezza alla pubblicazione
06 e la pagina /lab/: pubblicabili. 05: pubblicabili solo dataset e metodo.
