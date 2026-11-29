# Scheda: modulo real-time-analytics e ClickHouse Certified Developer

Spec: `docs/superpowers/specs/2026-11-29-real-time-analytics-certificazione-clickhouse-design.md`. Test di copertura: `tests/rta-certificazione.test.ts`. Runner SQL: `docs/lezioni/strumenti/run-clickhouse-sql.py`.

## Ambiente

- chDB non ha wheel per Windows (`chdb-core` su PyPI per Windows è solo uno stub 0.0.1). Il runner gira in WSL (Ubuntu 24.04, Python 3.12), con le wheel manylinux di `chdb` 4.5.1 (ClickHouse 26.11.1.1) scaricate con `pip download --platform manylinux2014_x86_64 --python-version 3.12 --only-binary=:all:` ed estratte in `~/chlib`.
- Comando: `wsl -e bash -c "cd /mnt/c/Users/User/Desktop/gynnitech && PYTHONPATH=~/chlib python3 docs/lezioni/strumenti/run-clickhouse-sql.py <lezione.mdx> --show"`.
- Il venv in `<scratchpad>/chvenv` (Windows) esiste ma non può installare chDB; non serve.
- Prova: `cdc-pattern.mdx` esce con 0 (3 blocchi, 29 istruzioni). Nessun debito da sanare nel Task 7.
- README del runner dice «verificato su chDB 4.4.0 = ClickHouse 26.9.2.1»; qui gira 26.11.1.1. Rifare il confronto se un comportamento differisce.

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
Fonti e decisioni: da compilare.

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
