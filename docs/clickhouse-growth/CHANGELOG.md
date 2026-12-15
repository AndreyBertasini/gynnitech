# Changelog — Correzioni dopo il merge della fetta 1 (15 dicembre 2026)

Origine: la scelta del titolare («Scheda nuova») sui link di prenotazione e la revisione automatica della PR della fetta 1, verificata punto per punto nel codice.

## Modificato
- **Link di prenotazione in una scheda nuova** (`target="_blank" rel="noopener"`) in `ChLayout.astro`, `ChHero.astro`, `ChContactForm.astro` e `src/pages/clickhouse/index.astro`; `contact.astro` lo faceva già. La pagina resta aperta, quindi la navigazione non scarta più `booking_clicked` se il clic arriva prima che GA parta (con la scheda di origine messa in secondo piano o chiusa subito il comportamento non è verificato). Test: `tests/booking-links.test.ts`.
- **Consenso revocato a metà pagina** (`src/utils/analytics.ts`, `src/components/GoogleAnalytics.astro`, `src/lib/config/head-tags.mjs`, `src/env.d.ts`): lo stato `window.__ginnytechConsentRevoked` ferma invio e accodamento, la coda già accumulata non viene inviata e il caricamento di `gtag.js` già programmato non parte. Prima, con GA già avviato, un clic dopo la revoca arrivava comunque a `gtag`.
- **La coda conserva `transport_type: 'beacon'`**: un evento accodato è identico a uno inviato subito.
- **Form di contatto**: la nota si accorcia per punti di codice (`src/lib/shorten-note.ts`, `tests/shorten-note.test.ts`). Prima un taglio a metà di un'emoji faceva lanciare `encodeURIComponent` e l'email non si apriva; il difetto era già nel codice precedente alla fetta 1.
- `scripts/lib/site-audit-report.ts`: raggruppamento dei risultati senza copiare l'array a ogni elemento (stesso output).
- `docs/clickhouse-growth/ANALYTICS_PLAN.md`, `QA_REPORT.md`: limiti aggiornati.

## Non modificato, per scelta
- `health_check_completed` porta il `source` al momento dell'analisi, non quello di `health_check_started` (già documentato in `ANALYTICS_PLAN.md`): descrive da dove arrivano i dati analizzati.
- `report_downloaded` resta un solo evento per download `.sql` e copia Markdown, distinti dal parametro `file` (ora scritto nei limiti).

## Rollback
`git revert` del merge di questa PR. Per tornare ai link nella stessa scheda basta togliere `target="_blank"` dai quattro link cambiati (e aggiornare `tests/booking-links.test.ts`, che li richiede in scheda nuova anche in `contact.astro`); nessun dato, servizio o dipendenza coinvolti.

---

# Changelog — Fetta 1, conversione P0 (branch `claude/fetta-1-conversione-p0-179732831328454`, 15 dicembre 2026)

## Aggiunto
- Home a doppio percorso: hero con due CTA («Esplora il corso gratuito», «Consulenza ClickHouse») e credenziali con link, più la sezione «Per le aziende» tra hero e moduli (`src/components/home/BusinessSection.astro`: cinque card dai servizi del registro, tre strumenti gratuiti, link alla landing).
- Blocco contestuale «Per le aziende» in fondo a 22 lezioni, da una mappa centrale curata (`src/lib/commercial-paths.ts`, componente `src/components/CommercialBlock.astro`, esportazione `docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv` con `npm run docs:linking-map`). Un solo blocco per lezione, fuori da Pagefind e dal twin Markdown.
- Eventi GA4 di conversione, solo con consenso e senza dati personali: `home_path_click`, `course_to_service_click`, `booking_clicked`, `email_prepared`, `health_check_started`, `health_check_completed`, `cost_calculator_completed`, `report_downloaded` (`src/lib/tracking.ts`, listener delegato `src/scripts/track-clicks.ts`, coda per gli eventi che precedono l'avvio di GA). Tabella e limiti in `ANALYTICS_PLAN.md`.
- Report di audit ripetibile: `npm run audit:report` scrive JSON, CSV e Markdown in `reports/site-audit/` (ignorata da git), con link in ingresso totali e contestuali, profondità, orfane, duplicati e invarianti commerciali (`scripts/lib/site-audit-report.ts`, `scripts/audit-report.ts`).
- CI: passo `npm run audit:report -- --strict` dopo il build e upload dell'artefatto `site-audit` (`.github/workflows/quality.yml`).
- Test: `tests/tracking.test.ts`, `tests/tracking-wiring.test.ts`, `tests/commercial-paths.test.ts`, `tests/home-guard.test.ts`, `tests/site-audit-report.test.ts`; in `tests/clickhouse-health.test.ts` il test di `hasRecognisedData`. In tutto la suite passa da 32 file e 1361 test a 37 file e 1538 test.
- Documentazione: `CURRENT_STATE.md`, `ANALYTICS_PLAN.md`, `QA_REPORT.md`, `qa/*.png` (8 screenshot).

## Modificato
- `src/pages/index.astro`: nuovo hero (riga sopra il titolo, `<h1>` «Data Engineering, Marketing Analytics e ClickHouse», sottotitolo, CTA, credenziali). `<title>`, description e keywords restano identici.
- `src/utils/analytics.ts`: `trackEvent` accoda (massimo 20) gli eventi arrivati con il consenso salvato ma prima che GA parta; `src/components/GoogleAnalytics.astro` li svuota dopo `gtag('config')`. Vale anche per gli eventi del corso già esistenti (`quiz_submit`, `sql_run`, `lesson_complete`), che prima in quel momento venivano scartati.
- `src/layouts/Layout.astro` (carica il listener), `src/components/clickhouse/ChLayout.astro`, `ChContactForm.astro`, `src/pages/clickhouse/health-check.astro`, `costi.astro`, `src/components/Footer.astro`: attributi `data-track-*` e chiamate `track(...)`.
- `src/pages/course/[module]/[slug].astro`: inserisce il blocco dopo «Approfondisci sul blog».
- `src/lib/clickhouse-health.ts`: `hasRecognisedData` (stessa lista di sezioni di `analyze`), usata per `health_check_completed`.
- `src/styles/custom.css`, `package.json` (script `audit:report`, `docs:linking-map`), `.gitignore` (`/reports/`).
- `docs/clickhouse-growth/AUDIT.md`: «Astro 5» corretto in «Astro 7» (`package.json` ha `^7.3.8`).

## Rimosso
- Dalla home: il vecchio sottotitolo («Marketing e Data Engineering nello stesso percorso…») e la CTA «Inizia a studiare ora». Nessun file MDX di lezione toccato, nessun `dateModified` cambiato.

## Rollback
`git revert` del merge commit della PR: nessuna migrazione di dati, nessun servizio esterno, nessuna dipendenza nuova. Per spegnere solo i blocchi nelle lezioni basta svuotare `COMMERCIAL_PATHS` in `src/lib/commercial-paths.ts`; il template non li rende più (`commercialPathFor` non trova voci). Provato solo sui test: con `COMMERCIAL_PATHS` vuoto, `npx vitest run tests/commercial-paths.test.ts` dà 3 test falliti su 8 («la mappa ha almeno 20 voci», «commercialPathFor risolve per id della lezione», «il file in docs coincide con la mappa»: il CSV si rigenera con `npm run docs:linking-map`) e vanno adattati; il file è stato poi ripristinato. Non provato: le altre suite e `npm run audit:report` con la mappa vuota (che legge la stessa mappa e dovrebbe smettere di richiedere i blocchi). Gli eventi non partono senza consenso; per fermarli del tutto si toglie l'import di `src/scripts/track-clicks.ts` da `src/layouts/Layout.astro` (non provato: ci si aspetta che i test di aggancio in `tests/tracking-wiring.test.ts` falliscano e vadano aggiornati).

---

# Changelog — ClickHouse growth (branch `claude/clickhouse-growth`, 15 dicembre 2026)

## Aggiunto
- Pagine: `/consulenza/clickhouse/`, `/clickhouse/`, `/clickhouse/{implementazione,migrazione,ottimizzazione,cloud,formazione,health-check,costi,benchmark,faq}/`.
- Componenti: `src/components/clickhouse/ChLayout.astro` (cornice, JSON-LD, FAQ, autore, CTA), `ChContactForm.astro` (form `mailto:`).
- Registro: `src/lib/clickhouse-hub.ts` (titoli, descrizioni, FAQ, sitemap).
- Strumenti: `src/lib/clickhouse-health.ts` + `public/downloads/clickhouse-health-check.sql`; `src/lib/clickhouse-cost.ts`.
- Benchmark: `benchmarks/clickhouse-orderby/` (script, README, `risultati.json`).
- 10 articoli del blog su ClickHouse e relative copertine SVG.
- Test: `tests/clickhouse-health.test.ts`, `tests/clickhouse-cost.test.ts` (11 test).
- Documentazione: questa cartella.

## Modificato
- `public/_redirects`: `/consulting*` e `/en/consulenza/clickhouse*` → `/consulenza/clickhouse/` (301). Prima: home.
- `src/lib/sitemap-entries.ts`: le pagine ClickHouse entrano in sitemap.
- `src/components/Navbar.tsx` (voce ClickHouse, solo IT), `Footer.astro`, `src/pages/about.astro` (link alla consulenza).
- `public/robots.txt`: bot di ricerca e richieste utente esplicitati, classificazione in commento.
- `public/llms.txt`, `public/llms-full.txt` (rigenerato).

## Rimosso
Niente.

## Rollback
`git revert` del merge commit della PR; in alternativa ripristinare `public/_redirects` (le due righe `consulenza/clickhouse` verso `/`). Nessuna migrazione di dati, nessun servizio esterno.
