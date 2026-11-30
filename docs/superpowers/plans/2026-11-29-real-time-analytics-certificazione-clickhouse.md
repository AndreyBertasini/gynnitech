# Modulo real-time-analytics per la ClickHouse Certified Developer: piano di implementazione

> **Nota del 2026-11-29:** l'autore ha tolto la lezione `simulazione-esame`. Il modulo ha 13 lezioni (4 nuove) e il corso 252 lezioni core. Il testo che segue resta com'era approvato; le parti superate sono annotate.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** riscrivere le 9 lezioni del modulo 12 e aggiungerne 5, in modo che ognuno dei 21 obiettivi ufficiali dell'esame ClickHouse Certified Developer abbia una lezione responsabile con SQL che gira davvero.

**Architecture:** il lavoro è quasi tutto contenuto MDX in `src/content/corso/real-time-analytics/`. Lo protegge un test vitest nuovo (`tests/rta-certificazione.test.ts`): contiene la mappa obiettivo → lezione e verifica che ogni lezione nomini i propri obiettivi alla lettera e contenga SQL. A questo si aggiungono i gate esistenti: `validate:v2`, `check:rendered-code` dentro `build`, e il runner chDB per i numeri. Ogni lezione segue la stessa procedura (P1–P9); i metadati del corso si aggiornano alla fine.

**Tech Stack:** Astro 7 + Starlight + MDX, TypeScript/vitest, Python 3.12 + chDB (solo strumento locale).

**Spec:** `docs/superpowers/specs/2026-11-29-real-time-analytics-certificazione-clickhouse-design.md` (approvata il 2026-11-29; la §7, sulle pagine inglesi, resta fuori da questo piano).

## Global Constraints

- Branch `claude/rta-certificazione-clickhouse-spec` (PR #8, bozza). Un commit per task, push dopo ogni task. Niente merge senza l'OK dell'autore.
- I commit finiscono con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Formato `didattica-v2`, profilo `technical`. Lezioni core: 1.800–3.800 parole di prosa, 6–10 H2. `cheat-sheet`: 1.200–2.600 parole, 4–8 H2. Il resto delle regole V2-R1…R10 sta in `scripts/lezioni-v2-rules.ts`.
- Frontmatter obbligatorio: `title`, `description` specifica, `module: "Modulo 12: Real-time analytics con ClickHouse"`, `order`, `category: Tecnico`, `binario: "ml-tabellare"`, `formato: "didattica-v2"`, `draft: false`, `duration`, `difficulty`, `prerequisites`, `learningObjectives` (almeno 2), `dateModified: 2026-11-29`. Niente H1 nel corpo.
- Le 9 lezioni esistenti mantengono URL e `title`. Cambiano corpo, `order`, `dateModified`, `duration` e, se serve, `description`/`learningObjectives`.
- Ordine finale (`order`): 1 `streaming` · 2 `clickhouse-fondamenti` · 3 `caricare-dati-file-s3` · 4 `clickhouse-ottimizzazione` · 5 `funzioni-e-aggregazioni` · 6 `dizionari` · 7 `materialized-views` · 8 `cdc-pattern` · 9 `delete-e-update` · 10 `dashboards` · 11 `anomaly-detection` · 12 `cheat-sheet` · 13 `caso-studio` · 14 `simulazione-esame`.
- Ogni lezione, subito dopo l'idea chiave d'apertura, ha un blockquote che inizia con `> **Obiettivi d'esame coperti:**` seguito dai nomi inglesi alla lettera (tabella in Task 1). Le lezioni di contesto scrivono `nessuno, lezione di contesto`.
- L'ultima H2 di ogni lezione contiene almeno una domanda scritta come un task d'esame. Dentro il `<details>` va **prima una frase di prosa e poi** il blocco `sql`, con una riga vuota prima e dopo il fence.
- Numeri: vengono dall'output del runner chDB, oppure da una fonte con link, oppure sono dichiarati esempio. Il caso d'apertura ha un link oppure la dicitura «caso ricostruito»/«numeri di esempio».
- Comandi `clickhouse-client` in blocchi `bash`, verificati sulla documentazione ufficiale (Context7 `/clickhouse/clickhouse-docs` o clickhouse.com/docs); quando esiste, accanto c'è l'equivalente SQL eseguibile.
- Nella prosa MDX `$`, `<` e `{` vanno tra backtick (`$` attiva KaTeX).
- Prima di ogni commit si ripristina `public/llms-full.txt` (`git checkout -- public/llms-full.txt`). Si committa una volta sola, nel Task 15.
- Replica, sharding e `Distributed` restano fuori. Nessuna domanda presentata come «dell'esame vero».

## Review Focus

- **SQL dentro `<details>` che MDX rompe, o `<details>` senza prosa** (V2-R9 scarta le righe di codice): pagina renderizzata male, oppure validatore rosso. Lo copre il passo P7 (`check:rendered-code`) e il test `soluzioni con prosa` del Task 1.
- **`s3()` senza rete nel runner:** un blocco `sql` che chiama `s3()` fallisce in locale e fa sembrare rotta la lezione. Nel Task 3 il bucket va verificato; se non si raggiunge, il blocco diventa `bash` e il percorso eseguibile resta `file()`.
- **chDB diverso dal server:** dizionari con sorgente `CLICKHOUSE`, `DELETE FROM` leggero e `async_insert` possono comportarsi diversamente in-process. Il runner ne rivela la sintassi; il comportamento si confronta con la documentazione e ogni differenza si dichiara nella prosa (Task 6 e 9).
- **Nome di obiettivo parafrasato:** chi studia cerca il testo ufficiale. Il test del Task 1 confronta le stringhe alla lettera.
- **Conteggio delle lezioni del corso** (236 → 241) scritto a mano in `learning-path.mdx` e `panoramica/mappe-concettuali.mdx`: `tests/course-catalog-governance.test.ts` fallisce appena compare la prima lezione nuova. Lo si aggiorna in ogni task che crea una lezione (passo P8).

---

## Procedura comune per ogni lezione (P1–P9)

Ogni task di lezione la esegue con i parametri del task.

- **P1** Leggere la lezione attuale (o, se è nuova, le lezioni adiacenti) e annotare cosa tenere: fatti corretti, SQL che gira, casi buoni.
- **P2** In `tests/rta-certificazione.test.ts` aggiungere lo slug a `RISCRITTE` e gli eventuali obiettivi a `OBIETTIVI`, poi lanciare `npx vitest run tests/rta-certificazione.test.ts`. Atteso: FAIL solo sulle voci di questo slug.
- **P3** Verificare sulla documentazione ufficiale ogni sintassi, default e versione che si intende citare, e annotare i link nella scheda `docs/lezioni/rta-certificazione.md` (una sezione per lezione).
- **P4** Scrivere la lezione: arco v2 in 5 momenti, blockquote degli obiettivi d'esame, contenuto elencato nel task.
- **P5** Eseguire l'SQL: `<venv>/Scripts/python.exe docs/lezioni/strumenti/run-clickhouse-sql.py src/content/corso/real-time-analytics/<slug>.mdx --show`. Atteso: exit 0. Copiare i numeri dall'output nel testo.
- **P6** Validare: `npx tsx scripts/validate-lezioni-v2.ts --filter real-time-analytics` e `npx vitest run tests/rta-certificazione.test.ts tests/course-catalog-governance.test.ts`. Atteso: nessun errore per lo slug, test verdi.
- **P7** Build: `npm run build`. Atteso: exit 0, incluso `check:rendered-code`. Poi aprire `dist/course/real-time-analytics/<slug>/index.html` in preview e controllare `<details>`, mermaid e tabelle. Se c'è `TSCONFIG_ERROR` in una worktree annidata, ripetere la build da una copia nello scratchpad.
- **P8** Solo per una lezione nuova: in `src/content/corso/learning-path.mdx` (3 occorrenze) e in `src/content/corso/panoramica/mappe-concettuali.mdx` portare `N lezioni` al nuovo totale; aggiungere la riga in `.claude/lesson-status.md`. Per l'immagine di testata: `headerImage: /course-module-images/real-time-analytics.webp`, `headerImageAlt: "<title> - immagine del modulo Real-time analytics su GinnyTech"`.
- **P9** Ripristinare `public/llms-full.txt`, fare commit e push.

---

### Task 1: Ambiente, test di copertura, nuovo ordine

**Files:**
- Create: `tests/rta-certificazione.test.ts`
- Create: `docs/lezioni/rta-certificazione.md` (scheda: fonti per lezione, decisioni)
- Modify: `order:` nel frontmatter delle 9 lezioni esistenti (valori in Global Constraints)

**Interfaces:**
- Produces: in `tests/rta-certificazione.test.ts`, `RISCRITTE: string[]` (gli slug già consegnati) e `OBIETTIVI: Record<string, string[]>` (da slug ai nomi d'obiettivo). Ogni task di lezione aggiunge le proprie voci a entrambi, così il test resta verde a ogni commit e la CI della PR non si colora di rosso a metà lavoro. `TUTTI_GLI_OBIETTIVI: string[]`: i 21 nomi, fissati qui e usati nel Task 15.
- Produces: il venv chDB in `<scratchpad>/chvenv`, usato da P5.

I 21 nomi (`TUTTI_GLI_OBIETTIVI`, alla lettera):
`Create a new database` · `Create a new table that satisfies a given criteria or matches a given file format` · `Choose efficient data types for columns when appropriate` · `Define an efficient primary key given a specific criteria of the types of queries that will be executed on a MergeTree table` · `Define and query a Dictionary` · `Insert a local file into a table` · `Insert a file from cloud storage into a table` · `Insert a Parquet, CSV, or TSV file into a table` · `Provide minor transformations to columns as they are being inserted` · `Insert data from one table into another` · `Write a query that satisfies a given criteria` · `Write a query that uses regular functions` · `Write a query that uses aggregate functions` · `Use a GROUP BY to compute buckets of aggregated values given a specified timeframe or grouping criteria` · `Define a materialized view that stores the result of a non-aggregation query` · `Define a materialized view that stores the result of an aggregate function using the AggregatingMergeTree or SummingMergeTree table engines` · `Define a projection on a table` · `Define a set or minmax skipping index on a table` · `Perform a lightweight delete operation on a table` · `Implement an efficient upsert strategy using the ReplacingMergeTree table engine` · `Implement an efficient strategy for performing frequent updates using the CollapsingMergeTree table engine`

- [ ] **Step 1: Creare il venv chDB e verificare il runner su una lezione esistente**

Run: `py -3.12 -m venv "<scratchpad>/chvenv"` e poi `"<scratchpad>/chvenv/Scripts/pip" install chdb`, poi `"<scratchpad>/chvenv/Scripts/python.exe" docs/lezioni/strumenti/run-clickhouse-sql.py src/content/corso/real-time-analytics/cdc-pattern.mdx`
Expected: exit 0. Se fallisce, annotare blocco e riga nella scheda: è un debito della lezione attuale, che il Task 7 dovrà sanare.

- [ ] **Step 2: Scrivere `tests/rta-certificazione.test.ts` con `RISCRITTE = []`, `OBIETTIVI = {}` e i test**

```ts
// per ogni [slug, obiettivi] di OBIETTIVI:
test(`${slug}: nomina alla lettera i propri obiettivi d'esame`, () => {
  const testo = leggi(slug);                    // src/content/corso/real-time-analytics/<slug>.mdx
  const blocco = estraiBloccoObiettivi(testo);  // righe del blockquote che inizia con "> **Obiettivi d'esame coperti:**"
  for (const o of obiettivi) expect(blocco).toContain(o);
});
test(`${slug}: contiene almeno un blocco sql`, () => {
  expect(leggi(slug)).toMatch(/^```sql\b/m);
});
// per ogni slug di RISCRITTE:
test(`${slug}: ha il blockquote degli obiettivi d'esame`, () => {
  expect(estraiBloccoObiettivi(leggi(slug)).length).toBeGreaterThan(0);
});
test(`${slug}: soluzioni con prosa`, () => {
  // ogni <details> dell'ultima H2, tolte le righe dentro i fence e il <summary>, ha almeno 20 caratteri di testo
});
test('nessun obiettivo assegnato a due lezioni', () => { /* unione di OBIETTIVI senza duplicati */ });
```

- [ ] **Step 3: Lanciare il test**

Run: `npx vitest run tests/rta-certificazione.test.ts`
Expected: PASS (le liste sono vuote; passa anche «nessun obiettivo assegnato a due lezioni»). Prova di controllo: aggiungere a mano `'streaming'` a `RISCRITTE`, verificare che fallisca su «ha il blockquote», poi toglierlo.

- [ ] **Step 4: Rinumerare `order` nelle 9 lezioni, poi lanciare `npx tsx scripts/validate-lezioni-v2.ts --filter real-time-analytics`**

Expected: nessun errore nuovo rispetto a prima della rinumerazione.

- [ ] **Step 5: Creare la scheda `docs/lezioni/rta-certificazione.md`** con la tabella obiettivo → lezione della spec §5 e una sezione vuota per ciascuna delle 14 lezioni. Poi commit e push.

---

### Task 2: `clickhouse-fondamenti` (riscritta)

**Files:** Modify `src/content/corso/real-time-analytics/clickhouse-fondamenti.mdx`; Modify `tests/rta-certificazione.test.ts`.
**Obiettivi:** `Create a new database`, `Create a new table that satisfies a given criteria or matches a given file format`, `Choose efficient data types for columns when appropriate`, `Define an efficient primary key given a specific criteria of the types of queries that will be executed on a MergeTree table`, `Define a projection on a table`, `Define a set or minmax skipping index on a table`.

- [ ] P1–P9, con questo contenuto da coprire: `CREATE DATABASE`; tipi (`LowCardinality`, `Nullable` e il suo costo, `Enum8`, `DateTime64`, interi della larghezza giusta, `Decimal`); `PRIMARY KEY` contro `ORDER BY`; il conto dei granuli (da tenere); indice di salto `minmax` **e** `set` con `ADD INDEX` + `MATERIALIZE INDEX`; projection con `ADD PROJECTION` + `MATERIALIZE PROJECTION`; misura con `EXPLAIN indexes = 1`. Task d'esame nella sezione finale: «Create a table that…» con un criterio di query e una soluzione con `ORDER BY` giustificato. Il riferimento a «tabella che corrisponde a un formato di file» rimanda a `caricare-dati-file-s3`.

### Task 3: `caricare-dati-file-s3` (nuova)

**Files:** Create `src/content/corso/real-time-analytics/caricare-dati-file-s3.mdx` (`order: 3`, `prerequisites: [real-time-analytics/clickhouse-fondamenti]`, `difficulty: intermedio`); Modify test, learning path, mappe, lesson-status.
**Obiettivi:** `Insert a local file into a table`, `Insert a file from cloud storage into a table`, `Insert a Parquet, CSV, or TSV file into a table`, `Provide minor transformations to columns as they are being inserted`, `Insert data from one table into another`.

- [ ] **Passo preliminare: verificare con il runner che `s3()` raggiunga un bucket pubblico della documentazione ClickHouse.** Annotare l'URL nella scheda. Se non si raggiunge, l'esempio `s3()` va in un blocco `bash` (`clickhouse-client --query "…"`) con il link alla documentazione, e i numeri vengono solo da `file()`.
- [ ] P1–P9, con questo contenuto: i file di esempio la lezione li genera da sé con `INSERT INTO FUNCTION file('ordini.csv', 'CSVWithNames')`, poi con `'TSV'` e `'Parquet'`; `DESCRIBE file(...)` e l'inferenza dello schema; `CREATE TABLE … ENGINE = MergeTree ORDER BY … AS SELECT * FROM file(...)` (rimando all'obiettivo «matches a given file format» di `clickhouse-fondamenti`); `INSERT INTO … SELECT` con trasformazioni (`parseDateTimeBestEffort`, `toDecimal64`, `trim`, `lower`); impostazioni `input_format_*` utili (`input_format_csv_skip_first_lines` o equivalenti verificati); `INSERT INTO t2 SELECT … FROM t1`; `s3()` e `url()`; in `bash`: `clickhouse-client --query "INSERT INTO … FORMAT CSVWithNames" < ordini.csv` e `INSERT INTO … FROM INFILE 'ordini.csv' FORMAT CSVWithNames`. Esempio svolto: righe scartate o convertite male con una data in formato locale, prima e dopo la trasformazione.

### Task 4: `clickhouse-ottimizzazione` (riscritta)

**Files:** Modify `clickhouse-ottimizzazione.mdx`. **Obiettivi:** nessuno (lezione di contesto).

- [ ] P1–P9, con questo contenuto: tenere lotti, parti e `TOO_MANY_PARTS`; aggiungere `async_insert`/`wait_for_async_insert` e la deduplicazione degli insert (`insert_deduplication_token`), verificati sulla documentazione; un rimando a `caricare-dati-file-s3` per i formati.

### Task 5: `funzioni-e-aggregazioni` (nuova)

**Files:** Create `funzioni-e-aggregazioni.mdx` (`order: 5`, `prerequisites: [real-time-analytics/clickhouse-fondamenti]`, `difficulty: intermedio`); P8.
**Obiettivi:** `Write a query that satisfies a given criteria`, `Write a query that uses regular functions`, `Write a query that uses aggregate functions`, `Use a GROUP BY to compute buckets of aggregated values given a specified timeframe or grouping criteria`.

- [ ] P1–P9, con questo contenuto: dataset di log web generato con `numbers()` e `rand`/`cityHash64` deterministici; `position`/`positionCaseInsensitive`, `LIKE`/`ILIKE`, `match`, `extract`; `toStartOfInterval(ts, INTERVAL 15 MINUTE)`, `toStartOfHour`, `toDate`; `min/max/sum/avg`, `count`, `uniq` contro `uniqExact`, `quantile`/`quantiles`; combinatori `-If`; `GROUP BY` a intervalli con `ORDER BY … WITH FILL`. Esempio svolto: l'errore percentuale di `uniq` rispetto a `uniqExact` sui dati generati, con i numeri del runner.

### Task 6: `dizionari` (nuova)

**Files:** Create `dizionari.mdx` (`order: 6`, `prerequisites: [real-time-analytics/clickhouse-fondamenti]`, `difficulty: intermedio`); Modify `src/content/corso/data-warehousing/clickhouse.mdx` (un link nella sezione che usa `prodotti_dict`); P8.
**Obiettivi:** `Define and query a Dictionary`.

- [ ] P1–P9, con questo contenuto: `CREATE DICTIONARY` con `PRIMARY KEY`, `SOURCE(CLICKHOUSE(TABLE '…'))`, `LAYOUT(FLAT())`/`HASHED()`/`COMPLEX_KEY_HASHED()`, `LIFETIME(MIN … MAX …)`; `dictGet`, `dictGetOrDefault`, `dictHas`; `SELECT * FROM dictionary(...)`; `system.dictionaries`; confronto con `JOIN` su un esempio misurato. Prima di scrivere, verificare con il runner che chDB carichi un dizionario con sorgente `CLICKHOUSE` locale. Se non lo fa, il blocco con la sorgente diventa `bash`/documentato, e l'esempio eseguibile usa una sorgente che chDB supporta (annotarlo nella scheda e dichiararlo nella prosa).

### Task 7: `materialized-views` (riscritta)

**Files:** Modify `materialized-views.mdx`.
**Obiettivi:** `Define a materialized view that stores the result of a non-aggregation query`, `Define a materialized view that stores the result of an aggregate function using the AggregatingMergeTree or SummingMergeTree table engines`.

- [ ] P1–P9, con questo contenuto: tenere il caso «somma dei minuti non è l'ora» e gli stati; aggiungere una MV `TO` che filtra e trasforma righe senza aggregare; `SummingMergeTree` contro `AggregatingMergeTree` con `-State`/`-Merge` sullo stesso esempio; il backfill con `INSERT … SELECT`; il fatto che una MV scatta solo sugli insert nella tabella sorgente.

### Task 8: `cdc-pattern` (riscritta)

**Files:** Modify `cdc-pattern.mdx`.
**Obiettivi:** `Implement an efficient upsert strategy using the ReplacingMergeTree table engine`.

- [ ] P1–P9, con questo contenuto: tenere `ReplacingMergeTree(version, is_deleted)`, `FINAL` e la riconciliazione; la sezione «Replacing o Collapsing» si riduce a un rimando a `delete-e-update` (un paragrafo). Task d'esame: un upsert su una tabella di clienti con soluzione verificata.

### Task 9: `delete-e-update` (nuova)

**Files:** Create `delete-e-update.mdx` (`order: 9`, `prerequisites: [real-time-analytics/cdc-pattern]`, `difficulty: avanzato`); P8.
**Obiettivi:** `Perform a lightweight delete operation on a table`, `Implement an efficient strategy for performing frequent updates using the CollapsingMergeTree table engine`.

- [ ] P1–P9, con questo contenuto: `DELETE FROM … WHERE` (maschera `_row_exists`, quando i dati spariscono davvero, impostazione di sincronia verificata sulla documentazione); `ALTER TABLE … DELETE/UPDATE` come mutazioni e il loro costo (`system.mutations`); `CollapsingMergeTree(sign)` con righe di annullamento, query con `sum(x * sign)` e `HAVING sum(sign) > 0`; `VersionedCollapsingMergeTree`; tabella decisionale Replacing / Collapsing / delete leggero / mutazione. Esempio svolto: conteggio prima e dopo il collasso su stati d'ordine generati.

### Task 10: `streaming` (riscritta)

**Files:** Modify `streaming.mdx`. **Obiettivi:** nessuno.

- [ ] P1–P9: revisione v2, blockquote «nessuno, lezione di contesto», rimandi aggiornati all'ordine nuovo (la lezione dopo è `clickhouse-fondamenti`).

### Task 11: `dashboards` (riscritta)

**Files:** Modify `dashboards.mdx`. **Obiettivi:** nessuno.

- [ ] P1–P9: revisione v2; il `GROUP BY` a intervalli rimanda a `funzioni-e-aggregazioni`, il rollup a `materialized-views`.

### Task 12: `anomaly-detection` (riscritta)

**Files:** Modify `anomaly-detection.mdx`. **Obiettivi:** nessuno.

- [ ] P1–P9: revisione v2; `quantile`/mediana e MAD rimandano a `funzioni-e-aggregazioni`.

### Task 13: `cheat-sheet` (riscritta)

**Files:** Modify `cheat-sheet.mdx`. **Obiettivi:** nessuno in proprio: il blockquote dice `nessuno, lezione di contesto`, perché tutti gli obiettivi hanno già un'altra lezione responsabile.

- [ ] P1–P9 (limiti per il cheat sheet: 1.200–2.600 parole, 4–8 H2), con questo contenuto: una tabella di 21 righe obiettivo → sintassi minima → lezione, con link; la mappa sintomo → lezione aggiornata all'ordine nuovo. Test aggiuntivo in `tests/rta-certificazione.test.ts`: `cheat-sheet: la tabella cita tutti e 21 gli obiettivi` (ogni stringa di `TUTTI_GLI_OBIETTIVI` compare nel file).

### Task 14: `caso-studio` (riscritta)

**Files:** Modify `caso-studio.mdx`. **Obiettivi:** nessuno.

- [ ] P1–P9, con questo contenuto: il progetto usa almeno una volta ogni categoria d'esame (caricamento da file, tipi e chiave, funzioni e aggregati, MV, deduplica/mutazioni). Una tabella finale indica dove ciascuna categoria compare.

### Task 15: `simulazione-esame` (nuova) e chiusura

*(Annotazione del 2026-11-29: la lezione `simulazione-esame` è stata tolta dall'autore. Del task resta la chiusura, con 13 lezioni e totale 252; gli step sulla simulazione, i «14 slug» e il totale 241 non si eseguono.)*

**Files:** Create `simulazione-esame.mdx` (`order: 14`, `prerequisites: [real-time-analytics/cheat-sheet]`, `difficulty: avanzato`); Modify `tests/rta-certificazione.test.ts`, `src/data/course-program.ts`, `public/llms.txt` (solo se elenca le lezioni del modulo), `src/data/glossary/lesson-links.ts` (se un termine ha una lezione nuova più pertinente); P8.

- [ ] **Step 1: Aggiungere il test `copertura: ogni obiettivo ha una lezione`** (l'unione dei valori di `OBIETTIVI` è uguale a `TUTTI_GLI_OBIETTIVI`), il test `tutte e 14 le lezioni consegnate` (`RISCRITTE` contiene i 14 slug dell'ordine finale) e `simulazione-esame: 12 task, almeno 2 per categoria` (12 `###` numerati nella sezione dei task, ciascuno con un tag di categoria tra le 5). Run: `npx vitest run tests/rta-certificazione.test.ts`. Expected: FAIL solo su `simulazione-esame`.
- [ ] **Step 2: P1–P9 per la lezione**, con questo contenuto: il formato dell'esame preso dalla pagina ufficiale con link (2 ore, 10–12 task, 70%, documentazione consentita, niente strumenti AI); la dichiarazione «task costruiti dagli obiettivi pubblici, non domande d'esame»; un dataset generato in pagina; 12 task, ciascuno con soluzione e spiegazione dentro `<details>`; una griglia di autovalutazione con il tempo consigliato per task; l'elenco delle pagine di documentazione da tenere aperte. Per rispettare V2-R9 (3–5 domande) l'ultima H2 è una sezione breve «Dopo la simulazione» con 3–5 domande di ripasso; i 12 task stanno in una H2 precedente.
- [ ] **Step 3: Aggiornare `course-program.ts` per `real-time-analytics`:** `coreLessons` con i 14 titoli nell'ordine nuovo; `description`/`seoDescription` che nominano la preparazione alla ClickHouse Certified Developer; aggiungere a `seoKeywords` `'clickhouse certified developer'`. Non eseguire `scripts/apply-v2-curriculum.ts`.
- [ ] **Step 4: Verifica completa.** Run: `npm run check`, poi `npm run build`. Expected: entrambi exit 0. Run: `grep -c "lezioni" src/content/corso/learning-path.mdx` per verificare che il totale sia 241.
- [ ] **Step 5: Commit, questa volta con `public/llms-full.txt` rigenerato.** Push; aggiornare titolo e descrizione della PR #8 («real-time-analytics allineato alla ClickHouse Certified Developer: 9 lezioni riscritte, 5 nuove»); togliere lo stato di bozza solo dopo l'OK dell'autore.
