# Contenuti: piano di lavoro

**Goal:** prove verificabili, collegamenti utili, studio AI e tre lezioni, in italiano e inglese.
**Spec:** `docs/superpowers/specs/2027-01-02-contenuti-prove-design.md`
**Esecuzione:** nella sessione, in tre PR separate.

## PR 1 — Prove
- [x] `lab/postgres-clickhouse/`: 20 milioni di corse dei taxi di New York (dati aperti), stesse query su PostgreSQL 17 e ClickHouse 25.8, riconciliazione dei totali. Risultati in `results/*.json`.
- [x] `lab/ga4-clickhouse/`: eventi con la forma dell'export GA4, tabella grezza contro tabella piatta, duplicati dell'export intraday.
- [x] `lab/audit-example/`: un database rovinato apposta, diagnosi dalle tabelle di sistema, correzione, misura prima e dopo.
- [x] `lab/dbt-clickhouse/`: progetto dbt che gira davvero, con test e modello incrementale.
- [x] `lab/postgres-clickhouse/oltp.py`: letture puntuali e aggiornamenti singoli, dove PostgreSQL vince.
- [x] Articoli IT ed EN: progetto PostgreSQL, progetto GA4, ClickHouse o BigQuery, ClickHouse o Snowflake, dbt e ClickHouse, quando non serve ClickHouse.
- [x] Prezzi ufficiali con data: nella pagina o nell'articolo sui costi, secondo ciò che già esiste.
- [x] Pagine `/clickhouse/progetti/` e `/clickhouse/esempio-audit/` con le versioni inglesi.
- [x] Blocco finale anche negli articoli e nelle lezioni inglesi; mappa estesa solo dove il tema è lo stesso.

## PR 2 — Studio AI
- [x] Articolo EN e IT sugli errori silenziosi nel SQL, dai dati di `mutations.json` e `plausibility.json` in `lab/ai-analyst-benchmark/results/`.
- [x] Collegamenti da `/lab/` e dalla pagina dello studio.

## PR 3 — Lezioni
- [x] Verifica dei buchi nel corso: nessuna lezione su `BACKUP`, `ROW POLICY`, ruoli, quote e `normalized_query_hash`.
- [x] `lab/clickhouse-operations/` e tre lezioni IT ed EN: query costose, permessi e row policy, backup e ripristino.

## Controlli di ogni PR
`npm run llms:full`, `npm run check`, `npm run build`, tutte le pagine nuove a 390 px, CI verde, verifica sul sito dopo il merge.

## Rischi da provare
- Prezzi o funzioni dei concorrenti sbagliati: ogni affermazione ha un link ufficiale.
- Articolo sui costi che ruba traffico alla pagina Costi: intento diverso oppure un solo URL.
- Confronto truccato contro PostgreSQL: indici e parallelismo attivi, configurazione dichiarata.
- Blocco commerciale dove non c'entra: un test controlla che ogni voce esista e sia nella mappa.
