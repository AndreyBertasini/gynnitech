# Scheda: modulo real-time-analytics e ClickHouse Certified Developer

Spec: `docs/superpowers/specs/2026-11-29-real-time-analytics-certificazione-clickhouse-design.md`. Test di copertura: `tests/rta-certificazione.test.ts`. Runner SQL: `docs/lezioni/strumenti/run-clickhouse-sql.py`.

## Ambiente

chDB non ha wheel per Windows (`chdb-core` su PyPI per Windows è solo uno stub 0.0.1), quindi il runner gira in WSL (Ubuntu 24.04, Python 3.12.3, senza `pip` né `venv` e senza `sudo`). Le librerie si scaricano con il `pip` di Windows (scegliendo la piattaforma Linux) e si estraggono a mano in `~/chlib`, dentro WSL.

Wheel usate (chDB 4.5.1 = ClickHouse 26.11.1.1):

| Pacchetto | Versione |
|---|---|
| `chdb` | 4.5.1 |
| `chdb-core` | 26.11.1 (manylinux, abi3) |
| `pandas` | 3.1.1 |
| `pyarrow` | 26.0.1 |
| `numpy` | 2.5.5 |
| `python-dateutil` | 4.0.0 |
| `tzdata` | 2026.6 |

Ricostruire da zero, da Git Bash. `<wheel>` è una cartella a piacere; serve un `pip` Windows qualsiasi, anche quello di un venv.

```bash
# 1. scarico le wheel Linux da Windows (chdb-core pesa circa 185 MB: --timeout alto)
pip download "chdb==4.5.1" "chdb-core==26.11.1" "pandas==3.1.1" "pyarrow==26.0.1" \
  "numpy==2.5.5" "python-dateutil==4.0.0" "tzdata==2026.6" --timeout 120 --retries 5 \
  --platform manylinux2014_x86_64 --platform manylinux_2_28_x86_64 --platform manylinux_2_17_x86_64 \
  --python-version 3.12 --only-binary=:all: -d "<wheel>"

# 2. le estraggo in ~/chlib di WSL (una wheel è uno zip)
wsl -e bash -c 'rm -rf ~/chlib; mkdir -p ~/chlib; cd ~/chlib; for f in /mnt/c/<percorso-di-wheel>/*.whl; do python3 -c "import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extractall(\".\")" "$f"; done'
```

La cartella `<wheel>` deve essere vuota prima del download (il ciclo estrae ogni `*.whl` che trova) e alla fine contiene esattamente 7 file. `/mnt/c/<percorso-di-wheel>` è la stessa cartella `<wheel>` vista da WSL (`C:\Users\...` diventa `/mnt/c/Users/...`).

Esecuzione del runner:

```bash
wsl -e bash -c "cd /mnt/c/Users/User/Desktop/gynnitech && PYTHONPATH=~/chlib python3 docs/lezioni/strumenti/run-clickhouse-sql.py <lezione.mdx> --show"
```

Verifica: lo stesso comando su `src/content/corso/real-time-analytics/cdc-pattern.mdx` deve uscire con 0 e stampare «6 blocchi, 43 istruzioni eseguite» (dalla riscrittura del Task 8) e «ClickHouse 26.11.1.1 · chDB 26.11.1». Il venv `<scratchpad>/chvenv` di Windows non serve.

Note: il modulo è verificato su chDB 4.5.1 = ClickHouse 26.11.1.1; con un'altra versione rifare il confronto se un comportamento differisce. `cdc-pattern.mdx` passa: nessun debito da sanare nel Task 7.

## Obiettivo d'esame -> lezione

| Obiettivo | Lezione |
|---|---|
| Create a new database | `clickhouse-fondamenti` |
| Create a new table that satisfies a given criteria or matches a given file format | `clickhouse-fondamenti` (con inferenza dello schema in `caricare-dati-file-s3`) |
| Choose efficient data types for columns when appropriate | `clickhouse-fondamenti` |
| Define an efficient primary key given a specific criteria of the types of queries that will be executed on a MergeTree table | `clickhouse-fondamenti` |
| Define a projection on a table | `clickhouse-fondamenti` |
| Define a set or minmax skipping index on a table | `clickhouse-fondamenti` |
| Insert a local file into a table | `caricare-dati-file-s3` |
| Insert a file from cloud storage into a table | `caricare-dati-file-s3` |
| Insert a Parquet, CSV, or TSV file into a table | `caricare-dati-file-s3` |
| Provide minor transformations to columns as they are being inserted | `caricare-dati-file-s3` |
| Insert data from one table into another | `caricare-dati-file-s3` |
| Write a query that satisfies a given criteria | `funzioni-e-aggregazioni` |
| Write a query that uses regular functions | `funzioni-e-aggregazioni` |
| Write a query that uses aggregate functions | `funzioni-e-aggregazioni` |
| Use a GROUP BY to compute buckets of aggregated values given a specified timeframe or grouping criteria | `funzioni-e-aggregazioni` |
| Define and query a Dictionary | `dizionari` |
| Define a materialized view that stores the result of a non-aggregation query | `materialized-views` |
| Define a materialized view that stores the result of an aggregate function using the AggregatingMergeTree or SummingMergeTree table engines | `materialized-views` |
| Implement an efficient upsert strategy using the ReplacingMergeTree table engine | `cdc-pattern` |
| Perform a lightweight delete operation on a table | `delete-e-update` |
| Implement an efficient strategy for performing frequent updates using the CollapsingMergeTree table engine | `delete-e-update` |

`streaming`, `clickhouse-ottimizzazione`, `dashboards`, `anomaly-detection`: nessun obiettivo in proprio. `cheat-sheet` mappa tutti e 21; `caso-studio` li usa.

## Ordine (`order`)

1 `streaming` · 2 `clickhouse-fondamenti` · 3 `caricare-dati-file-s3` · 4 `clickhouse-ottimizzazione` · 5 `funzioni-e-aggregazioni` · 6 `dizionari` · 7 `materialized-views` · 8 `cdc-pattern` · 9 `delete-e-update` · 10 `dashboards` · 11 `anomaly-detection` · 12 `cheat-sheet` · 13 `caso-studio`.

Il modulo ha 13 lezioni.

## Lezioni

### streaming
Lezione di contesto (nessun obiettivo in proprio), apertura del modulo: roadmap delle 13 lezioni e rimando all'esame; l'ultima domanda è un task in stile esame (`FINAL` + `GROUP BY` su finestre di 15 minuti).

Fonti verificate (2026-11-30):

- Dataflow: finestre fisse, sliding e di sessione; tempo di evento e di elaborazione; watermark euristico, a volte troppo veloce o troppo lento: https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf (il DOI https://doi.org/10.14778/2824032.2824076 risponde 403 alle richieste automatiche, per questo il link è al PDF VLDB)
- Event time, processing time, watermark, finestre: https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/
- Kafka at-least-once di default, producer idempotente (producer id e numero di sequenza): https://kafka.apache.org/41/design/design/
- `ReplacingMergeTree` deduplica solo ai merge, a un momento non prevedibile; `FINAL` deduplica in lettura: https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/replacingmergetree
- `lagInFrame` rispetta la cornice, valore di riserva fuori cornice: https://clickhouse.com/docs/reference/functions/window-functions/lagInFrame
- Esame: https://clickhouse.com/learn/certification
- Deduplicazione degli insert (blocco identico o token): vedi la sezione `clickhouse-ottimizzazione`.

Decisioni:

- Tenuti dalla versione precedente: il caso della galleria, lo schema e i dati sintetici, il pannello sbagliato (2.743 e 4.104 ordini, 81.195 e 121.083 euro), i tre errori, il budget di latenza, il criterio streaming contro batch.
- Il ritardo ora si misura sulla prima copia arrivata (`min(ingested_at)`): prima `max` includeva i 4 secondi del retry (massimo 609 e 6 secondi, ora 606 e 2; p99 587 invariato).
- Corretti: la deduplicazione non è un'idea del modello Dataflow; il budget sommava la latenza di trasporto al watermark che già la contiene; il writer Python ricalcolava `occurred_at` a ogni invio; «picco mille volte più alto» non era sostenuto da nulla.
- Nuovo: scomposizione ritardo/duplicati (2.400 e 3.600 unici), finestre sliding con `arrayJoin` (8 finestre, somma 18.000), sessioni con `lagInFrame` (4 sessioni), cruscotto alle 19:50/19:55/19:56 con watermark di 10 minuti. Le funzioni `tumble`/`hop` non sono usate (la pagina https://clickhouse.com/docs/reference/functions/regular-functions/time-window-functions le dà come sperimentali).
- Fix di revisione (2026-11-30): il tempo di elaborazione è l'orologio della macchina che esegue l'operatore e `ingested_at` ne fa le veci; il watermark è un istante di tempo di evento che avanza con il flusso (pagina Flink), «fine finestra più N minuti» è la forma semplificata; l'orologio del dispositivo si corregge una volta sola, sul dispositivo, prima del primo invio: i retry rimandano un evento identico, orario corretto compreso (una correzione per invio non è stabile, perché `ReplacingMergeTree(ingested_at)` tiene l'ultima copia); in una vista incrementale sono sicuri solo gli stati insensibili ai retry (`uniqExact`, `max`), le somme vanno su `FINAL` in lettura o in una vista refreshable.

### clickhouse-fondamenti
Fonti verificate (Context7 `/clickhouse/clickhouse-docs` e clickhouse.com/docs, 2026-11-29):

- `CREATE DATABASE [IF NOT EXISTS]`, motore di default `Atomic`: https://clickhouse.com/docs/reference/statements/create/database
- Indice sparso, un'entrata ogni 8.192 righe (`index_granularity`), chiave primaria non unica: https://clickhouse.com/docs/concepts/core-concepts/primary-indexes, https://clickhouse.com/docs/get-started/quickstarts/creating-tables
- `PRIMARY KEY` prefisso di `ORDER BY`, uguale a `ORDER BY` se omessa: https://clickhouse.com/docs/concepts/core-concepts/glossary
- Ordine della chiave (cardinalità crescente, filtri della query dominante): https://clickhouse.com/docs/concepts/best-practices/choosing-a-primary-key
- Partizione come gestione dei dati, cardinalità sotto 100–1.000: https://clickhouse.com/docs/concepts/best-practices/partitioning-keys
- Tipi: `LowCardinality` sotto ~10.000 valori, `Nullable` con colonna `UInt8` separata, interi minimi, `DateTime` contro `DateTime64`, `Enum` con validazione all'inserimento: https://clickhouse.com/docs/concepts/best-practices/select-data-type, https://clickhouse.com/docs/reference/data-types/nullable
- `Enum8` fino a 256 valori in `[-128, 127]`, `Enum16` fino a 65.536; valore non dichiarato rifiutato: https://clickhouse.com/docs/reference/data-types/enum
- `Decimal(P, S)`: Decimal32 per P 1–9, range `(-10^(P-S), 10^(P-S))`: https://clickhouse.com/docs/reference/data-types/decimal
- `DateTime64(precisione[, fuso])`: https://clickhouse.com/docs/reference/data-types/datetime64
- Indici di salto `minmax` e `set(N)`, `ADD INDEX` + `MATERIALIZE INDEX`, verifica con `EXPLAIN indexes = 1`: https://clickhouse.com/docs/concepts/features/performance/skip-indexes/skipping-indexes-examples, https://clickhouse.com/docs/reference/statements/alter/skipping-index
- Projection, `ADD PROJECTION` + `MATERIALIZE PROJECTION SETTINGS mutations_sync = 1`: https://clickhouse.com/docs/concepts/features/projections/projections, https://clickhouse.com/docs/reference/statements/alter/projection
- Inferenza dello schema da file (`DESCRIBE file(...)`, colonne `Nullable` di default): https://clickhouse.com/docs/concepts/features/operations/insert/schema-inference

Decisioni:

- Dataset degli eventi come prima, più la colonna `data_iscrizione` (un cliente al giorno dal 2023-06-01, correlata con `id_cliente`) per mostrare un `minmax` che scarta granuli (56/612) accanto a un `set` che non scarta nulla (612/612). Tutti i numeri della prosa rimisurati con il runner (chDB 4.5.1 = ClickHouse 26.11.1.1).
- I tipi si misurano su una tabella di confronto (`analytics.confronto_tipi`): stesso dato, stesso ordine, tipi diversi, spazio da `system.columns`. Sostituisce la vecchia frase «l'esperimento non separa il peso di ciascuna scelta».
- La v1 ha 116 parti compatte e `EXPLAIN` riporta 580 granuli (non 612 come diceva la versione precedente); la prosa lo dice senza spiegare il formato compatto oltre il necessario.
- Metà «matches a given file format» dell'obiettivo: solo citata in prosa con `DESCRIBE file(...)`, insegnata in `caricare-dati-file-s3` (vedi «Link da aggiungere»).
- Comportamento chDB uguale al server per tutto ciò che la lezione usa (errori `BAD_ARGUMENTS`, `ILLEGAL_COLUMN`, `UNKNOWN_ELEMENT_OF_ENUM` come da documentazione).
- Revisione finale (2026-11-30): projection aggregata (`GROUP BY` nella projection, anche dentro `CREATE TABLE`): https://clickhouse.com/docs/concepts/features/projections/projections; `index_granularity_bytes` 10485760 letto da `system.merge_tree_settings`; database `Shared` in Cloud: https://clickhouse.com/docs/products/cloud/features/infrastructure/shared-catalog

### caricare-dati-file-s3
Passo preliminare (2026-11-29): `s3()` raggiunge dal runner in WSL il bucket pubblico della documentazione, `https://datasets-documentation.s3.eu-west-3.amazonaws.com/nyc-taxi/trips_0.gz` (`TabSeparatedWithNames`, 1.000.660 righe, con e senza `NOSIGN`); `url()` legge lo stesso oggetto. Gli esempi `s3()` stanno quindi in blocchi `sql` eseguiti. Il runner con questa lezione dura circa un minuto (due letture complete del file remoto) e richiede rete.

Fonti verificate (Context7 `/clickhouse/clickhouse-docs`, sorgenti mdx su GitHub `ClickHouse/ClickHouse/docs`, URL controllati con HTTP 200):

- `file(path, format, structure)`, percorso relativo a `user_files_path`, `engine_file_truncate_on_insert` (default 0, append): https://clickhouse.com/docs/reference/functions/table-functions/file
- `s3(url, [NOSIGN | key, secret], format, structure, compression)`, caratteri jolly `{N..M}`: https://clickhouse.com/docs/reference/functions/table-functions/s3
- `url()`: https://clickhouse.com/docs/reference/functions/table-functions/url
- `input(structure)` per trasformare dati inviati dal client: https://clickhouse.com/docs/reference/functions/table-functions/input
- `INSERT INTO … SELECT` (colonne associate per posizione, cast se serve), `FROM INFILE` lato client: https://clickhouse.com/docs/reference/statements/insert-into
- `clickhouse-client --query "… FORMAT …" < file`, impostazioni come opzioni: https://clickhouse.com/docs/concepts/features/connect-to-clickhouse/native-tools/clickhouse-client, https://clickhouse.com/docs/guides/clickhouse/data-formats/csv-tsv
- `CREATE TABLE … ENGINE = MergeTree ORDER BY … AS SELECT * FROM file('…', Parquet)`: https://clickhouse.com/docs/guides/clickhouse/data-formats/parquet
- `input_format_csv_skip_first_lines`, `input_format_tsv_skip_first_lines`, `input_format_allow_errors_num`, `input_format_allow_errors_ratio` (tutti default 0): https://clickhouse.com/docs/reference/settings/formats/input-format
- `format_csv_delimiter` (default `,`): https://clickhouse.com/docs/reference/settings/formats/format-csv
- `schema_inference_make_columns_nullable` (default 3): https://clickhouse.com/docs/reference/settings/formats/schema-inference
- `date_time_input_format`: default `best_effort` dalla 26.5, prima `basic` (VersionHistory nella pagina): https://clickhouse.com/docs/reference/settings/formats/date-time
- `parseDateTimeBestEffort` (`DD/MM/YYYY hh:mm:ss` giorno prima) e `parseDateTimeBestEffortUS`: https://clickhouse.com/docs/reference/functions/regular-functions/type-conversion-functions

Decisioni:

- I file di esempio li scrive la lezione con `INSERT INTO FUNCTION file(...)` da una tabella `negozio.ordini_gestionale` (1.000 ordini sintetici), che resta il riferimento per i controlli riga per riga. L'export «italiano» (`ordini_gestionale.csv`: due righe descrittive, `;`, date `gg/mm/aaaa hh:mm`, virgola decimale, email maiuscole con spazi) si costruisce con `LineAsString`.
- Il runner scrive i file nella cartella corrente (chDB: `file()` relativo alla cwd), cioè nella radice del repo con il comando P5: `ordini.csv`, `ordini.tsv`, `ordini.parquet`, `ordini_gestionale.csv`, aggiunti a `.gitignore`. `engine_file_truncate_on_insert = 1` rende la lezione rieseguibile (senza, Parquet fallisce con `CANNOT_APPEND_TO_FILE`).
- Esempio svolto: con `input_format_allow_errors_ratio = 1` entrano 8 righe su 1.000 (quelle con importo intero); con `parseDateTimeBestEffortUS` entrano tutte ma 371 hanno giorno e mese scambiati (402 giorni ambigui meno 31 con giorno = mese), `max(ts)` 2026-12-03.
- Errori non dimostrati con `-- errore atteso`: `Expected end of line` e `Cannot parse input: expected ';'` hanno il nome del codice solo nelle righe successive del messaggio, che il runner non legge; sono citati in prosa dall'output.
- Comportamento chDB = server 26.11 per tutto ciò che la lezione usa: `date_time_input_format` vale `best_effort` in entrambi. Osservato in chDB e dichiarato in prosa: con `basic`, `file()` legge `10/01/2026 05:52` in una colonna `DateTime` come `1970-01-01 01:00:00` senza errore (mentre `format()` con la stessa stringa fallisce con `Cannot parse DateTime`). Il fuso della sessione chDB è `Europe/Berlin`.
- Il dataset taxi ha mance quasi tutte su `CSH` e quasi nulle su `CRE` (colonne poco affidabili): il task d'esame su `s3()` usa distanza e data, non la mancia.

### clickhouse-ottimizzazione
Lezione di contesto (nessun obiettivo in proprio); la domanda finale ha due task in stile esame su insert con token e su `INSERT … SELECT` deduplicato. Formati e trasformazioni restano in `caricare-dati-file-s3`, linkata.

Fonti verificate (2026-11-29; URL controllati con HTTP 200, gli altri default letti da `system.settings` e `system.merge_tree_settings` di chDB 4.5.1 = ClickHouse 26.11.1.1, che vengono dal sorgente):

- `parts_to_delay_insert` 1000, `parts_to_throw_insert` 3000, `non_replicated_deduplication_window` 0: https://clickhouse.com/docs/reference/settings/merge-tree-settings, https://clickhouse.com/docs/reference/settings/merge-tree-settings/other
- Lotti da almeno 1.000 righe, idealmente 10.000–100.000, circa un insert al secondo; `async_insert=1, wait_for_async_insert=1` raccomandati: https://clickhouse.com/docs/concepts/best-practices/selecting-an-insert-strategy
- Insert asincroni: condizioni di flush, timeout adattivo (50–200 ms, cloud 1000), code separate per forma e settings, `wait_for_async_insert = 0` «very risky», deduplicazione degli async insert dalla 26.2, `system.asynchronous_insert_log`: https://clickhouse.com/docs/concepts/features/operations/insert/asyncinserts
- Deduplicazione dei retry (finestra, hash del blocco, `insert_deduplication_token` che vince sul contenuto): https://clickhouse.com/docs/concepts/features/operations/insert/deduplicating-inserts-on-retries
- `async_insert` default `true` dalla 26.2 («Enable async inserts by default»), `deduplicate_insert` default `enable` dalla 26.2, `deduplicate_insert_select` default `enable_when_possible` dalla 26.1 (`SELECT` stabile = `ORDER BY ALL` e un solo flusso, oppure token), `async_insert_select_as_async_insert` dalla 26.10, `async_insert_max_data_size` 10 MiB (cloud 100 MiB), `async_insert_max_query_number` 450, `max_partitions_per_insert_block` 100: https://github.com/ClickHouse/ClickHouse/blob/v26.11.1.2942-stable/src/Core/Settings.cpp
- `SYSTEM FLUSH ASYNC INSERT QUEUE`: https://clickhouse.com/docs/reference/statements/system
- `system.parts`: https://clickhouse.com/docs/reference/system-tables/parts

Decisioni:

- La pagina «selecting an insert strategy» descrive ancora gli insert come sincroni di default, il sorgente 26.11 no: la prosa segue il sorgente, dice che alcune pagine sono indietro e che il caso d'apertura vale prima della 26.2 o con `async_insert = 0`. Tutti gli insert dimostrativi portano `async_insert = 0` esplicito.
- **chDB diverso dal server:** `async_insert` vale 1 anche in chDB, ma la coda asincrona non è inizializzata: 200 insert con `async_insert = 1, wait_for_async_insert = 1` danno 200 parti da una riga, e `SYSTEM FLUSH ASYNC INSERT QUEUE` fallisce con «Cannot flush asynchronous insert queue because it is not initialized. (BAD_ARGUMENTS)». Dichiarato in prosa; il buffer si verifica su un server.
- Tenuti dalla versione precedente: conti delle parti, soglie, i tre errori con la demo (1.000 parti, 1.058, 201.000, `TOO_MANY_PARTS` a 116 giorni e all'insert 51), esempio svolto del lotto, writer Python, `misure_v2` con token (2 parti, 50.000 righe per parte).
- Nuovo: cinque casi di deduplicazione sulla tabella `lotti` (finestra 100), numeri dal runner: 2, 2.002, 3.002, 3.003 con `valore` 1, 3.006 (lotto 5 una riga, lotto 6 due). `CREATE TABLE … AS` copia la finestra: lo prova il task 4, dove la seconda copia è scartata (3 righe).
- Le tabelle replicate (finestra attiva di default) sono citate senza dettagli: replica fuori dal modulo.

### funzioni-e-aggregazioni
Fonti verificate (Context7 `/clickhouse/clickhouse-docs` e clickhouse.com/docs, 2026-11-29; URL controllati con HTTP 200 dopo i redirect):

- `rand()` non deterministico, argomento ignorato (solo contro l'eliminazione delle sottoespressioni comuni): https://clickhouse.com/docs/reference/functions/regular-functions/random-functions
- `position`/`positionCaseInsensitive` (posizione in byte da 1, 0 se assente), `LIKE`/`ILIKE` (`%`, `_`, escape con barra rovesciata doppia nelle stringhe, `%ago%` veloce quanto `position`), `match` (RE2, non ancorato), `extract` (primo gruppo catturato, o tutta la corrispondenza, stringa vuota se assente): https://clickhouse.com/docs/reference/functions/regular-functions/string-search-functions
- `toStartOfInterval` (intervalli in ore sempre dalla mezzanotte del giorno, origine opzionale), `toStartOfHour`, `toStartOfFifteenMinutes`: https://clickhouse.com/docs/reference/functions/regular-functions/date-time-functions
- Combinatore `-If` (valore di default se la condizione non è mai vera; `avg` su nessuna riga `nan`, `avgOrDefaultIf`): https://clickhouse.com/docs/reference/functions/aggregate-functions/combinators
- `quantile`: campionamento a riserva fino a 8.192 valori, risultato non deterministico, livello di default 0,5; `quantiles` al posto di più `quantile` nella stessa query: https://clickhouse.com/docs/reference/functions/aggregate-functions/quantile, https://clickhouse.com/docs/reference/functions/aggregate-functions/quantiles
- `uniq`: campionamento adattivo, campione di hash fino a 65.536, raccomandato «in almost all scenarios»: https://clickhouse.com/docs/reference/functions/aggregate-functions/uniq
- `uniqExact`: stato che cresce senza limite: https://clickhouse.com/docs/reference/functions/aggregate-functions/uniqExact
- `count(DISTINCT)` eseguito con `count_distinct_implementation`, default `uniqExact`: https://clickhouse.com/docs/reference/functions/aggregate-functions/count
- `ORDER BY … WITH FILL FROM … TO … STEP` (STEP di default 1 secondo per `DateTime`, `INTERVAL` ammesso, colonne non riempite a default): https://clickhouse.com/docs/reference/statements/select/order-by
- `TO` non incluso: https://clickhouse.com/docs/guides/use-cases/real-time-analytics/time-series/time-series-filling-gaps

Decisioni:

- Dataset `web.accessi`: 300.000 righe da `numbers()`, ogni colonna da `cityHash64(number, '<etichetta>')` (non `rand()`, che cambierebbe a ogni esecuzione); buco nei log 03:00–03:45 (restano 290.576 righe), incidente 500 sul checkout 14:00–14:30, coda lenta del 2%. Visitatori da un insieme di 200.000 id: 153.073 distinti nel giorno, oltre i 65.536 hash di `uniq`, circa 3.000 per quarto d'ora.
- Esempio svolto: `uniq` 153.062 contro `uniqExact` 153.073, −11, −0,0072%; nei 93 quarti d'ora con dati 0 differenze; in scala su `numbers()` +0,315% (100.000), +0,194% (1.000.000), −0,161% (10.000.000).
- Il p99 di `quantile` (2.856,89) differisce da `quantileExact` (2.748) di circa il 4%; in chDB la stima è uguale tra esecuzioni, la prosa dice che su un server può cambiare (la documentazione la dichiara non deterministica).
- Gli errori: buco senza `WITH FILL` (9 bucket su 12), somma degli unici orari (281.616 contro 153.073, 1,84 volte), media contro quantile (162 ms contro p99 2.748 ms). L'errore «media dei p95 dei bucket» non si vede su questi dati (194 contro 194) ed è stato scartato.
- Le sezioni «Quantili: mediana, p95 e p99» e «GROUP BY a intervalli di tempo con WITH FILL» sono i punti a cui `dashboards` e `anomaly-detection` possono linkare.
- Comportamento chDB uguale al server per tutto ciò che la lezione usa; il runner non scrive file.
- Fix di revisione: `positionCaseInsensitive` ignora le maiuscole solo per l'ASCII (`'CITTÀ'`/`'città'` → 0, `positionCaseInsensitiveUTF8` → 1, dal runner); terzo argomento di `toStartOfInterval` origine o fuso orario, fuso anche per `toStartOfHour`/`toDate` (pagina date-time); GROUP BY a due chiavi (ora, sezione): checkout 14:00 858 richieste e 159 errori, carrello 18–20 errori l'ora. La lezione `dashboards` raggruppa per minuto da un rollup, senza `WITH FILL`: la prosa dice solo questo.

### dizionari
Passo preliminare (2026-11-30): chDB 4.5.1 carica un dizionario con sorgente `CLICKHOUSE(TABLE … DB …)` e `CLICKHOUSE(QUERY …)` locale, con layout `FLAT`, `HASHED`, `HASHED_ARRAY` e `COMPLEX_KEY_HASHED`; `dictGet`, `dictGetOrDefault`, `dictHas`, `dictionary()`, `SELECT` dal nome del dizionario, `SYSTEM RELOAD DICTIONARY`, `CREATE OR REPLACE DICTIONARY`, il JOIN `direct` e `system.dictionaries` funzionano. Tutti i blocchi della lezione sono quindi `sql` eseguiti; il runner non scrive file.

Fonti verificate (Context7 `/clickhouse/clickhouse-docs` e clickhouse.com/docs, pagine `.md` lette il 2026-11-30, URL con HTTP 200 dopo i redirect):

- Sintassi `CREATE [OR REPLACE] DICTIONARY … PRIMARY KEY … SOURCE … LAYOUT … LIFETIME`, attributi con `DEFAULT`: https://clickhouse.com/docs/reference/statements/create/dictionary
- Sorgente ClickHouse (`host` locale senza rete, `db`, `table`, `where`, `query` con colonne associate per nome, `table`/`where` non combinabili con `query`; in Cloud `user` e `password` di un utente diverso da `default`, altrimenti `BAD_ARGUMENTS`): https://clickhouse.com/docs/reference/statements/create/dictionary/sources/clickhouse
- `LIFETIME(MIN … MAX …)` con istante casuale uniforme, `LIFETIME(0)` senza ricaricamento, versione vecchia interrogabile durante l'aggiornamento, errore nel log e versione vecchia in servizio se l'aggiornamento fallisce, sostituzione atomica, `invalidate_query` e `update_field`: https://clickhouse.com/docs/reference/statements/create/dictionary/lifetime
- Layout: https://clickhouse.com/docs/reference/statements/create/dictionary/layouts/overview; `flat` (chiave `UInt64`, `max_array_size` 500.000, memoria proporzionale alla chiave più grande, eccezione se la chiave è più grande, layout più veloce): https://clickhouse.com/docs/reference/statements/create/dictionary/layouts/flat; `hashed` (decine di milioni di elementi) e `complex_key_hashed`: https://clickhouse.com/docs/reference/statements/create/dictionary/layouts/hashed
- Buone pratiche (`hashed_array` default consigliato, `complex_key_*` per chiavi non convertibili in `UInt64`, dati non compressi in memoria, `dictGet` nel `WHERE` su molte righe senza indici, dizionari al posto dei JOIN su dimensioni piccole): https://clickhouse.com/docs/concepts/features/dictionaries/best-practices
- Guida ai dizionari (JOIN `direct` con un dizionario a destra, `LEFT ANY JOIN`, `SYSTEM RELOAD DICTIONARY`): https://clickhouse.com/docs/concepts/features/dictionaries
- `dictGet` (tupla di attributi, chiave semplice `UInt64`, chiave composta di una colonna passabile senza tupla, valore di default se la chiave manca), `dictGetOrDefault`, `dictHas`: https://clickhouse.com/docs/reference/functions/regular-functions/ext-dict-functions
- Funzione `dictionary()`: https://clickhouse.com/docs/reference/functions/table-functions/dictionary
- `system.dictionaries` (stati `NOT_LOADED`/`LOADED`/…, `bytes_allocated`, `element_count`, `last_exception`, dizionario pigro `NOT_LOADED` fino al primo uso): https://clickhouse.com/docs/reference/system-tables/dictionaries
- `SYSTEM RELOAD DICTIONARY`: https://clickhouse.com/docs/reference/statements/system

Decisioni:

- Caso: Black Friday 2026-11-27, catalogo `negozio.prodotti` di 400.000 prodotti (id 1–400.000) più 2.000 della linea Inverno (id da 1.000.001), `negozio.ordini` di 2.000.000 righe con il 12% Inverno dopo le 10:00. Il dizionario `FLAT` caricato prima delle 10:00 fallisce il ricaricamento con `ARGUMENT_OUT_OF_BOUND` («identifier should be less than 500000»); `system.dictionaries` resta `LOADED`, 400.000 elementi, `last_exception` valorizzato, e la dashboard mette 9.860 righe e 794.712,22 € sotto «n/d» (11,9% del fatturato dell'ora, 6.681.994,59 €). Correzione con `CREATE OR REPLACE DICTIONARY … LAYOUT(HASHED_ARRAY())`.
- **chDB diverso dal server (dichiarato in prosa):** la sessione del runner dura pochi secondi, quindi il ricaricamento periodico di `LIFETIME` non parte e viene forzato con `SYSTEM RELOAD DICTIONARY`. Il comportamento dopo l'errore (versione vecchia in servizio) coincide con quello descritto nella pagina LIFETIME. `dictionaries_lazy_load` vale 1 (default 1) in `system.server_settings` di chDB: stato `NOT_LOADED` fino alla prima `dictGet`, come da documentazione.
- Memoria misurata (`bytes_allocated`): `FLAT` 400.000 elementi 36,00 MiB; `FLAT(MAX_ARRAY_SIZE 2000000)` 402.000 elementi 56,00 MiB; `HASHED` 80,00 MiB; `HASHED_ARRAY` 52,00 MiB; `COMPLEX_KEY_HASHED` 6 paesi 32,68 KiB; `listino` (`HASHED`, un attributo) 16,00 MiB. Tabella `prodotti`: 15,15 MiB non compressa, 4,96 MiB compressa.
- Confronto misurato: `LEFT JOIN` con `prodotti` 500.304 righe e 5.584.103 byte letti; `dictGet` e JOIN `direct` con il dizionario 98.304 righe e 1.966.080 byte (12 granuli dell'ora); stesso risultato. I tempi non sono riportati perché variano tra esecuzioni.
- Chiave: `'1234'` e `toUInt32(1234)` funzionano su una chiave semplice, `'IT'` fallisce con `CANNOT_PARSE_TEXT`, `-1` con `CANNOT_CONVERT_TYPE` (output osservato in chDB). Il codice `GB` non è in `negozio.paesi`: 222.932 righe con area vuota.
- Link aggiunto in `data-warehousing/clickhouse.mdx` (sezione «Quando una dimensione cambia»); la frase su quella lezione (report storico che cambia dopo una categoria rinominata) è stata confrontata con il suo testo.
- Fix di revisione (2026-11-30):
  - Ritentativi dopo un caricamento fallito: `calculateNextUpdateTime` usa l'intervallo di `LIFETIME` solo con zero errori, altrimenti `calculateDurationWithBackoff` = `min(600, 5 + random(0, 2^(errori-1)))` secondi (errori limitati a 11). Fonti: https://github.com/ClickHouse/ClickHouse/blob/v26.11.1.2942-stable/src/Interpreters/ExternalLoader.cpp e https://github.com/ClickHouse/ClickHouse/blob/v26.11.1.2942-stable/src/Interpreters/IExternalLoadable.cpp. La prosa non dice più «ogni quattro-sei minuti» per i tentativi dopo l'errore.
  - `optimize_inverse_dictionary_lookup`: default `true`, dalla 25.12 (`system.settings_changes` di chDB e https://github.com/ClickHouse/ClickHouse/blob/v26.11.1.2942-stable/src/Core/Settings.cpp). Riscrive `dictGet(...) = 'Inverno'` in `id_prodotto IN (2000 chiavi)`. Misurato con `EXPLAIN indexes = 1` su `negozio.prodotti`: 1/50 granuli con l'impostazione attiva, 50/50 con 0. Su `negozio.ordini` (ordinata per `ts`): 2.402.000 righe lette con la riscrittura, 2.000.000 senza. La regola «dictGet nel WHERE senza indici» è attribuita alla guida alle buone pratiche ed è corretta anche in `data-warehousing/clickhouse.mdx`. È verificato solo il filtro di uguaglianza.
  - Obiettivo 4 riformulato: righe e byte letti dalla query con dictGet e dal JOIN, più la memoria del dizionario. La memoria del JOIN non viene misurata.

### materialized-views
Fonti verificate (clickhouse.com/docs, pagine lette il 2026-11-30, URL con HTTP 200 dopo i redirect; default letti da `system.settings` e `system.settings_changes` di chDB 4.5.1 = ClickHouse 26.11.1.1):

- Vista incrementale come trigger sui blocchi inseriti, la tabella sorgente sostituita dal blocco; con un `JOIN` scatta solo la tabella più a sinistra, le tabelle a destra non aggiornano la vista; filtro e trasformazione senza aggregare: https://clickhouse.com/docs/concepts/features/materialized-views/incremental-materialized-view
- `CREATE MATERIALIZED VIEW … TO`: colonne associate per nome, colonne mancanti al default; update, delete e drop di partizione sulla sorgente non cambiano la vista; `GROUP BY` solo dentro il blocco inserito; `POPULATE` (anche con `TO`, non in Cloud, non con `REFRESH`); errori delle viste e `materialized_views_ignore_errors`; refreshable `REFRESH EVERY`, primo refresh subito dopo la creazione salvo `EMPTY`, `SYSTEM WAIT VIEW`: https://clickhouse.com/docs/reference/statements/create/view
- `SummingMergeTree`: somma le colonne numeriche fuori dalla chiave, valore arbitrario per le altre, riga cancellata se tutte le somme sono 0, merge incompleti quindi `sum` e `GROUP BY` in lettura: https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/summingmergetree
- `AggregatingMergeTree`: una riga per chiave con la combinazione degli stati, colonne `AggregateFunction` e `SimpleAggregateFunction`, insert con `-State`, lettura con `GROUP BY` e `-Merge`: https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/aggregatingmergetree, https://clickhouse.com/docs/reference/data-types/aggregatefunction, https://clickhouse.com/docs/reference/data-types/simpleaggregatefunction, https://clickhouse.com/docs/reference/functions/aggregate-functions/combinators
- Backfill: confine nella vista più `INSERT INTO … SELECT` con il filtro opposto, `POPULATE` sconsigliato salvo dataset piccoli con ingestione ferma, tabella `Null` per i backfill pesanti: https://clickhouse.com/docs/data-modeling/backfilling
- Deduplicazione nelle viste dipendenti (servono `deduplicate_insert` e `deduplicate_blocks_in_dependent_materialized_views`, quest'ultima attiva dalla 26.2; async insert: un lotto in ingresso, un blocco in uscita): https://clickhouse.com/docs/concepts/features/operations/insert/deduplicating-inserts-on-retries
- Refreshable: rilettura dell'intero dataset, join complessi, incrementale scelta abituale, `system.view_refreshes`, `SYSTEM REFRESH VIEW`: https://clickhouse.com/docs/concepts/features/materialized-views/refreshable-materialized-view
- `system.settings_changes` (e https://github.com/ClickHouse/ClickHouse/blob/v26.11.1.2942-stable/src/Core/Settings.cpp): `deduplicate_blocks_in_dependent_materialized_views` 0 → 1 nella 26.2; `async_insert` 0 → 1 nella 26.2; `materialized_views_populate_atomically` nuova nella 26.8, default 1 (`POPULATE` atomico per sorgenti `MergeTree`/`Memory` in database `Atomic`, solo per gli insert dallo stesso server; `CREATE OR REPLACE` e database `Replicated` restano non atomici, in `Replicated` serve `database_replicated_allow_heavy_create`). `async_insert_select_as_async_insert`: un `INSERT … SELECT` verso una tabella con viste dipendenti resta sincrono. `optimize_on_insert` vale 1.

Decisioni:

- Tenuti dalla versione precedente: il caso «somma dei minuti» (189.705 e 189.771 contro 5.000), la derivazione 5.000 × (1 − e^−1) × 60, la tabella additive/non additive, i tre errori, `utenti_minuto_v2` con `uniqExactState` e `SimpleAggregateFunction`, il backfill su confine fisso, la sezione refreshable (ridotta). La data è ora fissa (2026-11-28) invece di `now()`, così i numeri non dipendono dal giorno di esecuzione; gli hash non cambiano.
- Nuovo: una vista non aggregante `acquisti_grandi` (filtro `importo >= 90`, `toDate`, centesimi interi, `ORDER BY (id_utente, ts)`): 30.176 righe dall'ora 3, utente 42 con 9 acquisti in 8.192 righe lette. Colonne per nome: `THERE_IS_NO_COLUMN` alla creazione per un alias sbagliato (osservato in chDB), default silenzioso per una colonna non prodotta (324 righe con `giorno` 1970-01-01).
- Nuovo: demo «scatta solo l'insert» su `fonte`/`copia` con finestra 100: retry di un `VALUES` scartato in entrambe (1.002 righe); dopo `ALTER DELETE`/`UPDATE` la sorgente ha 502 righe e somma 50.200, la copia 1.002 e 1.002; dopo `TRUNCATE` 0 contro 1.002. Provato a parte (non in lezione): con `deduplicate_blocks_in_dependent_materialized_views = 0` il retry entra due volte nella destinazione, come da documentazione.
- Nuovo: `OPTIMIZE … FINAL` sulla v1 porta l'ora 1 da 120 a 60 righe ma la somma degli unici resta sbagliata (190.637).
- Backfill: la vista resta senza filtro sul confine (gli eventi in ritardo dopo il backfill entrano, come il lotto da 500); la prosa riporta l'alternativa della guida (`WHERE ts >= T` nella vista) e il rischio opposto. Totali 1.501.000 = 1.501.000; ora 1 con 5.150 utenti e 301.500 eventi.
- `POPULATE`: la prosa non dice più che perde righe in ogni caso; dice che dalla 26.8 è atomico per sorgenti `MergeTree` sullo stesso server, e che restano gli altri limiti. In chDB 26.11 `POPULATE` con `TO` funziona (provato a parte).
- Refreshable: ora 5, refreshable 210.132 «fedele» e 89.868 «nuovo», incrementale 150.190 e 149.810; un giro rilegge 1.806.500 righe. Tolta la frase «il join è uno snapshot della dimensione», non presente nella documentazione: la prosa usa «le tabelle a destra non fanno scattare la vista».
- **chDB diverso dal server (dichiarato in prosa):** la coda degli insert asincroni non è attiva, quindi la vista gira su ogni insert senza buffer. Tutto il resto (trigger, deduplicazione, mutazioni, merge, refresh) coincide con la documentazione.
- Prerequisito passato da `dashboards` (ora order 10) a `funzioni-e-aggregazioni`.
- Fix di revisione (2026-11-30): `APPEND INCREMENTAL` (ogni refresh legge solo le righe arrivate dal precedente; una sola sorgente `MergeTree`, niente join) verificato su https://clickhouse.com/docs/reference/statements/create/view; colonna raggruppata fuori dalla chiave in `SummingMergeTree` sommata se numerica; task 3 chiede il backfill; risposta 5 limitata alle viste incrementali, con attesa della mutazione; motivo di `async_insert = 0` nella demo.

### cdc-pattern
Fonti verificate (clickhouse.com/docs, pagine `.md` lette il 2026-11-30, URL con HTTP 200 dopo i redirect; default letti da `system.settings`, `system.merge_tree_settings` e `system.settings_changes` di chDB 4.5.1 = ClickHouse 26.11.1.1):

- `ReplacingMergeTree([ver [, is_deleted]])`: duplicati per `ORDER BY` e non `PRIMARY KEY`; deduplica solo ai merge, a un'ora non pianificabile, alcuni dati possono restare non fusi; `OPTIMIZE` da non usare come abitudine; senza `ver` vince l'ultima inserita, con `ver` la più alta, a parità l'ultima inserita; `ver` di tipo `UInt*`, `Date`, `DateTime`, `DateTime64`; `is_deleted` `UInt8`, solo insieme a `ver`; la riga di cancellazione resta dopo il merge per nascondere versioni più vecchie in ritardo; pulizia con `allow_experimental_replacing_merge_with_cleanup` e `OPTIMIZE … FINAL CLEANUP`, oppure automatica con `enable_replacing_merge_with_cleanup_for_min_age_to_force_merge`, `min_age_to_force_merge_on_partition_only`, `min_age_to_force_merge_seconds`; «eventual correctness»: https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/replacingmergetree
- Guida: mutation sconsigliate per molti piccoli cambiamenti; colonne di `ORDER BY` immutabili, chiave primaria della sorgente inclusa; `FINAL` più costoso senza filtro sulla chiave; `PREWHERE` non usato con `FINAL` se il `WHERE` non usa la chiave; partizioni con chiave immutabile e `do_not_merge_across_partitions_select_final`; condizioni per `CLEANUP` (nessuna versione vecchia dopo, repliche sincronizzate, insert fermi) e cancellazioni sotto il 10%: https://clickhouse.com/docs/concepts/features/operations/update/replacing-merge-tree
- `FINAL` (fonde in lettura, può leggere le colonne della chiave primaria, più costoso in calcolo e memoria ma meno di `OPTIMIZE`, alternativa con un'aggregazione, impostazione `final`): https://clickhouse.com/docs/reference/statements/select/from
- Debezium PostgreSQL: campo `op` (`c`, `u`, `d`, …), `before`/`after` (il `before` dipende da `REPLICA IDENTITY`), `lsn` nel blocco `source`: https://debezium.io/documentation/reference/stable/connectors/postgresql.html
- `CollapsingMergeTree` ammette solo inserimento strettamente consecutivo, `VersionedCollapsingMergeTree` qualunque ordine (per il paragrafo di rimando): https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/versionedcollapsingmergetree
- Da `system.settings_changes`: `optimize_move_to_prewhere_if_final` 0 → 1 nella 26.10 (solo condizioni sulla sola chiave di ordinamento: la guida è superata su questo punto, e la prosa lo dice); `enable_automatic_decision_for_merging_across_partitions_for_final` nuova nella 26.2 con valore 1 (espressione di partizione deterministica e colonne tutte nella chiave primaria); `async_insert` 0 → 1 nella 26.2. Valori attuali: `do_not_merge_across_partitions_select_final` 0, `final` 0, `optimize_on_insert` 1, `allow_experimental_replacing_merge_with_cleanup` 0, `enable_replacing_merge_with_cleanup_for_min_age_to_force_merge` 0, `min_age_to_force_merge_seconds` 0.

Decisioni:

- Tenuti dalla versione precedente: il caso d'apertura (150.000 righe e 15.052.863,68 contro 90.000 e 9.025.122,29), il conto a mano, `flusso_cdc`, `ordini_v1` con i tre errori, `ordini_v2` con `ReplacingMergeTree(_versione, _eliminato)`, la riconciliazione a due zeri, la sezione sulla riconciliazione a versione fissa, le domande su `now()` e su 130.000 contro 90.000. L'idea chiave è passata nell'intro, prima del blockquote degli obiettivi.
- Insert delle demo con `async_insert = 0`: i numeri senza `FINAL` (130.000) dipendono dalle parti, e un server dalla 26.2 può accorpare insert piccoli. chDB non ha la coda asincrona attiva (dichiarato in prosa), quindi i numeri non cambiano.
- Nuovo: costo di `FINAL` misurato con le statistiche del runner, con `SETTINGS max_threads = 1` sulle letture confrontate: conteggio completo 130.000 righe lette, filtro sulla chiave 16.384 (7,9 volte in meno), filtro su `stato` 130.000 (20.000 spediti, `stato` fuori dalla chiave di ordinamento: l'indice primario non scarta granuli); `argMax` + `GROUP BY` 130.000, stesso risultato (90.000, 9.025.122,29), nessun vantaggio di lettura. Con `FINAL` in parallelo le righe lette crescono perché alcune vengono rilette: conteggio completo 130.000 con 1 thread, 146.384 con 2, 194.464 con 8 e 16 (misurato in chDB); il filtro sulla chiave e `argMax` restano a 16.384 e 130.000 (misura del revisore).
- Nuovo: righe cancellate. Dopo `OPTIMIZE … FINAL` 100.000 righe di cui 10.000 cancellazioni; evento in ritardo per l'ordine 10 (versione 102 < 104) nascosto; `OPTIMIZE … FINAL CLEANUP` senza impostazione fallisce con `SUPPORT_IS_DISABLED` (osservato in chDB); dopo la pulizia 90.000 righe, l'evento in ritardo per l'ordine 20 lo resuscita: 90.001 ordini e 9.025.123,29.
- «Replacing o Collapsing» ridotta a un paragrafo con rimando in prosa a `delete-e-update` (non ancora esistente, vedi «Link da aggiungere»); tolti gli esempi `ordini_collapsing`/`ordini_versioned`, che passano a quella lezione.
- Fix di revisione (2026-11-30): l'upsert sostituisce la riga intera, le colonne non nominate prendono il default (domanda 2: insert con la sola città, email vuota, verificato dal runner); `argMax` a parità di versione non è deterministico (https://clickhouse.com/docs/reference/functions/aggregate-functions/argMax), due `argMax` separati possono prendere righe diverse, rimedio `argMax(tuple(…), versione)` provato a parte (90.000, 9.025.122,29).
- Verifica: task d'esame sui `clienti` (`ReplacingMergeTree(aggiornato_il, eliminato)`, `DEFAULT 0` sul flag; risultato 1 Roma, 2 Torino) e parità di versione (vince l'ultima inserita, `anna.rossi@esempio.it`), entrambi eseguiti dal runner; più due domande concettuali tenute e una nuova su `CLEANUP` notturno.
- Prerequisito aggiunto: `clickhouse-ottimizzazione` (parti, merge, `async_insert`). `difficulty`, `title`, URL e immagine invariati; `duration` 40 → 50 min.
- **chDB diverso dal server:** solo la coda di `async_insert`; merge, `FINAL`, `OPTIMIZE … CLEANUP`, `SYSTEM STOP/START MERGES` si comportano come da documentazione.

### delete-e-update
Fonti verificate (clickhouse.com/docs, pagine `.md` lette il 2026-11-30; default letti da `system.settings`, `system.merge_tree_settings` e `system.settings_changes` di chDB 4.5.1 = ClickHouse 26.11.1.1):

- `DELETE FROM [db.]table [ON CLUSTER] [IN PARTITION …] WHERE expr`; maschera nascosta `_row_exists` presente solo nelle parti con righe cancellate; `SELECT` riscritte con `PREWHERE _row_exists`; con `lightweight_delete_mode = 'alter_update'` (default) il `DELETE` diventa `ALTER TABLE … UPDATE _row_exists = 0 WHERE …`; parti Wide: riscritta solo la maschera, il resto in hard link; parti Compact riscritte intere; righe tolte dal disco al merge successivo; `min_age_to_force_merge_seconds` per un tempo prevedibile; `DROP PARTITION` per cancellazioni frequenti; proiezioni bloccano il `DELETE` di default (`lightweight_mutation_projection_mode`): https://clickhouse.com/docs/reference/statements/delete e https://clickhouse.com/docs/concepts/features/operations/delete/lightweight-delete
- `lightweight_deletes_sync` default 2 (0 asincrono, 1 server corrente, 2 tutte le repliche, 3 repliche attive): https://clickhouse.com/docs/reference/settings/session-settings/lightweight#lightweight_deletes_sync ; `lightweight_delete_mode` (`alter_update`, `lightweight_update`, `lightweight_update_force`): stessa pagina. In chDB 26.11: `lightweight_deletes_sync` 2, `lightweight_delete_mode` `alter_update`.
- `apply_deleted_mask` (default 1; a 0 le righe cancellate tornano leggibili, per debug): https://clickhouse.com/docs/reference/settings/session-settings/apply
- `APPLY DELETED MASK`: mutation pesante, equivale a `ALTER TABLE … DELETE WHERE _row_exists = 0`: https://clickhouse.com/docs/reference/statements/alter/apply-deleted-mask
- Mutation: riscrivono parti intere, nessuna atomicità, ordinate per creazione, ordinate parzialmente con gli insert, non bloccano gli insert, nessun rollback, `KILL MUTATION`, `system.mutations`, `finished_mutations_to_keep`: https://clickhouse.com/docs/reference/statements/alter#mutations ; `ALTER TABLE … DELETE` (pesante, suggerisce `DELETE FROM`, Replacing o Collapsing per cancellazioni frequenti): https://clickhouse.com/docs/reference/statements/alter/delete ; `ALTER TABLE … UPDATE` (non per uso frequente, niente colonne di chiave): https://clickhouse.com/docs/reference/statements/alter/update ; colonne `is_done`, `parts_to_do`, `latest_fail_reason`: https://clickhouse.com/docs/reference/system-tables/mutations
- `mutations_sync` default 0 sul server: https://clickhouse.com/docs/reference/settings/session-settings/mutations#mutations_sync . **chDB diverso:** in chDB 26.11 `mutations_sync` vale 1 di default (`system.settings`, colonna `default`). La lezione scrive `SETTINGS mutations_sync = 1` e lo dichiara in prosa.
- Update leggero `UPDATE … SET … WHERE`: patch part, visibile subito, materializzata da merge e mutation; richiede `enable_block_number_column` e `enable_block_offset_column`; fino a circa il 10% delle righe; update troppo frequenti → «too many parts»; patch in partizioni `patch-<hash>-<partizione>`: https://clickhouse.com/docs/reference/statements/update . `enable_lightweight_update` 0 → 1 nella 25.8 (`system.settings_changes`), tier Production in 26.11. Senza le colonne di blocco chDB risponde `NOT_IMPLEMENTED` (osservato); dopo `MODIFY SETTING` sulla tabella esistente l'update funziona.
- `CollapsingMergeTree(Sign)`: `Sign` `Int8`, 1 stato e −1 annullamento; quattro regole del merge su gruppi consecutivi con la stessa chiave; errore logico nel log con due o più stati (o annullamenti) in eccesso; lettura con `sum(Sign)`, `sum(Sign * x)`, `HAVING sum(Sign) > 0`; `count`/`sum`/`avg` sì, `min`/`max` no; `FINAL` sconsigliato su milioni di righe: https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/collapsingmergetree
- `VersionedCollapsingMergeTree(sign, version)`: inserimento in qualunque ordine (Collapsing solo strettamente consecutivo); al merge cancella le coppie con stessa chiave, stessa versione e segno opposto; versione aggiunta in fondo alla chiave se assente (osservato: `sorting_key` = `id_ordine, versione`): https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/versionedcollapsingmergetree
- `non_replicated_deduplication_window` 0 (letto in `system.merge_tree_settings` di chDB; pagina della documentazione non trovata con l'URL a gruppi).

Decisioni:

- Lezione nuova, `order: 9`, prerequisito `cdc-pattern`. Dal vecchio `cdc-pattern` (commit 05580f0f) presi `ordini_collapsing`/`ordini_versioned`, con tre insert separati (annullamento, «pagato», «nuovo») e un solo `OPTIMIZE`: lì vale la seconda regola e resta +1 «nuovo». Fix di revisione (2026-11-30): l'esito dopo il merge dipende da se le righe sono già passate per la logica del collasso. Se annullamento e «pagato» ci sono passati prima che arrivi «nuovo» (stesso insert con `optimize_on_insert = 1`, oppure un merge/`OPTIMIZE` intermedio, cioè il caso normale con i merge in background), in chDB 26.11 restano (−1 «nuovo», +1 «nuovo»): `FINAL` dà «nuovo», `sum(segno) … HAVING sum(segno) > 0` nessuna riga. Osservato, non documentato (le regole della pagina descrivono un singolo merge); mostrato nella lezione con la tabella `ordini_coppia`, e nota accanto alla tabella delle regole. Con `optimize_on_insert = 0` e un solo merge finale il risultato segue la seconda regola.
- Correzione rispetto alla vecchia lezione: «la somma con segno non dipende dall'ordine d'arrivo» vale solo prima del merge; dopo l'`OPTIMIZE` `sum(segno)` restituisce «nuovo» (tre insert) oppure nessuna riga (coppia già collassata). La prosa lo dice.
- Fix di revisione: in `VersionedCollapsingMergeTree` l'annullamento porta la versione dello stato che annulla (detto in prosa); «una mutation alla volta» sostituito con l'ordine di creazione applicato a ogni parte; spiegato «replicata» (`replicated_deduplication_window` 10.000 in chDB 26.11; potatura automatica delle partizioni con `optimize_mutations_with_partition_pruning` solo sulle replicate).
- Esempio svolto: `stati_ordine`, 4 insert (100.000 + 100.000 + 50.000 + 10.000 = 260.000 righe), `sum(segno)` 90.000 e `sum(importo * segno)` 9.025.122,29 (gli importi del CDC), conteggio grezzo per stato 150.000/80.000/30.000, con segno 50.000/20.000/20.000; dopo `OPTIMIZE FINAL` 90.000 righe, 0 annullamenti, stesso fatturato.
- Delete leggero: 300.000 ordini in tre partizioni mensili da 100.000 righe (una parte ciascuna), cliente 42 = 60 righe; dopo il `DELETE` 299.940 righe e 29.972.620,19; 60 righe con `apply_deleted_mask = 0`; `has_lightweight_delete = 1` sulle tre parti; `system.mutations`: `UPDATE _row_exists = 0 WHERE id_cliente = 42`; `OPTIMIZE … PARTITION 202609 FINAL` → 99.980 righe solo a settembre, 40 righe ancora su disco; `APPLY DELETED MASK` → 99.980 per parte, 0 righe.
- Le partizioni rendono deterministico il numero di parti (un insert = una parte, nessun merge fra mesi) senza `SYSTEM STOP MERGES`: una prova con `SYSTEM STOP MERGES` seguito da `DELETE` e `ALTER … UPDATE` non è terminata in chDB entro 120 secondi (istruzione bloccata non individuata, output bufferizzato), quindi la lezione non ferma i merge su `ordini`.
- Errori: `count()` al posto di `sum(segno)`; una mutation per evento; insert ripetuto (oggetto 7: 2 segni e 20 prima del merge, una riga dopo; annullamento orfano 8: −1, scartato da `HAVING`, resta dopo il merge).
- Verifica: task delete leggero con `IN PARTITION` (548 righe, 299.392 restanti), task `sessioni` con `CollapsingMergeTree` (1: 7 pagine, 210 s; 2: 3 pagine, 40 s), più tre domande su conteggi, scadenza di cancellazione, `mutations_sync` sul server.
- Insert con `async_insert = 0`, come nelle lezioni precedenti.

### dashboards
Lezione di contesto (nessun obiettivo in proprio); la terza domanda finale è un task in stile esame (`-Merge` su bucket di 15 minuti).

Fonti verificate (pagine `.md` lette il 2026-11-30; default letti da `system.settings` di chDB 4.5.1 = ClickHouse 26.11.1.1):

- Query cache: `use_query_cache`, scadenza di default 60 secondi, cache non transazionale, voci non condivise tra utenti di default, risultati con funzioni non deterministiche (`now()`) non messi in cache: https://clickhouse.com/docs/concepts/features/performance/caches/query-cache
- `query_cache_nondeterministic_function_handling` default `throw` (eccezione e nessuna scrittura in cache), `query_cache_ttl` 60: https://clickhouse.com/docs/reference/settings/session-settings/query-cache
- `uniqExact` (stato senza limite), `uniq`, `WITH FILL`: vedi la sezione `funzioni-e-aggregazioni`; vista incrementale sui blocchi inseriti, `AggregatingMergeTree`, refreshable: vedi `materialized-views`.

Decisioni:

- Tenuti: il caso della sala controllo (16 pannelli, 40 browser, 128 query/s, 221 milioni di righe/s), il falso crollo, 42 rifiuti su 1.200, mermaid, i tre errori, la tabella operativa/analitica, la definizione YAML dei pannelli.
- «Adesso» fisso (2026-11-27 11:00:12 UTC) al posto di `now()`: numeri ripetibili e minuto aperto con 8 eventi su 40. Il rollup ha il gateway in chiave (prima mancava, benché il caso sorvegliasse il tasso per gateway); l'incidente colpisce solo `gateway_b` (35%, totale 20%).
- Rollup resistente ai retry (`uniqExactState`, `uniqExactIfState`), coerente con `streaming`: prima usava `countState`/`sumState`. Demo del retry: grezza 80, rollup 40.
- Misurato (24 ore, `max_threads = 1`): grezza `count()` 59.400 righe e 237.600 byte; grezza `uniqExact` 59.400 e 712.800; rollup `uniqExact` 6.656 e 1.304.576; `uniq` 6.656 e 718.848; `count` 6.656 e 133.120. Il rollup riduce le righe ma con stati esatti legge più byte: la lezione lo dice. Nessun tempo misurato.
- Corretta la freschezza (prima calcolata riga per riga); aggiunta la serie con `WITH FILL` a connettore fermo. Tolta la soglia «p99 sotto 50 ms», senza fonte: ora è un obiettivo di esempio.
- **chDB diverso dal server (dichiarato in prosa):** `SELECT now() SETTINGS use_query_cache = true` gira senza errore, mentre la documentazione prevede l'eccezione.

### anomaly-detection
Lezione di contesto (nessun obiettivo in proprio); la quarta domanda finale è un task in stile esame (mediana e MAD per piattaforma).

Fonti verificate (2026-11-30):

- Z modificato `0,6745 (x − mediana) / MAD`, soglia 3,5 in valore assoluto (Iglewicz e Hoaglin): https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm
- `quantile`/`median` (campione fino a 8.192 valori) e `WITH FILL`: vedi la sezione `funzioni-e-aggregazioni`. In `system.functions` di chDB 26.11 nessuna funzione per il MAD: si calcola con due `median`.

Decisioni:

- Tenuti: il caso (soglia 50, 240 notifiche a notte, 403.200 euro), la tabella soglia/baseline, la formula, mermaid, il conto con Poisson, i tre errori, la query su mediana e MAD, YAML di alerting, regole contro modelli.
- Corretto: il rollup sintetico non ha più righe a zero (82.443 righe, 41.220 di iOS), come un rollup alimentato da eventi; la vecchia query, che partiva dalle righe osservate, durante il guasto non avrebbe trovato iOS. La rilevazione genera la griglia dei minuti dalla baseline e fa `LEFT JOIN` con `join_use_nulls = 0`.
- Risultati: `ios` 3 minuti anomali, 0 contro 40,5, Z da -43 a -18; `web` 59,7 contro 59,5, Z da -2 a 2,7. Notifiche con `repeat_interval` 30 minuti: 8 (prima 9). Aggiunte la demo SQL di media contro MAD (limiti -337,66 e 35,31) e del conto di Poisson.
- Tolto il link a Chandola (DOI che risponde 403 alle richieste automatiche, contenuto non letto); la soglia dell'80% di avvisi azionabili è ora un esempio.
- Fix di revisione (2026-11-30): rilevazione e task d'esame aggregano prima per `piattaforma, minuto` (un rollup da vista ha una riga per blocco inserito finché non passa un merge); la tabella demo è dichiarata consolidata e la somma non resistente ai retry. In `dashboards` e qui la freschezza ferma significa solo «non arrivano dati»: per instradare serve un segnale indipendente (lag del consumer, heartbeat, contatori del produttore).

### cheat-sheet
Lezione di contesto (indice del modulo): tabella dei 21 obiettivi con sintassi minima e lezione responsabile, script `sql` unico sul database `ripasso`, mappa sintomo -> lezione, budget di latenza, tre antipattern; la prima domanda finale è un task in stile esame (vista con stati su `AggregatingMergeTree`).

Fonti (2026-11-30):

- Esame (2 ore, 10-12 task pratici, soglia 70%, documentazione di clickhouse.com ammessa, niente strumenti di IA): https://clickhouse.com/learn/certification
- Sintassi, default e numeri citati: copiati dalle lezioni responsabili, con le fonti elencate nelle rispettive sezioni di questa scheda.

Decisioni:

- Tenuti dalla versione precedente: il caso della piattaforma di scommesse, il mermaid (ridisegnato), la mappa sintomo -> lezione (ora 12 righe nell'ordine nuovo, esclusa la scheda stessa), il budget di latenza (stessi numeri), i tre antipattern e le domande sul flush, sul budget e sull'allarme.
- Corretti: il caso `TOO_MANY_PARTS` vale prima della 26.2 o con `async_insert = 0`; il vecchio scheletro SQL salvava `count()` in un rollup da vista (conta due volte i retry) ed è sostituito dallo script `ripasso`; il rollup esatto legge meno righe ma più byte; le righe lette con `FINAL` dipendono dai thread; la freschezza ferma non identifica il guasto; i minuti senza righe valgono zero.
- Lo script usa `s3()` (con `LIMIT 1000`), quindi il runner richiede la rete. Scrive `ordini.csv`, `ordini.tsv`, `ordini.parquet` nella cartella corrente (già in `.gitignore`).
- Fix di revisione (2026-11-30): confronto dei byte del rollup contro la grezza con `uniqExact` (712.800, non i 237.600 del `count()`); indici e projection dimostrati su `ripasso.ordini_indici` (granuli da 8 righe, ordinata per `ts`): `minmax` 10 granuli su 126, `set` 123, poi `ReadFromMergeTree (per_canale)` con 45 (runner).
- Non eseguite nello script, perché copiate dalle lezioni: `FROM INFILE` (clausola del client), `DELETE … IN PARTITION`.
- `category` passata da «Sintesi Operativa» a `Tecnico`, come da vincoli del piano.
- Revisione finale (2026-11-30), ambiente e ClickHouse Cloud: la pagina d'esame parla di «a ClickHouse service» con `clickhouse-client` in un ambiente HackerRank e non nomina ClickHouse Cloud: https://clickhouse.com/learn/certification
- Motori in Cloud (`MergeTree` -> `SharedMergeTree`, visibile in `SHOW CREATE TABLE`): https://clickhouse.com/docs/products/cloud/guides/cloud-compatibility, https://clickhouse.com/docs/products/cloud/features/infrastructure/shared-merge-tree
- Database `Shared` assegnato automaticamente: https://clickhouse.com/docs/products/cloud/features/infrastructure/shared-catalog
- Deduplicazione degli insert su Shared MergeTree: https://clickhouse.com/docs/integrations/language-clients/python/advanced-inserting; finestra `replicated_deduplication_window` (ClickPipes): https://clickhouse.com/docs/integrations/clickpipes/kafka/best-practices
- `file()` relativo a `user_files_path` del server: https://clickhouse.com/docs/reference/functions/table-functions/file; file locali da `clickhouse-client` verso un servizio Cloud: https://clickhouse.com/docs/integrations/data-ingestion/insert-local-files

### caso-studio
Lezione di contesto (nessun obiettivo in proprio): progetto unico dal file all'allarme che usa almeno una volta ogni categoria d'esame, con una tabella finale categoria -> punto del progetto -> lezione. La prima domanda finale è un task in stile esame (bucket di 10 minuti con `-Merge`).

Fonti verificate (2026-11-30):

- Vista incrementale come trigger sui blocchi inseriti (non reagisce a `DELETE`/`ALTER` sulla sorgente; il runner lo mostra: raw 150, rollup 180 dopo il delete): https://clickhouse.com/docs/materialized-view/incremental-materialized-view
- Motore Kafka: `kafka_skip_broken_messages`, `kafka_handle_error_mode` con valori `default`, `stream` (colonne virtuali `_error`, `_raw_message`), `dead_letter_queue` (`system.dead_letter_queue`): https://clickhouse.com/docs/engines/table-engines/integrations/kafka
- Esame e categorie: https://clickhouse.com/learn/certification
- Il resto (file() e trasformazioni, `COMPLEX_KEY_HASHED` e `dictGet` con tupla, minmax, ReplacingMergeTree e FINAL, delete leggero e `lightweight_mutation_projection_mode`, `async_insert` dalla 26.2, `join_use_nulls`): fonti nelle sezioni delle lezioni responsabili.

Decisioni:

- Tenuti: lo scenario della vendita lampo (4 gateway, 150 tentativi al minuto, 30 minuti, guasto `PREPAID_IT` dalle 12:14, retry del 9%), la vista ingenua come controesempio, il rollup con stati `uniqExact`, l'allarme per gateway su tre minuti chiusi, il conto del danno (127 approvati al minuto, 22.860 euro), le domande su tre confronti, 12:17 e persistenza.
- Nuovi: il caricamento da un export CSV con trasformazioni (ISO con `Z`, esito maiuscolo, centesimi); dizionario dei gateway per instradare; indice minmax su `order_id` (granuli da 256 righe: 15 su 76); tabella `pagamenti` `ReplacingMergeTree(ingested_at)` alimentata da una vista senza aggregazione, chiave `(payment_gateway, occurred_at, event_id)` (colonne immutabili per un tentativo); 30 pagamenti di prova tolti con `DELETE FROM` e cella del rollup ricostruita con `ALTER TABLE … DELETE` più `INSERT … SELECT`; allarme come vista parametrica con griglia dall'anagrafica e `LEFT JOIN`.
- Tolti: la stima del ricavo `uniqExact × avgIf` (sostituita dai ricavi esatti con `FINAL`); il criterio «connettore esterno quando serve una dead letter queue» (il motore nativo la ha, `kafka_handle_error_mode`); il conto delle parti al minuto con flush a un secondo.
- Corretti i punti segnalati: la freschezza ferma dice solo «non arrivano dati», instradamento con un segnale indipendente e sospensione dell'allarme per gateway quando tacciono tutti; minuti senza righe a zero (regola ingenua alle 12:33: nessuna riga; griglia: quattro gateway); il rollup ha 240 righe per 120 chiavi finché i merge sono fermi, quindi ogni lettura fonde con `-Merge` e `GROUP BY`; byte del rollup misurati (raw 19.632 righe e 320.167 byte, rollup 240 e 97.338: 82 volte meno righe, 3,3 volte meno byte), con rimando a `dashboards` dove il rollup esatto legge più byte; `async_insert = 0` con la nota sulla 26.2; la vista incrementale copia i retry anche in `pagamenti` (16.173 righe senza `FINAL`, 14.865 con).
- Numeri dal runner (8 blocchi, 47 istruzioni). `SYSTEM STOP MERGES` su rollup e pagamenti per osservare le tabelle prima dei merge, riattivati prima dei delete. Il file `checkout_export.csv` scritto nella cartella corrente è in `.gitignore`.
- Fix di revisione (2026-11-30): `quantileState` non regge i retry (p95 del rollup contro p95 con una copia per evento: 105 celle su 120 diverse, scarto massimo 13,15 ms, runner); idea chiave, obiettivo e commento limitati ai conteggi; la ricostruzione della cella legge la raw con `LIMIT 1 BY event_id`. Istante di valutazione passato come `toString(toStartOfMinute(now('UTC')))` (verificato nel runner: chDB ha fuso `Europe/Berlin`, `now()` differisce di un'ora; un'espressione come parametro della vista funziona). `SETTINGS join_use_nulls = 0` dentro la vista (con `join_use_nulls = 1` nella sessione l'allarme delle 12:17 restituisce ancora 1 riga). Tolto il mascheramento dei dati personali come motivo per il connettore esterno.
- `category` da «Lab» a `Tecnico`; `duration` 50 -> 60 min; cheat-sheet: controllo della riga «Ricavi doppi» aggiornato (`sum` con `FINAL` sui pagamenti), stesso numero di parole.

## Link da aggiungere

Nessuno al momento.
