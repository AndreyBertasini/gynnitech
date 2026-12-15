# Piano dei contenuti

## Pubblicati (10 articoli, SQL eseguito su ClickHouse 26.11.1.1 via chDB)
| # | Articolo | Slug |
|---|---|---|
| 1 | Cos'è ClickHouse e quando usarlo | `cose-clickhouse-quando-usarlo` |
| 2 | ClickHouse vs PostgreSQL per l'analytics | `clickhouse-vs-postgresql` |
| 10 | MergeTree e motori delle tabelle | `mergetree-motori-tabelle-clickhouse` |
| 11 | ORDER BY, primary key e partizionamento | `order-by-primary-key-partizionamento-clickhouse` |
| 12/13 | Materialized Views e real-time analytics | `materialized-views-clickhouse-real-time-analytics` |
| 9 | Come ottimizzare le query | `ottimizzare-query-clickhouse` |
| 20 | Errori comuni nelle implementazioni | `errori-comuni-implementazioni-clickhouse` |
| 8 | Migrare da PostgreSQL a ClickHouse | `migrare-da-postgresql-a-clickhouse` |
| 7 | Implementare ClickHouse in azienda | `implementare-clickhouse-in-azienda` |
| 19 | ClickHouse per il marketing analytics | `clickhouse-marketing-analytics` |

Regole editoriali applicate: dati sintetici dichiarati, numeri solo da esecuzioni reali, nessun prezzo/cliente/benchmark inventato, fonti ufficiali solo se l'URL è certo (radice `clickhouse.com/docs`, `postgresql.org/docs`; **non verificati dal vivo**: `clickhouse.com` non è raggiungibile dall'ambiente), CTA verso landing e servizio pertinente.

## Backlog (non scritti, con motivo)
| # | Tema | Perché non ora |
|---|---|---|
| 3-5 | ClickHouse vs BigQuery / Snowflake / Databricks | Servono confronti su prezzi e funzionalità dai listini ufficiali, non verificabili qui; un confronto errato danneggia la credibilità |
| 6 | Quanto costa ClickHouse | Coperto in modo strutturale da `/clickhouse/costi/` (calcolatore senza prezzi inventati); un articolo con numeri richiede listini aggiornati |
| 14 | ClickHouse e Kafka | Non eseguibile in chDB; scrivere con un ambiente Docker e verificare end-to-end |
| 15 | ClickHouse e dbt | Idem; verificare adapter e materializzazioni sulla versione corrente |
| 16 | ClickHouse e Python | Verificare client (`clickhouse-connect`) su server reale |
| 17-18 | Gaming analytics, e-commerce | Servono casi realistici; usare dati sintetici dichiarati |

Esistono già lezioni del corso su Kafka, dbt e Python: gli articoli del backlog devono linkarle e non duplicarle.

## Aggiornamento
Rivedere date e versioni a ogni release maggiore di ClickHouse; la data visibile `dateModified` si cambia solo se cambia il contenuto.
