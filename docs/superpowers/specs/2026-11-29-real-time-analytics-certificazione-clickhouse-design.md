# Spec: modulo `real-time-analytics` allineato alla ClickHouse Certified Developer

> **Nota del 2026-11-29:** l'autore ha tolto la lezione `simulazione-esame`. Il modulo ha 13 lezioni (4 nuove) e il corso 252 lezioni core. Il testo che segue resta com'era approvato; le parti superate sono annotate.

**Data:** 2026-11-29
**Stato:** approvata dall'autore il 2026-11-29 (§7 resta aperta)
**Ambito:** `src/content/corso/real-time-analytics/` (9 lezioni riscritte + 5 nuove), metadati del modulo, un collegamento da `data-warehousing/clickhouse`.

---

## 1. Intento

Chi finisce il modulo 12 deve poter superare l'esame **ClickHouse Certified Developer** senza un'altra fonte oltre al corso e alla documentazione ufficiale (che all'esame si può consultare). Il modulo resta un corso di *real-time analytics*: il filo «dalla sorgente alla dashboard» rimane. La certificazione è un obiettivo in più, non la sostituzione del modulo.

Richiesta dell'autore (2026-11-29): «riscrivere le lezioni già fatte, migliorarle e aggiungere tutto quello che manca per superare il test della certificazione». Scelta di approccio: **A** (sotto, §4).

### L'esame (fonte: [clickhouse.com/learn/certification](https://clickhouse.com/learn/certification), letta il 2026-11-29)

- Pratico: **10–12 task in 2 ore** su un servizio ClickHouse, con `clickhouse-client`, su HackerRank, con sorveglianza AI.
- Soglia **70%**, task con peso diverso. Documentazione di clickhouse.com consultabile; strumenti AI vietati. Solo in inglese.
- Versione di ClickHouse non dichiarata.
- **21 obiettivi in 5 categorie** (nomi originali, da citare così nelle lezioni):

| Categoria | Obiettivo (verbatim) |
|---|---|
| Modeling data | Create a new database |
| | Create a new table that satisfies a given criteria or matches a given file format |
| | Choose efficient data types for columns when appropriate |
| | Define an efficient primary key given a specific criteria of the types of queries that will be executed on a MergeTree table |
| | Define and query a Dictionary |
| Inserting data | Insert a local file into a table |
| | Insert a file from cloud storage into a table |
| | Insert a Parquet, CSV, or TSV file into a table |
| | Provide minor transformations to columns as they are being inserted |
| | Insert data from one table into another |
| Analyzing data | Write a query that satisfies a given criteria |
| | Write a query that uses regular functions (substring search in a String, timestamp to start of interval) |
| | Write a query that uses aggregate functions (max/min/sum/avg, unique values, quantile) |
| | Use a GROUP BY to compute buckets of aggregated values given a specified timeframe or grouping criteria |
| Optimizing query performance | Define a materialized view that stores the result of a non-aggregation query |
| | Define a materialized view that stores the result of an aggregate function using the AggregatingMergeTree or SummingMergeTree table engines |
| | Define a projection on a table |
| | Define a set or minmax skipping index on a table |
| Deduplication and mutations | Perform a lightweight delete operation on a table |
| | Implement an efficient upsert strategy using the ReplacingMergeTree table engine |
| | Implement an efficient strategy for performing frequent updates using the CollapsingMergeTree table engine |

(Le due voci di «Analyzing data» con esempi sono abbreviate qui; nelle lezioni si cita il testo completo della pagina ufficiale.)

### Copertura oggi (verificata sul disco il 2026-11-29)

- **Buona:** chiave primaria e tipi (`clickhouse-fondamenti`), MV con `AggregatingMergeTree`/`SummingMergeTree` (`materialized-views`), `ReplacingMergeTree` (`cdc-pattern`), `uniq`/`quantile`/`toStartOf*` (sparsi).
- **Debole:** `CollapsingMergeTree` (sezione di confronto in `cdc-pattern`), projection e indice `set` (una sezione in `clickhouse-fondamenti`, niente `minmax`), MV su query non aggregata, funzioni su stringhe, `INSERT … SELECT` come obiettivo esplicito.
- **Assente:** tutta «Inserting data» (file locali, `s3()`, Parquet/CSV/TSV, trasformazioni in insert, inferenza dello schema), dizionari (solo in `data-warehousing/clickhouse`), `DELETE` leggero, `CREATE DATABASE` come compito, una prova d'esame.

---

## 2. Obiettivi, non-obiettivi, anti-obiettivi

**Obiettivi**
1. Ognuno dei 21 obiettivi ha **una lezione responsabile** (tabella §5), con almeno un blocco `sql` che lo svolge davvero e almeno una domanda di autoverifica in stile task d'esame.
2. Una lezione finale di **simulazione d'esame**: 12 task, tempo indicato, soluzione in `<details>`, griglia di autovalutazione al 70%. *(Superato: obiettivo tolto dall'autore il 2026-11-29.)*
3. Le 9 lezioni esistenti escono migliori di come sono entrate: nessun fatto corretto perso, nessun esempio funzionante tolto senza sostituto.
4. Il lettore italiano riconosce la terminologia inglese dell'esame (nomi di obiettivi, funzioni, motori) senza traduzioni inventate.

**Non-obiettivi**
- Replica, sharding, cluster, `Distributed`, ClickHouse Keeper: non sono negli obiettivi d'esame; restano fuori (eventuale menzione di una riga).
- Interfaccia di ClickHouse Cloud, prezzi, HackerRank: si descrive il formato d'esame una volta, nella simulazione, senza guide all'interfaccia.
- Tradurre il modulo in inglese o creare un modulo separato «certificazione».
- Toccare altri moduli, salvo un link incrociato da `data-warehousing/clickhouse` verso la nuova lezione sui dizionari.

**Anti-obiettivi (sarebbe un fallimento anche se tutto passa i validatori)**
- Presentare domande come «dell'esame vero» o promettere il superamento: i task della simulazione sono **costruiti dagli obiettivi pubblici** e lo si dichiara.
- Numeri inventati o SQL che non gira: ogni cifra viene dal runner, da una fonte con link o è dichiarata esempio (regola già in vigore).
- Trasformare il modulo in un elenco di comandi: ogni lezione resta guidata da un caso e da un ragionamento, gli obiettivi d'esame ci entrano dentro.
- Cambiare URL o titoli delle 9 lezioni esistenti.

---

## 3. Vincoli

- **Formato `didattica-v2`** (spec `2026-11-17-standard-didattico-v2-236-lezioni-design.md`, regole in `scripts/lezioni-v2-rules.ts`): profilo `technical`; core 1.800–3.800 parole di prosa e 6–10 H2; `cheat-sheet` 1.200–2.600 parole e 4–8 H2; apertura con caso reale con link o «caso ricostruito»/«numeri di esempio»; idea chiave in grassetto; almeno un mermaid o una tabella; esempio numerico svolto; ≥2 blocchi di codice; 2–3 trappole; ultima H2 con 3–5 domande e risposte in `<details>`. Niente H1 nel corpo, niente titoli H2 generici, niente frasi vietate, niente `!`/emoji.
- **Gate:** `npm run check` (incluso `validate:v2 --require-all`) e `npm run build` (incluso `check:rendered-code`) verdi.
- **SQL eseguito davvero:** ogni blocco `sql` gira con `docs/lezioni/strumenti/run-clickhouse-sql.py` (chDB). In questa macchina chDB non è installato: va creato un venv nello scratchpad (`py -3.12 -m venv … && pip install chdb`). I numeri nel testo sono l'output del runner.
- **Comandi di `clickhouse-client`** (`INSERT … FROM INFILE`, `--query … < file.csv`, `--format`) non girano in chDB: vanno in blocchi `bash`, verificati sulla documentazione, e accompagnati dall'equivalente SQL eseguibile (`file()`, `INSERT INTO FUNCTION file(...)`) quando esiste.
- **Fatti verificati** sulla documentazione ufficiale (Context7 `/clickhouse/clickhouse-docs` o clickhouse.com/docs): sintassi, default, versioni da cui una funzione esiste (es. `DELETE FROM` leggero, `lightweight_deletes_sync`, layout dei dizionari).
- **Versione inglese:** dal commit `ad04e569` (2026-11-26, «SEO fase 1») il corso non ha pagine /en/: le vecchie pagine tradotte a macchina sono state rimosse con 301 verso l'italiano, e `scripts/check-i18n-seo.ts` fa fallire la build se una pagina /en/ contiene italiano. L'autore ha chiesto (2026-11-29) la traduzione inglese completa delle 14 lezioni: è **in sospeso** finché non decide se riaprire le pagine /en/ del corso (vedi §7). Nel frattempo la terminologia d'esame in inglese sta dentro le lezioni italiane (obiettivo 4).
- **Memorie di progetto da rispettare:** `public/llms-full.txt` si rigenera a ogni build e va ripristinato prima dei commit intermedi; lo styling si verifica con build + preview, non solo dev; nelle worktree annidate la build può fallire con `TSCONFIG_ERROR`.
- Lingua delle lezioni: italiano, `tu` o impersonale coerente nella lezione.

---

## 4. Approcci considerati

| | Approccio | Pro | Contro |
|---|---|---|---|
| **A (scelto)** | Tenere il filo real-time, riscrivere le 9 lezioni distribuendo dentro di esse gli obiettivi pertinenti, aggiungere 5 lezioni per le lacune e la simulazione | URL invariati, il modulo resta coerente con il resto del corso, la certificazione diventa un valore in più | Più punti da aggiornare per le lezioni nuove (sidebar, programma, EN cache); la mappa obiettivo→lezione va resa esplicita perché l'ordine non segue le categorie d'esame |
| B | Riorganizzare il modulo sulle 5 categorie d'esame | Percorso di preparazione lineare | Streaming, dashboard e alerting non hanno posto; URL e titoli cambiano |
| C | Modulo separato «Certificazione ClickHouse» | Nessun impatto sul modulo 12 | Duplicazione di MergeTree/MV/CDC, due versioni da mantenere |

L'autore ha scelto **A** il 2026-11-29.

---

## 5. Struttura del modulo dopo il lavoro

Ordine proposto (cambiano i valori di `order`, non gli URL). Le nuove lezioni hanno slug miei, correggibili.

| # | Slug | Stato | Obiettivi d'esame di cui è responsabile |
|---|---|---|---|
| 1 | `streaming` | riscritta | nessuno (contesto: tempo di evento, finestre, idempotenza) |
| 2 | `clickhouse-fondamenti` | riscritta | Create a new database · Create a new table… · Choose efficient data types · Define an efficient primary key · Define a projection · Define a set or minmax skipping index |
| 3 | `caricare-dati-file-s3` | **nuova** | Insert a local file · Insert a file from cloud storage · Insert a Parquet, CSV, or TSV file · Provide minor transformations… · Insert data from one table into another · (Create a new table… matches a given file format, con inferenza dello schema) |
| 4 | `clickhouse-ottimizzazione` | riscritta | nessuno in proprio (lotti, parti, `async_insert`, deduplica degli insert); richiama la 3 |
| 5 | `funzioni-e-aggregazioni` | **nuova** | Write a query that satisfies a given criteria · regular functions · aggregate functions · GROUP BY buckets |
| 6 | `dizionari` | **nuova** | Define and query a Dictionary |
| 7 | `materialized-views` | riscritta | MV su query non aggregata · MV con AggregatingMergeTree o SummingMergeTree |
| 8 | `cdc-pattern` | riscritta | Upsert con ReplacingMergeTree |
| 9 | `delete-e-update` | **nuova** | Lightweight delete · Frequent updates con CollapsingMergeTree (e VersionedCollapsing come variante) |
| 10 | `dashboards` | riscritta | nessuno in proprio (riusa GROUP BY a intervalli e rollup) |
| 11 | `anomaly-detection` | riscritta | nessuno in proprio (riusa aggregate e quantili) |
| 12 | `cheat-sheet` | riscritta | mappa dei 21 obiettivi → sintassi minima → lezione |
| 13 | `caso-studio` | riscritta | progetto che usa almeno una volta ogni categoria |
| 14 | `simulazione-esame` | **nuova** | tutti: 12 task costruiti, almeno 2 per categoria *(superato: lezione tolta il 2026-11-29)* |

### Cosa cambia nelle lezioni riscritte

- **Tutte:** in apertura, dopo l'idea chiave, un blockquote breve «Obiettivi d'esame coperti» con i nomi inglesi verbatim (o «nessuno: lezione di contesto»). Almeno una domanda finale scritta come un task d'esame («Create a table that…»), con soluzione SQL nel `<details>`. Fatti e SQL riverificati; esempi che funzionano tenuti.
- **`clickhouse-fondamenti`:** aggiunge `CREATE DATABASE`, tipi (`LowCardinality`, `Nullable` e il suo costo, `Enum`, `DateTime64`, interi stretti), differenza `PRIMARY KEY`/`ORDER BY`; la sezione su indici di salto e projection diventa abbastanza ampia da svolgere entrambi gli obiettivi, con `set` **e** `minmax` e la sintassi `ADD`/`MATERIALIZE`.
- **`materialized-views`:** aggiunge una MV che copia e trasforma righe senza aggregare (`TO` tabella di destinazione) e mette a confronto `SummingMergeTree` e `AggregatingMergeTree` con `-State`/`-Merge`.
- **`cdc-pattern`:** resta su `ReplacingMergeTree` (versione, `is_deleted`, `FINAL`); la parte su Collapsing si sposta nella nuova `delete-e-update`, con un rimando.
- **`cheat-sheet`:** la mappa «dal sintomo alla lezione» si affianca a una mappa «obiettivo d'esame → sintassi → lezione».
- **`streaming`, `dashboards`, `anomaly-detection`, `caso-studio`, `clickhouse-ottimizzazione`:** miglioramento secondo v2 e allineamento dei rimandi alle nuove lezioni; nessun obiettivo nuovo forzato dove non c'entra.

### Le lezioni nuove, in breve

- **`caricare-dati-file-s3`:** caso di un file di ordini che arriva in CSV con date in formato locale e un Parquet da un bucket. `file()`, `s3()` su un bucket pubblico della documentazione ClickHouse, `url()`, formati `CSVWithNames`/`TSV`/`Parquet`, `DESCRIBE` con inferenza, `CREATE TABLE … AS` da una funzione di tabella, trasformazioni in `INSERT … SELECT` (`parseDateTimeBestEffort`, `toDecimal`, `trim`), `input_format_*` utili, `INSERT … SELECT` tra tabelle; in `bash` i comandi `clickhouse-client` per un file locale.
- **`funzioni-e-aggregazioni`:** caso di log web. `position`/`like`/`match`/`extract`, `toStartOfInterval`/`toStartOfHour`, `min/max/sum/avg`, `count`/`uniq`/`uniqExact`, `quantile`/`quantiles`, combinatori `-If`, `GROUP BY` a intervalli con `ORDER BY … WITH FILL`. Esempio svolto: errore di `uniq` contro `uniqExact` sui dati generati.
- **`dizionari`:** caso di arricchimento eventi con anagrafica. `CREATE DICTIONARY` con sorgente `CLICKHOUSE`, `LAYOUT` (`FLAT`, `HASHED`, `COMPLEX_KEY_HASHED`, `RANGE_HASHED` se pertinente), `LIFETIME`, `dictGet`/`dictGetOrDefault`, confronto con `JOIN`; rimando da `data-warehousing/clickhouse`.
- **`delete-e-update`:** caso di stati d'ordine che cambiano spesso. `DELETE FROM` leggero (cosa fa davvero: maschera, `_row_exists`, quando i dati spariscono), `ALTER TABLE … DELETE/UPDATE` come mutazioni pesanti, `CollapsingMergeTree` con `sign` e query con `sum(sign)`, `VersionedCollapsingMergeTree`, tabella decisionale Replacing/Collapsing/lightweight delete.
- **`simulazione-esame`:** formato reale dell'esame (dalla pagina ufficiale, con link), consigli di gestione del tempo, 12 task su un dataset generato nella pagina, soluzioni in `<details>`, griglia di autovalutazione, elenco delle pagine di documentazione da tenere aperte. Dichiarazione esplicita: task costruiti dagli obiettivi pubblici, non domande d'esame. Profilo `technical`, core (non cheat sheet).

### Metadati e collegamenti da aggiornare

`order` di tutte le 14 lezioni; `src/data/course-program.ts` (`coreLessons`, `seoKeywords`, descrizione che nomina la certificazione, eventualmente `examSummary`); sidebar generata (rigenerata, non a mano); `.claude/lesson-status.md`; `prerequisites` coerenti; immagini di testata delle nuove lezioni (vedi §6); link incrociato da `data-warehousing/clickhouse`.

---

## 6. Lasciato a chi costruisce

- Titoli H2, casi d'apertura, dataset e numeri di ogni lezione, entro le regole v2.
- Se riscrivere a mano o con la crew `/ginnytech` (critic + rewriter + validator), lezione per lezione.
- Ordine di lavoro e suddivisione in commit/PR.
- Immagini di testata delle lezioni nuove: se non esiste un generatore, riusare l'immagine del modulo (`/course-module-images/real-time-analytics.webp`) e annotarlo come debito.
- Bucket pubblico per `s3()`: uno dei dataset della documentazione ClickHouse, verificato raggiungibile; se il runner non ha rete, il blocco va in `bash`/marcato e l'equivalente con `file()` resta eseguibile.
- Scelta tra `tu` e impersonale per ogni lezione.

---

## 7. Domanda aperta per l'autore

**Pagine inglesi del corso.** L'autore vuole le 14 lezioni anche in inglese, perché l'esame è solo in inglese. Oggi il sito non pubblica pagine /en/ del corso per scelta SEO (commit `ad04e569`): fare la traduzione vuol dire riaprire quel percorso (nuova collection o pagine EN revisionate, hreflang, sitemap, gate `check:i18n-seo`). È un lavoro a sé, da decidere prima di pianificarlo; non blocca la riscrittura italiana.
