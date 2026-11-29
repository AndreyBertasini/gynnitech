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

Verifica: lo stesso comando su `src/content/corso/real-time-analytics/cdc-pattern.mdx` deve uscire con 0 e stampare «3 blocchi, 29 istruzioni eseguite» e «ClickHouse 26.11.1.1 · chDB 26.11.1». Il venv `<scratchpad>/chvenv` di Windows non serve.

Note: il README del runner dice «verificato su chDB 4.4.0 = ClickHouse 26.9.2.1»; qui gira 26.11.1.1, quindi rifare il confronto se un comportamento differisce. `cdc-pattern.mdx` passa: nessun debito da sanare nel Task 7.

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

`streaming`, `clickhouse-ottimizzazione`, `dashboards`, `anomaly-detection`: nessun obiettivo in proprio. `cheat-sheet` mappa tutti e 21; `caso-studio` e `simulazione-esame` li usano.

## Ordine (`order`)

1 `streaming` · 2 `clickhouse-fondamenti` · 3 `caricare-dati-file-s3` · 4 `clickhouse-ottimizzazione` · 5 `funzioni-e-aggregazioni` · 6 `dizionari` · 7 `materialized-views` · 8 `cdc-pattern` · 9 `delete-e-update` · 10 `dashboards` · 11 `anomaly-detection` · 12 `cheat-sheet` · 13 `caso-studio` · 14 `simulazione-esame`.

## Lezioni

### streaming
Fonti e decisioni: da compilare.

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

### caricare-dati-file-s3
Fonti e decisioni: da compilare.

### clickhouse-ottimizzazione
Fonti e decisioni: da compilare.

### funzioni-e-aggregazioni
Fonti e decisioni: da compilare.

### dizionari
Fonti e decisioni: da compilare.

### materialized-views
Fonti e decisioni: da compilare.

### cdc-pattern
Fonti e decisioni: da compilare.

### delete-e-update
Fonti e decisioni: da compilare.

### dashboards
Fonti e decisioni: da compilare.

### anomaly-detection
Fonti e decisioni: da compilare.

### cheat-sheet
Fonti e decisioni: da compilare.

### caso-studio
Fonti e decisioni: da compilare.

### simulazione-esame
Fonti e decisioni: da compilare.

## Link da aggiungere

- `src/content/corso/real-time-analytics/clickhouse-fondamenti.mdx` → `caricare-dati-file-s3`: sezione «Tre errori di schema che passano ogni test», sottosezione «Tipi larghi per abitudine», frase «Il caricamento da file e da S3 ha la sua lezione, la successiva del modulo.»
