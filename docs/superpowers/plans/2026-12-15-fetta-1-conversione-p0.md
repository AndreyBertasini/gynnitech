# Fetta 1 — Conversione P0: piano di implementazione

> **Per chi esegue:** SOTTO-SKILL RICHIESTA: usa superpowers:subagent-driven-development oppure superpowers:executing-plans, un task alla volta. I passi usano la sintassi a caselle (`- [ ]`). Ogni commit termina con le due righe di attribuzione richieste dall'ambiente (`Co-Authored-By` e `Claude-Session`).

**Obiettivo:** home a doppio percorso, blocchi contestuali lezione → strumento → servizio, eventi GA4 di conversione senza dati personali e un report di audit ripetibile, misurando «prima» e «dopo».

**Architettura:** logica pura e testata in `src/lib/` (eventi, mappa commerciale) e in `scripts/lib/` (report); UI Astro statica senza nuove isole React; un solo listener di click delegato. La mappa lezione → servizio è un file centrale, non frontmatter.

**Stack:** Astro 7 + Starlight, TypeScript, Vitest (`tests/**/*.test.ts`), Node 22.12.0 (`.nvmrc`), `hast-util-from-html`/`hast-util-select` già presenti (usati da `scripts/lib/seo-page-audit.ts`).

**Design:** `docs/superpowers/specs/2026-12-15-fetta-1-conversione-p0-design.md`. Branch `claude/fetta-1-conversione`, PR #13.

**Ordine rispetto al design:** il report di audit passa dopo mappa e home, perché le sue invarianti li richiedono. La baseline «prima» si cattura subito con un build non modificato (Task 1) e si misura con il report al Task 6.

## Vincoli globali

- Testi in italiano. `<title>`, description e keywords della home restano identici (contengono «MarTech»).
- Budget di `audit:site` invariati: JS iniziale per rotta ≤ 60 KB (`MAX_ROUTE_INITIAL_JS_BYTES`).
- Nessuna dipendenza a runtime nuova, nessun servizio esterno. Nessun merge né deploy senza approvazione del titolare.
- Eventi solo GA4 con consenso. Parametri solo enumerati o percorsi interni; mai SQL, input dei tool, email o testo libero.
- Etichette credenziali esatte: «ClickHouse Certified Developer (7 novembre 2026)» → `CLICKHOUSE_CERTIFICATE_URL`; «Confluent Data Streaming Engineer (gennaio 2026)» → `CONFLUENT_CERTIFICATE_URL`. Il PDF non è mai chiamato «verificabile».
- Nessun superlativo, cliente o risultato inventato. Nessuna modifica ai file MDX delle lezioni né al loro `dateModified`.
- `npm run check` e `npm run build` restano verdi. Tutti i test esistenti passano.

## Review Focus

1. **Lezione mappata rinominata o cancellata**: il build deve fallire, non produrre un blocco morto (test al Task 3).
2. **Click rapido con consenso già salvato, prima che GA parta** (parte in idle fino a 3 s): l'evento va in coda, non perso (test al Task 2).
3. **Input dell'utente nei parametri degli eventi** (email, SQL, note): nessun parametro li porta (test ai Task 2 e 4).
4. **Doppio conteggio** se il listener viene registrato due volte: un click = un evento (QA al Task 7).
5. **Parole lunghe italiane a 360 px** nella nuova sezione home e nel blocco lezione: nessun overflow orizzontale (QA al Task 7).

---

### Task 1: Baseline con build non modificato

**Files:** nessuno nel repo. Cartella esterna al repo `$BASELINE` (ad esempio nella scratchpad della sessione).

**Interfaces:**
- Produces: `$BASELINE/dist` = copia del `dist/` del sito attuale, usata al Task 6.

- [ ] **Step 1:** `npm ci`. Atteso: exit 0.
- [ ] **Step 2:** `npm run check`. Atteso: exit 0. Annota il numero di file e test passati (il `TEST_REPORT.md` dice 32 file e 1357 test).
- [ ] **Step 3:** `npm run build`. Atteso: exit 0, incluso `audit:site`. Annota il numero di URL in sitemap (il `TEST_REPORT.md` dice 487).
- [ ] **Step 4:** `rm -rf "$BASELINE/dist" && cp -r dist "$BASELINE/dist"`.

Nessun commit. Se `check` o `build` falliscono sul codice non modificato, fermati e segnalalo al titolare: la baseline sarebbe inattendibile.

---

### Task 2: Libreria eventi e coda GA

**Files:**
- Create: `src/lib/tracking.ts`, `tests/tracking.test.ts`
- Modify: `src/utils/analytics.ts`, `src/components/GoogleAnalytics.astro`, `src/env.d.ts`

**Interfaces:**
- Consumes: `BOOKING_URL` da `src/consts.ts`.
- Produces (in `src/lib/tracking.ts`):
  - `export const TRACK_EVENTS = ['home_path_click','course_to_service_click','booking_clicked','email_prepared','health_check_started','health_check_completed','cost_calculator_completed','report_downloaded'] as const`; `export type TrackEventName = (typeof TRACK_EVENTS)[number]`.
  - `export const TRACK_LOCATIONS = ['home-hero','home-aziende','lezione','landing','servizio','strumento','form','footer','altro'] as const`.
  - `export const ALLOWED_PARAMS: Record<TrackEventName, readonly string[]>`.
  - `export function sanitizeParams(name: TrackEventName, raw: Record<string, string | undefined>): Record<string, string>`.
  - `export type ClickInput = { href: string; location?: string; data: Record<string, string | undefined> }`.
  - `export function eventForClick(input: ClickInput): { name: TrackEventName; params: Record<string, string>; beacon: boolean } | null`.
  - `export function track(name: TrackEventName, params?: Record<string, string | undefined>, opts?: { beacon?: boolean }): void`.
- Produces (in `src/utils/analytics.ts`): `trackEvent(name: string, params?: Record<string, string | number | boolean>, opts?: { beacon?: boolean }): void`. Il parametro `opts` è nuovo.

Regole di `sanitizeParams`:
- Tabella dei parametri: `home_path_click`: `path` ∈ {`studio`,`azienda`}, `target`. `course_to_service_click`: `lesson`, `module`, `kind` ∈ {`strumento`,`servizio`}, `target`. `booking_clicked` e `email_prepared`: `location`. `health_check_started` e `_completed`: `source` ∈ {`input`,`esempio`}. `cost_calculator_completed`: nessuno. `report_downloaded`: `file` ∈ {`health-check-sql`,`health-check-md`}.
- `target` vale solo se rispetta `/^\/[a-z0-9\-\/#]*$/` e ha al massimo 80 caratteri. `lesson` e `module` valgono solo se rispettano `/^[a-z0-9\-\/]{1,80}$/`.
- `location` fuori da `TRACK_LOCATIONS` o assente diventa `'altro'`.
- Ogni altra chiave, o valore fuori regola, viene scartata.

Regole di `eventForClick`, in ordine:
1. `data.trackEvent` presente: se non è in `TRACK_EVENTS` → `null`; altrimenti `{ name, params: sanitizeParams(...), beacon: false }`. Per `sanitizeParams` le chiavi dataset `trackPath`, `trackTarget`, `trackLesson`, `trackModule`, `trackKind`, `trackFile`, `trackSource` diventano `path`, `target`, `lesson`, `module`, `kind`, `file`, `source`; `input.location` è `location`.
2. `href` che inizia con `BOOKING_URL` → `booking_clicked`, `beacon: true`.
3. `href` che inizia con `mailto:` → `email_prepared`, `beacon: false`.
4. Altrimenti `null`.

Comportamento di `trackEvent`:
- GA già avviato (`window.__ginnytechGaLoaded`): `gtag('event', name, params)`, con `transport_type: 'beacon'` in più se `opts.beacon`.
- GA non avviato ma `localStorage['cookie-consent']` è `'analytics-granted'` o `'granted'`: accoda `[name, params]` in `window.__ginnytechEventQueue` (massimo 20 elementi).
- Senza consenso: non fa nulla.
- `GoogleAnalytics.astro`, dopo `gtag('config', ...)`, svuota la coda con `gtag('event', ...)` e la azzera. `src/env.d.ts` dichiara `__ginnytechEventQueue?: Array<[string, Record<string, string | number | boolean>]>`.

- [ ] **Step 1: Scrivi i test (falliscono)** in `tests/tracking.test.ts`:
  - `sanitizeParams('home_path_click', { path: 'azienda', target: '/consulenza/clickhouse/', email: 'a@b.it' })` → `{ path: 'azienda', target: '/consulenza/clickhouse/' }`.
  - `sanitizeParams('health_check_started', { source: 'SELECT 1' })` → `{}`.
  - `sanitizeParams('home_path_click', { target: 'https://x.example/a' })` e `{ target: '/a?b=1' }` → `{}`.
  - `sanitizeParams('booking_clicked', { location: 'boh' })` e `{}` → `{ location: 'altro' }`.
  - `ALLOWED_PARAMS` uguale esattamente alla tabella sopra.
  - `eventForClick({ href: BOOKING_URL, location: 'landing', data: {} })` → `name: 'booking_clicked'`, `beacon: true`, `params: { location: 'landing' }`.
  - `eventForClick({ href: 'mailto:info@ginnytech.it?subject=x', data: {} })` → `email_prepared`, `beacon: false`.
  - `eventForClick({ href: '/clickhouse/costi/', data: { trackEvent: 'course_to_service_click', trackLesson: 'real-time-analytics/dashboards', trackModule: 'real-time-analytics', trackKind: 'strumento', trackTarget: '/clickhouse/costi/' } })` → quattro parametri, `beacon: false`.
  - `data: { trackEvent: 'quiz_submit' }` → `null`; un link normale → `null`.
  - `trackEvent` con `vi.stubGlobal('window', …)` e `vi.stubGlobal('localStorage', …)`: senza consenso nessuna chiamata e coda vuota; con consenso e GA non avviato la coda ha 1 elemento; con GA avviato `gtag` riceve `('event','booking_clicked', { location: 'landing', transport_type: 'beacon' })`; dopo 25 chiamate in coda la lunghezza è 20.
- [ ] **Step 2:** `npx vitest run tests/tracking.test.ts`. Atteso: FAIL (moduli mancanti).
- [ ] **Step 3:** Implementa `src/lib/tracking.ts` con le firme sopra e aggiorna `analytics.ts`, `GoogleAnalytics.astro`, `env.d.ts`. `track` chiama `sanitizeParams` e poi `trackEvent(name, params, opts)`.
- [ ] **Step 4:** `npx vitest run tests/tracking.test.ts` e poi `npx vitest run`. Atteso: PASS, nessuna regressione.
- [ ] **Step 5: Commit** — `feat(tracking): libreria eventi con parametri enumerati e coda prima di GA`.

---

### Task 3: Mappa commerciale, blocco nella lezione, CSV

**Files:**
- Create: `src/lib/commercial-paths.ts`, `src/components/CommercialBlock.astro`, `scripts/write-linking-map.ts`, `docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv`, `tests/commercial-paths.test.ts`
- Modify: `src/pages/course/[module]/[slug].astro`, `src/styles/custom.css`, `package.json` (script `"docs:linking-map": "tsx scripts/write-linking-map.ts"`)

**Interfaces:**
- Consumes: `chPage`, `CH_PAGES` da `src/lib/clickhouse-hub.ts`.
- Produces (in `src/lib/commercial-paths.ts`):
  - `export type CommercialPath = { lesson: string; problem: string; text: string; tool?: { path: string; label: string }; service: { path: string; label: string } }`.
  - `export const COMMERCIAL_PATHS: CommercialPath[]`.
  - `export function commercialPathFor(lessonId: string): CommercialPath | undefined`.
  - `export function commercialMapCsv(): string` — intestazione `lesson,module,problem,tool_path,service_path`, una riga per voce, `\n` finale.
- `CommercialBlock.astro` riceve `{ entry: CommercialPath; moduleId: string }`.

**Contenuto della mappa (22 voci).** `lesson` è `<modulo>/<slug>` e il file esiste in `src/content/corso/<lesson>.mdx`. `label` di strumento e servizio vengono da `chPage(path).label`. `text` (1–2 frasi, 40–240 caratteri, termina con un punto) lo scrive l'esecutore a partire dal problema e dalla lezione. Non promette risultati, non usa superlativi e rimanda a ciò che la pagina di destinazione spiega davvero.

| Lezione | Strumento | Servizio | Problema (titolo del blocco) |
|---|---|---|---|
| real-time-analytics/streaming | — | implementazione | Eventi che arrivano di continuo, non a lotti |
| real-time-analytics/clickhouse-fondamenti | benchmark | ottimizzazione | La chiave ORDER BY decide quante righe leggi |
| real-time-analytics/caricare-dati-file-s3 | — | migrazione | Portare in ClickHouse dati che stanno altrove |
| real-time-analytics/clickhouse-ottimizzazione | health-check | ottimizzazione | Troppe parti e merge che non tengono il passo |
| real-time-analytics/materialized-views | — | ottimizzazione | Aggregazioni ricalcolate a ogni query |
| real-time-analytics/cdc-pattern | — | migrazione | Replicare un database operativo in ClickHouse |
| real-time-analytics/delete-e-update | health-check | ottimizzazione | Mutation che si accumulano in produzione |
| real-time-analytics/dashboards | — | ottimizzazione | Dashboard lente su tabelle grandi |
| real-time-analytics/cheat-sheet | — | formazione | Un team che deve imparare ClickHouse |
| real-time-analytics/caso-studio | costi | implementazione | Dal prototipo alla pipeline in produzione |
| kafka-streaming/kafka-connect | — | implementazione | Portare gli eventi da Kafka a ClickHouse |
| kafka-streaming/kafka-ops | — | implementazione | Una pipeline Kafka da mettere in produzione |
| kafka-streaming/caso-studio | costi | implementazione | Una pipeline Kafka completa fino all'analisi |
| data-warehousing/fondamenti | costi | implementazione | Scegliere il motore per i carichi analitici |
| data-warehousing/data-modeling | — | implementazione | Modellare le tabelle per query analitiche |
| data-warehousing/clickhouse | costi | cloud | ClickHouse Cloud o self-hosted |
| data-warehousing/schema-evolution | — | migrazione | Cambiare lo schema senza fermare i dati |
| data-warehousing/caso-studio | costi | implementazione | Costruire un data warehouse analitico |
| s3-data-lake/query-engines | costi | implementazione | Interrogare dati su S3 con un motore dedicato |
| s3-data-lake/performance-s3 | — | ottimizzazione | Query su S3 troppo lente |
| infrastructure-ops/cost-management | costi | cloud | Costi dell'infrastruttura dati in crescita |
| infrastructure-ops/caso-studio | costi | implementazione | Infrastruttura dati completa in produzione |

La stima del design era 25–35 voci; la lista curata ne ha 22, perché le altre lezioni non hanno un problema che la consulenza risolva. Segnalalo al titolare nella PR.

Percorsi: strumenti `/clickhouse/benchmark/`, `/clickhouse/health-check/`, `/clickhouse/costi/`; servizi `/clickhouse/{implementazione,ottimizzazione,migrazione,cloud,formazione}/`.

**Blocco (`CommercialBlock.astro`):** `<aside class="course-cross-links commercial-block" aria-labelledby="commercial-block-title" data-pagefind-ignore data-track-location="lezione">`. Dentro: kicker «Per le aziende», `<h2 id="commercial-block-title">` con `problem`, un `<p>` con `text`, due link (strumento se presente, poi servizio) riusando le classi `course-cross-links-grid` e `course-cross-link-card`. Ogni link porta `data-track-event="course_to_service_click"`, `data-track-lesson` (id della lezione), `data-track-module`, `data-track-kind` (`strumento` o `servizio`) e `data-track-target` (il percorso). Link veri, area di tocco ≥ 44 px (regola `.commercial-block .course-cross-link-card { min-height: 44px }` in `custom.css`).

**Template della lezione:** dopo la sezione «Approfondisci sul blog» e prima di `CompletionButton`: `const lessonKey = entry.id.replace(/\.[^/.]+$/, '')`, `const commercial = commercialPathFor(lessonKey)` e `{commercial && <CommercialBlock entry={commercial} moduleId={moduleId} />}`.

- [ ] **Step 1: Scrivi i test (falliscono)** in `tests/commercial-paths.test.ts`, leggendo i file con `fs` e `gray-matter` come `tests/course-cross-links.test.ts`:
  - per ogni voce, `src/content/corso/${lesson}.mdx` esiste e il frontmatter non ha `draft: true` né `noindex: true`;
  - le lezioni sono tutte diverse; `problem` e `text` sono tutti diversi tra voci;
  - `chPage(service.path).kind === 'service'` e, se c'è, `chPage(tool.path).kind === 'tool'`; ogni percorso termina con `/`;
  - `text` ha 40–240 caratteri e non contiene `/\b(migliore|numero uno|leader|garantit\w*|100%)\b/i`;
  - `COMMERCIAL_PATHS.length >= 20`;
  - `commercialPathFor('real-time-analytics/materialized-views')?.service.path` è `/clickhouse/ottimizzazione/`; `commercialPathFor('advanced-sql/cheat-sheet')` è `undefined`;
  - `readFileSync('docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv', 'utf8')` è uguale a `commercialMapCsv()` (messaggio d'errore: «esegui npm run docs:linking-map»).
- [ ] **Step 2:** `npx vitest run tests/commercial-paths.test.ts`. Atteso: FAIL.
- [ ] **Step 3:** Implementa `commercial-paths.ts` con le 22 voci e `scripts/write-linking-map.ts` (scrive il CSV con `commercialMapCsv()`); crea `CommercialBlock.astro`, il CSS e l'innesto nel template.
- [ ] **Step 4:** `npm run docs:linking-map`, poi `npx vitest run tests/commercial-paths.test.ts`. Atteso: PASS.
- [ ] **Step 5:** `npm run build`, poi controlla in `dist/course/real-time-analytics/dashboards/index.html` che esista `commercial-block` con i due link e `data-pagefind-ignore`, e che `dist/course/real-time-analytics/funzioni-e-aggregazioni/index.html` non lo contenga. Atteso: `audit:site` verde (budget rispettati, twin Markdown della lezione senza regressioni).
- [ ] **Step 6: Commit** — `feat(corso): mappa lezione→servizio e blocco contestuale in 22 lezioni`.

---

### Task 4: Listener dei click e aggancio alle pagine esistenti

**Files:**
- Create: `src/scripts/track-clicks.ts`, `tests/tracking-wiring.test.ts`
- Modify: `src/layouts/Layout.astro`, `src/components/clickhouse/ChLayout.astro`, `src/components/clickhouse/ChContactForm.astro`, `src/pages/clickhouse/health-check.astro`, `src/pages/clickhouse/costi.astro`, `src/components/Footer.astro`

**Interfaces:**
- Consumes: `eventForClick`, `track` (Task 2); `trackEvent` da `src/utils/analytics.ts`.
- Produces: attributi `data-track-location` sulle sezioni; nessuna API nuova.

Comportamento:
- `src/scripts/track-clicks.ts` registra un solo `click` su `document`, protetto da `window.__ginnytechTrackClicks`. Prende `closest('a[href]')`, la `location` da `closest('[data-track-location]')?.dataset.trackLocation`, chiama `eventForClick({ href, location, data: { ...dataset } })` e, se non è `null`, `trackEvent(name, params, { beacon })`. `Layout.astro` lo carica con `<script>import '../scripts/track-clicks';</script>`.
- `ChLayout.astro`: `<main id="main-content">` riceve `data-track-location` = `landing` se `page.kind === 'landing'`, `strumento` se `'tool'`, altrimenti `servizio`. `Footer.astro`: `data-track-location="footer"` sull'elemento `<footer>`. `ChContactForm.astro`: `data-track-location="form"` sul form e, nell'handler di `submit` dopo aver costruito il `mailto:`, `track('email_prepared', { location: 'form' })`.
- `health-check.astro`: il link di download dello script porta `data-track-event="report_downloaded" data-track-file="health-check-sql"`. `track('health_check_started', { source })` al primo `input` della textarea (`source: 'input'`) o al click di `hc-example` (`source: 'esempio'`), una volta per visita. `track('health_check_completed', { source })` a fine `render()` solo se ha prodotto almeno una scheda. `track('report_downloaded', { file: 'health-check-md' })` dopo la copia riuscita del report.
- `costi.astro`: `track('cost_calculator_completed')` una sola volta per visita, al primo evento `input` dell'utente in cui nessun campo è vuoto o non numerico (non al calcolo iniziale al caricamento).

- [ ] **Step 1: Scrivi i test (falliscono)** in `tests/tracking-wiring.test.ts`, leggendo i sorgenti come testo:
  - `Layout.astro` contiene `import '../scripts/track-clicks'`; `track-clicks.ts` contiene `__ginnytechTrackClicks`;
  - `ChLayout.astro` e `Footer.astro` contengono `data-track-location`;
  - `health-check.astro` contiene `data-track-event="report_downloaded"`;
  - in `health-check.astro`, `costi.astro` e `ChContactForm.astro` ogni chiamata `track(` ha come secondo argomento un oggetto con soli valori letterali tra apici o variabili chiamate `source`; nessuna usa `.value`, `note`, `input` come valore (regex `/track\(\s*'[a-z_]+'\s*(,\s*\{[^}]*\})?\s*\)/g` su tutte le occorrenze, più controllo sul contenuto delle graffe).
- [ ] **Step 2:** `npx vitest run tests/tracking-wiring.test.ts`. Atteso: FAIL.
- [ ] **Step 3:** Implementa listener e aggancio come sopra.
- [ ] **Step 4:** `npx vitest run tests/tracking-wiring.test.ts && npx vitest run`. Atteso: PASS.
- [ ] **Step 5:** `npm run build`. Atteso: `audit:site` verde; il JS iniziale delle rotte resta sotto 60 KB.
- [ ] **Step 6: Commit** — `feat(tracking): listener dei click e eventi su landing, form, health check e costi`.

---

### Task 5: Home a doppio percorso

**Files:**
- Create: `src/components/home/BusinessSection.astro`, `tests/home-guard.test.ts`
- Modify: `src/pages/index.astro`, `src/styles/custom.css` (solo se servono classi nuove)

**Interfaces:**
- Consumes: `chPage`, `CH_LANDING_PATH`, `CH_HUB_PATH` da `src/lib/clickhouse-hub.ts`; `CLICKHOUSE_CERTIFICATE_URL`, `CONFLUENT_CERTIFICATE_URL`, `SITE_AUTHOR` da `src/consts.ts`.
- Produces: nessuna API; markup con `data-track-location="home-hero"` e `"home-aziende"`.

Hero (stile esistente: `StarField`, cometa, `stellar-vision-title`, accento `#ccff00`):
- Riga sopra il titolo (un `<p>`): «Dove finiscono i numeri, inizia la visione».
- `<h1>`: parte semplice «Data Engineering, Marketing Analytics» e, nello span `stellar-vision-title__vision`, «e ClickHouse».
- Sottotitolo, testo esatto: «Formazione tecnica gratuita e consulenza professionale per progettare piattaforme dati e analytics in tempo reale.»
- CTA primaria «Esplora il corso gratuito» → `#corsi`, con `data-track-event="home_path_click" data-track-path="studio" data-track-target="/#corsi"`.
- CTA secondaria «Consulenza ClickHouse» → `/consulenza/clickhouse/`, con `data-track-event="home_path_click" data-track-path="azienda" data-track-target="/consulenza/clickhouse/"`.
- Riga credenziali: `Andrii Dyshkantiuk · ClickHouse Certified Developer (7 novembre 2026)` → link «certificato PDF»; `Confluent Data Streaming Engineer (gennaio 2026)` → link «credenziale».

`BusinessSection.astro` (tra hero e `#corsi`, `<section aria-labelledby>` con un H2): cinque card dai servizi del registro (Implementazione, Ottimizzazione, Migrazione, ClickHouse Cloud, Formazione), con etichetta e percorso da `chPage(...)` e una riga propria di massimo 90 caratteri, senza superlativi; una riga di strumenti gratuiti (Health check, Calcolatore costi, Benchmark ORDER BY) che cita l'audit professionale; un link alla landing. Ogni link ha `data-track-event="home_path_click" data-track-path="azienda"` e il proprio `data-track-target`. `<title>`, description e keywords di `index.astro` non cambiano.

- [ ] **Step 1: Scrivi i test (falliscono)** in `tests/home-guard.test.ts`, leggendo `src/pages/index.astro` e `src/components/home/BusinessSection.astro` come testo:
  - `index.astro` contiene esattamente `title="GinnyTech - MarTech, Analytics Engineering, ClickHouse e A/B Testing"` e la description attuale («Corso gratuito di MarTech e Analytics Engineering (SQL, Python, dbt, Kafka, ClickHouse, A/B testing) di Andrii Dyshkantiuk, ClickHouse Certified Developer.»);
  - contiene il sottotitolo esatto, «Esplora il corso gratuito», «Consulenza ClickHouse» e le due etichette credenziali esatte;
  - non contiene la stringa «verificabile» né «il migliore»;
  - `BusinessSection.astro` contiene `chPage(` per tutti e cinque i percorsi dei servizi e il percorso `/consulenza/clickhouse/` (o `CH_LANDING_PATH`).
- [ ] **Step 2:** `npx vitest run tests/home-guard.test.ts`. Atteso: FAIL.
- [ ] **Step 3:** Implementa hero e sezione. Su mobile l'ordine è CTA primaria, CTA secondaria, riga credenziali; la sezione aziende segue a colonna.
- [ ] **Step 4:** `npx vitest run tests/home-guard.test.ts && npm run build`. Atteso: PASS e `audit:site` verde.
- [ ] **Step 5: Commit** — `feat(home): doppio percorso studenti e aziende, credenziali con link`.

---

### Task 6: Report di audit, baseline e CI

**Files:**
- Create: `scripts/lib/site-audit-report.ts`, `scripts/audit-report.ts`, `tests/site-audit-report.test.ts`
- Modify: `package.json` (script `"audit:report": "tsx scripts/audit-report.ts"`), `.gitignore` (riga `/reports/`), `.github/workflows/quality.yml`

**Interfaces:**
- Consumes: `auditHtml`, `filePathToUrlPath`, `PageAudit` da `scripts/lib/seo-page-audit.ts`; `COMMERCIAL_PATHS` e `CH_LANDING_PATH`, `CH_HUB_PATH`.
- Produces (in `scripts/lib/site-audit-report.ts`):
  - `export type PageRecord = { path: string; status: 200 | 301; redirectTo?: string; canonical: string | null; title: string; description: string; h1: string[]; lang: string; hreflang: Record<string, string>; indexable: boolean; inSitemap: boolean; jsonLdTypes: string[]; imagesWithoutAlt: number; outLinks: string[]; contextualOutLinks: string[]; commercialLinks: string[]; hasCommercialBlock: boolean }`. `status` è 301 per i percorsi che sono sorgente in `dist/_redirects` (con `redirectTo`) e 200 per le altre pagine buildate: lo stato HTTP reale non è osservabile da un build statico e il report lo dichiara; un controllo live è fuori dalla fetta. `commercialLinks` = `outLinks` che sono percorsi di `CH_PAGES`.
  - `export type Finding = { path: string; code: string; severity: 'errore' | 'da-rivedere'; message: string }`.
  - `export type AuditedPage = PageRecord & { inbound: number; inboundContextual: number; depth: number | null; orphan: boolean }`.
  - `export type SiteAudit = { pages: AuditedPage[]; findings: Finding[]; summary: Record<string, number> }`.
  - `export function extractLinks(html: string): { all: string[]; contextual: string[] }` — percorsi interni normalizzati con slash finale, distinti; `contextual` = solo link dentro `<main>`; ignora esterni, `mailto:`, `tel:` e solo-hash.
  - `export function buildSiteAudit(pages: PageRecord[], opts: { commercialPaths: string[] }): SiteAudit`.
  - `export function checkInvariants(audit: SiteAudit, opts: { landing: string; hub: string; mapped: Array<{ lesson: string; servicePath: string }> }): Finding[]`.
  - `export function toCsv(audit: SiteAudit): string` — colonne `url,status,redirect_to,canonical,title,description_len,h1,lang,hreflang,indexable,in_sitemap,jsonld,images_without_alt,inbound,inbound_contextual,outbound,outbound_contextual,depth,orphan,commercial_links,has_commercial_block`.
  - `export function toMarkdown(audit: SiteAudit, generatedAt: string): string`.
- `summary` ha esattamente queste chiavi: `pages_indexable`, `orphans`, `duplicates_title`, `duplicates_description`, `errors`, `to_review`, `landing_depth`, `landing_inbound_total`, `landing_inbound_contextual`, `lessons_with_block`.

Regole:
- `buildSiteAudit`: profondità per BFS da `/` sui link `all` (`/` = 0, non raggiungibile = `null`). Orfana = indicizzabile, senza alcun link in ingresso da altre pagine. In ingresso e in uscita contano pagine distinte, senza autolink.
- Errori (meccanici): indicizzabile senza canonical o con canonical non autoreferenziale; indicizzabile senza title, description o H1; indicizzabile ma fuori sitemap, o non indicizzabile ma in sitemap; immagine senza `alt`; link interno verso un percorso inesistente; pagina commerciale orfana (cioè in `opts.commercialPaths`).
- Da rivedere (giudizio editoriale): title, description o H1 duplicati tra pagine indicizzabili; orfana non commerciale; profondità `null` o > 4 per pagine indicizzabili; link interno verso una sorgente di `dist/_redirects`.
- `checkInvariants`: `landing` e `hub` indicizzabili, in sitemap, profondità 1, e `/` li linka dentro `<main>` (solo `landing` obbligatoria dal `<main>` della home); per ogni voce di `mapped`, la pagina `/course/<lesson>/` ha `hasCommercialBlock` e `contextualOutLinks` contiene `servicePath`.
- `scripts/audit-report.ts`: legge `DIST_DIR` (default `dist`), sitemap da `dist/sitemap-it.xml`, redirect da `dist/_redirects`; scrive `audit.json`, `audit.csv`, `audit.md` in `reports/site-audit/` (o nella cartella data da `--out`); esce con codice 1 se `checkInvariants` ritorna qualcosa e, solo con `--strict`, se esiste un `errore`.

- [ ] **Step 1: Scrivi i test (falliscono)** in `tests/site-audit-report.test.ts`, con HTML e `PageRecord` scritti nel test:
  - `extractLinks` su `<nav><a href="/a/">x</a></nav><main><a href="/b">y</a><a href="https://ginnytech.it/c/">z</a><a href="https://altro.example/d">w</a><a href="mailto:a@b.it">m</a><a href="#top">h</a></main>` → `all` = `['/a/','/b/','/c/']`, `contextual` = `['/b/','/c/']`.
  - grafo `/` → `/a/` → `/b/`, più `/z/` senza ingressi: profondità 0, 1, 2 e `null`; `/z/` è `orphan`; `inbound` di `/b/` è 1.
  - due pagine con lo stesso title → una `Finding` `da-rivedere` per entrambe e `summary.duplicates_title === 2`.
  - pagina indicizzabile senza canonical → `errore`; lezione orfana → `da-rivedere`; landing orfana (con `commercialPaths: ['/consulenza/clickhouse/']`) → `errore`; un percorso con `status: 301` non conta come duplicato né come orfano.
  - `checkInvariants` ritorna una `Finding` quando la landing è a profondità 2, quando la home non la linka dentro `<main>`, e quando una lezione mappata ha `hasCommercialBlock: false`; ritorna `[]` quando tutto è a posto.
  - `toCsv` ha l'intestazione esatta sopra; `toMarkdown` contiene `## Riepilogo` e i valori di `summary`.
- [ ] **Step 2:** `npx vitest run tests/site-audit-report.test.ts`. Atteso: FAIL.
- [ ] **Step 3:** Implementa `site-audit-report.ts` e `audit-report.ts` con le firme sopra, aggiungi script npm e riga `.gitignore`.
- [ ] **Step 4:** `npx vitest run tests/site-audit-report.test.ts`. Atteso: PASS.
- [ ] **Step 5: Baseline.** `DIST_DIR="$BASELINE/dist" npm run audit:report -- --out reports/baseline`. Il report esce con codice 1 solo per le invarianti della mappa (nella baseline non esistono blocchi): è atteso. Annota `summary` e il numero di `errore`.
- [ ] **Step 6: Dopo.** `npm run build && npm run audit:report`. Atteso: nessuna violazione delle invarianti. Annota `summary` e confrontalo con la baseline: `lessons_with_block` da 0 a 22, `landing_inbound_contextual` in aumento, `landing_depth` 1.
- [ ] **Step 7: CI.** Se la baseline ha 0 `errore`, aggiungi a `quality.yml` dopo il passo di build `npm run audit:report -- --strict`; altrimenti senza `--strict` e annota il motivo in `CURRENT_STATE.md`. Aggiungi `actions/upload-artifact@v4` con `if: always()`, nome `site-audit`, percorso `reports/site-audit/`.
- [ ] **Step 8: Commit** — `feat(audit): report JSON/CSV/MD con invarianti commerciali e passo CI`.

---

### Task 7: QA nel browser, documenti, aggiornamento della PR

**Files:**
- Create: `docs/clickhouse-growth/CURRENT_STATE.md`, `docs/clickhouse-growth/ANALYTICS_PLAN.md`, `docs/clickhouse-growth/QA_REPORT.md`, `docs/clickhouse-growth/qa/*.png`
- Modify: `docs/clickhouse-growth/CHANGELOG.md` (nuova voce in testa), `docs/clickhouse-growth/AUDIT.md` («Astro 5» → «Astro 7»)

Lo script di QA sta fuori dal repo (Chromium e Playwright sono preinstallati: `require('playwright')`, senza reinstallare). Serve `npm run preview` per il sito buildato.

- [ ] **Step 1:** `npm run build && npm run preview`, sito su `http://localhost:4321`.
- [ ] **Step 2: Script di QA** (fuori dal repo), a 360, 390, 768 e 1440 px, su `/`, `/course/real-time-analytics/dashboards/`, `/consulenza/clickhouse/`, `/clickhouse/health-check/`, `/clickhouse/costi/`. Asserzioni:
  - `document.documentElement.scrollWidth <= innerWidth` (nessun overflow orizzontale, Review Focus 5);
  - nessun errore di console;
  - un solo `<h1>` sulla home; aree di tocco dei nuovi link ≥ 44 px;
  - Tab arriva a CTA primaria, secondaria e link del blocco con focus visibile;
  - nessun link nuovo con testo generico («clicca qui», «leggi di più») e rapporto di contrasto testo/sfondo ≥ 4,5:1, calcolato dagli stili computati dei nuovi link;
  - percorsi: home → clic su «Consulenza ClickHouse» → URL `/consulenza/clickhouse/` → la pagina contiene un link che inizia con `BOOKING_URL`; lezione mappata → link dello strumento → 200 → link del servizio → 200.
- [ ] **Step 3: Eventi con consenso simulato.** `addInitScript` imposta `localStorage['cookie-consent'] = 'analytics-granted'`; si bloccano le richieste a `googletagmanager.com`. Asserzioni sul `dataLayer`: un click sulla CTA «Consulenza ClickHouse» produce esattamente 1 evento `home_path_click` (Review Focus 4); un click sul link del blocco produce 1 `course_to_service_click` con 4 parametri; un click su un link `BOOKING_URL` produce `booking_clicked` con `transport_type: 'beacon'`; la textarea del health check con una email dentro e un click su «Esempio» producono `health_check_started`/`_completed` con il solo parametro `source`; nessun valore nel `dataLayer` contiene `@` né `SELECT`. Senza consenso il `dataLayer` non riceve eventi.
- [ ] **Step 4: Screenshot** desktop (1440) e mobile (390) della home, di una lezione col blocco e della landing, a `deviceScaleFactor: 2`, in `docs/clickhouse-growth/qa/`.
- [ ] **Step 5: Documenti.** `CURRENT_STATE.md`: stato verificato, baseline e dopo (le `summary` del Task 6). `ANALYTICS_PLAN.md`: tabella degli eventi, definizione di `clickhouse_hub_view`, `consulting_view`, `service_view` come filtri su `page_view` per percorso, eventi non implementati e perché, passo manuale del titolare (key event `booking_clicked` e `email_prepared` in GA4 e verifica in DebugView), limiti (solo utenti con consenso; `booking_confirmed` e `contact_submitted` non osservabili; l'invio alla chiusura della pagina con `transport_type: 'beacon'` **non è verificato qui**, perché gli host Google non sono raggiungibili: va verificato in DebugView sull'anteprima). `QA_REPORT.md`: ogni verifica con comando ed esito; cosa non è stato verificato (accessibilità automatica, Core Web Vitals reali, consegna reale degli eventi). `CHANGELOG.md`: aggiunto, modificato, rimosso, rollback (revert della PR; mappa svuotata per spegnere i blocchi).
- [ ] **Step 6: Verifica finale.** `npm run check && npm run build && npm run audit:report`. Atteso: tutto verde.
- [ ] **Step 7: Commit e push** — `docs(clickhouse-growth): stato, piano analytics e report QA della fetta 1`; `git push`. Aggiorna il corpo della PR #13 con: risultati dei test, tabella baseline/dopo, **l'elenco delle 22 voci con titolo e testo del blocco per la revisione del titolare**, il passo GA4 a carico del titolare e la nota che il merge richiede la sua approvazione. Non fare merge.
