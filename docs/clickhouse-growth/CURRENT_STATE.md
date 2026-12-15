# Stato attuale — fetta 1, conversione P0 (15 dicembre 2026)

Branch `claude/fetta-1-conversione-p0-179732831328454`, partito da `main` a `7fa9d3c`. Ogni cifra qui sotto viene da un comando eseguito durante il lavoro su questo branch; il comando è scritto accanto. La colonna «Prima» della tabella degli altri numeri viene dallo stesso comando eseguito su `7fa9d3c` non modificato, all'inizio della fetta (piano: `docs/superpowers/plans/2026-12-15-fetta-1-conversione-p0.md`, Task 1): quei numeri non sono conservati in un file del repo, si riottengono rieseguendo il comando su quel commit. Ciò che non è stato verificato è in `QA_REPORT.md`.

## Stato verificato

| Area | Com'è ora | Dove |
|---|---|---|
| Home | Due percorsi nella prima schermata («Esplora il corso gratuito» → `#corsi`, «Consulenza ClickHouse» → `/consulenza/clickhouse/`) e sezione «Per le aziende» prima dei moduli: cinque card dai servizi del registro, tre strumenti gratuiti, link alla landing. `<title>`, description e keywords invariati. Credenziali con etichetta esatta e link (PDF del certificato ClickHouse, credenziale Confluent). | `src/pages/index.astro`, `src/components/home/BusinessSection.astro` |
| Lezioni | 22 lezioni su 252 hanno in fondo un blocco «Per le aziende» (problema, due frasi, link allo strumento gratuito se esiste, link al servizio). Un solo blocco per lezione. Nessun file MDX modificato. | `src/lib/commercial-paths.ts`, `src/components/CommercialBlock.astro`, `docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv` |
| Eventi | 8 eventi GA4 di conversione con parametri enumerati, solo con consenso, un solo listener di click. Elenco, parametri e limiti: `ANALYTICS_PLAN.md`. | `src/lib/tracking.ts`, `src/scripts/track-clicks.ts`, `src/utils/analytics.ts`, `src/components/GoogleAnalytics.astro` |
| Audit | `npm run audit:report` legge `dist/` e scrive `audit.json`, `audit.csv`, `audit.md` in `reports/site-audit/` (ignorata da git); controlla anche le invarianti commerciali. | `scripts/lib/site-audit-report.ts`, `scripts/audit-report.ts` |
| CI | Dopo il build: `npm run audit:report -- --strict` e upload dell'artefatto `site-audit`. | `.github/workflows/quality.yml` |

Verifica nel browser (Chromium 158, build di produzione su `npm run preview`): nessun overflow orizzontale a 360, 390, 700, 768, 1024 e 1440 px, nessun errore in console, un solo `<h1>` per pagina, aree di tocco dei nuovi link ≥ 44 px, focus da tastiera visibile sui 32 link nuovi controllati, contrasto ≥ 4,5:1 sui 54 testi dei nuovi link, percorsi home → landing → prenotazione e lezione → strumento → servizio con risposta 200, e 43 controlli sugli eventi tutti passati. Dettagli, comandi e screenshot in `QA_REPORT.md`.

## Baseline e dopo

Solo metriche meccaniche del report di audit. Traffico, posizioni e lead non hanno una baseline (vedi `KPI_TRACKING.md`) e non sono stati inventati.

Comandi:
- Baseline, sul build non modificato di `7fa9d3c` (copia di `dist/` fatta prima di toccare il codice): `DIST_DIR=<copia di dist> npm run audit:report -- --out reports/baseline`. Esce con codice 1, atteso: le invarianti commerciali non erano ancora soddisfatte.
- Dopo: `npm run build && npm run audit:report`. Esce con codice 0.

Entrambi i comandi sono stati eseguiti due volte, la prima alla generazione del report di audit e la seconda a fine QA, con gli stessi numeri.

| `summary` | Baseline | Dopo |
| --- | ---: | ---: |
| `pages_indexable` | 487 | 487 |
| `orphans` | 2 | 2 |
| `duplicates_title` | 0 | 0 |
| `duplicates_description` | 0 | 0 |
| `errors` | 0 | 0 |
| `to_review` | 4 | 4 |
| `landing_depth` | 1 | 1 |
| `landing_inbound_total` | 532 | 532 |
| `landing_inbound_contextual` | 21 | 22 |
| `lessons_with_block` | 0 | 22 |

- Violazioni delle invarianti commerciali: 45 nella baseline (1 home senza link contestuale alla landing, 22 blocchi assenti, 22 link di servizio assenti), 0 dopo.
- `landing_inbound_total` non cambia perché la landing era già linkata dal menu di ogni pagina; sale di 1 solo il numero dei link contestuali (dentro `<main>`): quello della home. I blocchi delle lezioni puntano a servizi e strumenti del polo, non alla landing.
- Le 4 segnalazioni «da rivedere» (`orfana` e `profondita-nulla` su `/newsletter/` e `/progress/`) c'erano già e non dipendono dalla fetta.
- Record nel report: 877 (533 pagine buildate più 344 sorgenti letterali di `_redirects`).

## Altri numeri di confronto

| Misura | Prima (`7fa9d3c`) | Dopo | Comando |
|---|---|---|---|
| File di test / test | 32 / 1361 | 37 / 1538 | `npm run check` (parte `vitest`) |
| `astro check` | 0 errori, 0 avvisi, 22 hint | 0 errori, 0 avvisi, 22 hint | `npm run check` |
| Pagine HTML nel build / asset locali controllati | 555 / 836 | 555 / 840 | `npm run build` (`audit:site`) |
| URL indicizzabili in sitemap | 487 | 487 | `check:i18n-seo` nel build |
| CSS+JS iniziale massimo per rotta | 213 KB | 214 KB (`clickhouse/health-check/`) | `audit:site` nel build |

Il JS iniziale (senza CSS) non viene stampato dal gate. L'ho ricalcolato sul `dist/` del build finale con la stessa regola di `collectRoutePerformance` in `scripts/site-quality-audit.ts` (somma dei byte non compressi dei `<script src>` e dei `<link rel="modulepreload">` o `as="script"` locali) con uno script temporaneo, non committato: la home pesa 9.135 byte (circa 9,1 KB) e la rotta più pesante, `clickhouse/health-check/`, 17.960 byte (circa 18,0 KB), contro il limite di 60 KB (`MAX_ROUTE_INITIAL_JS_BYTES`).

## Decisione CI

Il passo è `npm run audit:report -- --strict`, perché la baseline ha 0 errori: `--strict` fa fallire la PR solo per errori meccanici (canonical, sitemap, `alt`, link rotti, landing o lezione commerciale orfana) e per le invarianti commerciali, non per le segnalazioni «da rivedere». Conseguenza voluta: un futuro link a una pagina rinominata o a un file statico mancante rompe la CI.

Quale controllo si accorge di una lezione mappata rinominata o cancellata: `npm run check` (un test per voce di `tests/commercial-paths.test.ts`, che nomina il file mancante), non `npm run build`: nel build il blocco sparisce in silenzio, perché `commercialPathFor` non trova più la voce. Il passo CI dopo il build lo intercetta a sua volta: su una copia di `dist/` senza la cartella `course/real-time-analytics/dashboards/`, `DIST_DIR=<copia> npm run audit:report -- --strict` ha segnalato `invariante-pagina-assente` per quella lezione (con 28 errori nel report) ed è uscito con codice 1; la copia è stata poi cancellata.

## Resta uguale

- `<title>`, description e keywords della home (contengono «MarTech»).
- Nessuna dipendenza a runtime nuova, nessun servizio esterno, nessun file MDX di lezione toccato.
- Budget di `audit:site`.

## Aperto

- Passi a carico del titolare in GA4 e verifica in DebugView: `ANALYTICS_PLAN.md`.
- Revisione editoriale dei testi dei 22 blocchi e della copia della home (sono affermazioni sui suoi servizi): elenco in `INTERNAL_LINKING_MAP.csv` (lezione, modulo, problema, strumento, servizio) e testo dei blocchi in `src/lib/commercial-paths.ts`.
- Il merge richiede l'approvazione esplicita del titolare.
- Fuori da questa fetta, osservato: `rows_read` (registro `src/lib/clickhouse-hub.ts:134`, `src/pages/consulenza/clickhouse.astro:66`) contro `read_rows` (pagina Ottimizzazione e card della home, che è il nome reale della colonna di `system.query_log`).
