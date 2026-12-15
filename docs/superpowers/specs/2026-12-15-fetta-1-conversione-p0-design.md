# Fetta 1 — Conversione P0: home a doppio percorso, link dalle lezioni, eventi, report audit

Data: 15 dicembre 2026 · Stato: da approvare · Repo: `AndreyBertasini/gynnitech`, `main` a `92e53ba`
Origine: «GinnyTech Master Prompt 3.0». Il prompt è stato diviso in fette per priorità (scelta del titolare); questa è la prima e chiude il P0 rimasto aperto dopo le PR #10 e #11.

## Intento

Un'azienda italiana che arriva dal corso, dal blog o da un motore di ricerca deve poter raggiungere la consulenza ClickHouse in un passo, e il titolare deve poter vedere da dove arriva. Successo = primi contatti qualificati, non traffico. Il collo di bottiglia oggi non sono gli strumenti: sono i percorsi che non portano alla consulenza e l'assenza di misure.

## Stato verificato

- In produzione (200, verificato il 15 dicembre): `/consulenza/clickhouse/`, `/clickhouse/`, `/clickhouse/{benchmark,health-check,costi}/`, `/about/`, il PDF del certificato. `/clickhouse/decision-engine/` e `/clickhouse/errori/` danno 404, come atteso.
- La home (`src/pages/index.astro`) ha un hero («Dove finiscono i numeri, inizia la visione») con una sola CTA verso i moduli (`#corsi`). Non nomina ClickHouse come servizio.
- Su 253 lezioni, 0 linkano `/clickhouse/` o `/consulenza/`. Linkano la consulenza solo 10 articoli del blog, il footer, `/about/` e le pagine ClickHouse.
- Esiste già un motore di link tra lezioni (`src/lib/course-cross-links.ts`) e, nel template (`src/pages/course/[module]/[slug].astro`), una sezione «Approfondisci sul blog» con classi `course-cross-links-*`.
- GA4 (`G-NXL5WZC0SR`) parte solo con consenso. `trackEvent` (`src/utils/analytics.ts`) non fa nulla senza consenso. Gli eventi esistenti sono solo del corso: `quiz_submit`, `sql_run`, `lesson_complete`.
- `audit:site` (`scripts/site-quality-audit.ts`) è un gate pass/fail dentro `npm run build`. Non calcola link in ingresso o uscita, profondità, orfane, duplicati. Budget di JS iniziale per rotta: 60 KB.
- Prenotazione: `BOOKING_URL` (TidyCal, 15 minuti, in `src/consts.ts`). Contatto: form che prepara un `mailto:` (`ChContactForm.astro`). Nessun backend.
- Il lastmod delle lezioni viene da `dateModified` nel frontmatter, altrimenti dall'ultimo commit del file.

## Obiettivi

1. **Home a doppio percorso**: studenti e professionisti da una parte, aziende dall'altra, entrambi nella prima schermata e in una sezione dedicata prima dell'elenco dei moduli.
2. **Link contestuali dalle lezioni** verso strumento e servizio pertinenti, tramite una mappa centrale curata.
3. **Eventi di conversione** osservabili, senza dati personali né input degli utenti.
4. **Report di audit ripetibile** (JSON, CSV, Markdown) con i campi del prompt §3, collegato alla CI, e una misura «prima/dopo» di questa fetta.

## Non-obiettivi (fette successive)

Benchmark Lab 2.0, Health Check 2.0, Decision Engine, case study, Error DB, redesign dell'hub, entity SEO e grafo JSON-LD, analisi di 50 query, form server-side, monitoraggio periodico, piano di distribuzione. La classificazione semantica di tutte le pagine (prompt §6) è fuori: qui si mappano solo le lezioni scelte. Nessuna nuova pagina servizio.

## Anti-obiettivi (fallimento anche se «funziona»)

- Un blocco commerciale su tutte le lezioni, o lo stesso testo ovunque.
- Claim non supportati: «il migliore», risultati o clienti inventati, il PDF del certificato presentato come «verificabile» (è ospitato dal sito; verificabile da terzi è solo il link Confluent).
- Tracciare SQL, input dei tool, email o testo libero.
- Nuove dipendenze a runtime o servizi esterni; deploy senza approvazione.
- Superare i budget di `audit:site`, rompere i test esistenti (1357) o il build.

## Approcci considerati

**Attribuzione dei contatti.** Scelto A: solo GA4 con consenso. Scartati B (origine in chiaro nella mail, con `?da=` negli URL interni) e C (analytics senza cookie su servizio esterno). Conseguenza accettata: i numeri sono un minimo, e `booking_confirmed` e `contact_submitted` non sono implementabili, perché prenotazione e mail partono fuori dal sito.

**Dove vive la mappa lezione → servizio.** Scelta: file centrale curato.
1. *File centrale* (`src/data/commercial-paths.ts`, scelto): una sola tabella da rivedere; i test falliscono se una lezione non esiste o un target non è nel registro `clickhouse-hub.ts`. Perde se una lezione viene rinominata, ma il build si ferma.
2. *Frontmatter in ~40 lezioni*: tocca MDX con validatori v2, 3s e articolo e può perdere il campo quando la crew `/ginnytech` li riscrive; revisione sparpagliata.
3. *Inferenza da keyword*: circa 76 lezioni citano ClickHouse anche di passaggio, quindi il banner finirebbe dove il lettore sta imparando un `GROUP BY`.

## Design

### 1. Home

Prima schermata (struttura; lo stile resta quello esistente: `StarField`, cometa, `stellar-vision-title`, accento `#ccff00`):

```
        Data Engineering, Marketing Analytics e ClickHouse
 Formazione tecnica gratuita e consulenza professionale per progettare
        piattaforme dati e analytics in tempo reale.
   [ Esplora il corso gratuito ]   [ Consulenza ClickHouse ]
 Andrii Dyshkantiuk · ClickHouse Certified Developer (certificato PDF)
          · Confluent Data Streaming Engineer (credenziale)
```

Subito dopo, **«Per le aziende»**, prima di `#corsi`: cinque card dai servizi del registro (Implementazione, Ottimizzazione, Migrazione, ClickHouse Cloud, Formazione), una riga di strumenti gratuiti (Health check, Calcolatore costi, Benchmark ORDER BY) e un link alla landing. Poi l'elenco dei moduli, invariato.

- Il visibile cambia; `<title>`, meta e keywords restano con «MarTech» per non toccare le query di corso già posizionate.
- La frase «Dove finiscono i numeri, inizia la visione» diventa riga sopra il titolo, per non perdere l'identità.
- «Audit tecnico» (elenco del prompt) non ha una pagina propria. Non la creo: è coperto da Health check più audit professionale (vedi FAQ in `clickhouse-hub.ts`) e compare nella riga strumenti.
- Credenziali con etichetta esatta: «ClickHouse Certified Developer (7 novembre 2026)» → PDF; «Confluent Data Streaming Engineer (gennaio 2026)» → `CONFLUENT_CERTIFICATE_URL`. Niente altre credenziali sulla home: non verificabili da qui.
- Nessuna nuova isola React: sezione Astro statica. Su mobile: CTA primaria, poi secondaria, poi la riga credenziali; la sezione aziende segue in colonna.

### 2. Blocco contestuale nelle lezioni

- Voce della mappa: `lezione` (id della collection), `problema` (la situazione del lettore), `testo` (1–2 frasi coerenti con quel problema), `strumento?` (solo percorsi che esistono oggi), `servizio` (path dal registro), `etichetta`.
- Componente Astro senza JS, inserito nel template dopo «Approfondisci sul blog» e prima di `CompletionButton`. Un solo blocco per lezione, mai sopra la piega, `<aside>` con titolo, link veri (non pulsanti). Riusa lo stile `course-cross-links-*`.
- `data-pagefind-ignore` (non è contenuto da indicizzare nella ricerca). Non entra nel twin Markdown (`[slug].md.ts`): verificare che `auditMarkdownTwin` non confronti i due.
- Punto di partenza: le lezioni dove il problema è davvero ClickHouse, streaming o warehouse (moduli real-time-analytics, kafka-streaming, data-warehousing, query-engines di s3-data-lake, i caso-studio d'infrastruttura). Stima 25–35. **La lista finale e i testi sono proposti nel piano e rivisti dal titolare**: sono affermazioni sui suoi servizi. La scansione automatica del frontmatter è troppo rumorosa per decidere.
- Mappa voce per voce su target esistenti: ORDER BY → benchmark ORDER BY → Ottimizzazione; Kafka e CDC → Implementazione; warehouse e costi → Calcolatore costi → Implementazione; migrazione → Migrazione; produzione e performance → Health check → Ottimizzazione. Gli strumenti che non esistono ancora (benchmark aggregazioni, Migration Planner) restano fuori finché non esistono.

### 3. Eventi (solo GA4, consenso rispettato)

Un solo listener delegato (modulo `src/scripts/track-clicks.ts` caricato dal layout) legge attributi `data-track-*` e chiama `trackEvent`. Nessuna isola React. I parametri sono enumerazioni da una lista bianca; un test vieta qualunque altro parametro.

| Evento | Quando | Parametri |
|---|---|---|
| `home_path_click` | click sulle CTA della home | `path` (studio/azienda), `target` |
| `course_to_service_click` | click sul blocco della lezione | `lesson`, `module`, `kind` (strumento/servizio), `target` |
| `booking_clicked` | link a `BOOKING_URL` ovunque | `location` |
| `email_prepared` | click su `mailto:` o invio del form | `location` |
| `health_check_started` / `_completed` | primo input o esempio / analisi riuscita | `source` (input/esempio) |
| `cost_calculator_completed` | primo risultato valido, una volta per visita | nessuno |
| `report_downloaded` | download dello script o del report | `file` (enumerato) |

Due insidie di consegna da verificare nel browser (confidenza media): `trackEvent` scarta gli eventi finché GA non è caricato (parte in idle dopo il consenso), e un click su link in uscita (TidyCal, `mailto:`) scarica la pagina prima che l'evento parta. Contromisure da provare: coda breve degli eventi precoci e `transport_type: 'beacon'` sugli eventi dei link in uscita.

Nessun valore derivato dall'input (nemmeno la gravità dell'esito). Non duplico come eventi: `clickhouse_hub_view`, `consulting_view`, `service_view`, perché GA4 li dà già con `page_view` per percorso; li definisco come filtri in `ANALYTICS_PLAN.md`. Non implementati in questa fetta: `booking_confirmed`, `contact_submitted` (non osservabili), `benchmark_interaction`, `decision_engine_completed` (pagine non ancora esistenti). Fuori dal repo, a cura del titolare: marcare `booking_clicked` e `email_prepared` come key event in GA4.

### 4. Report di audit

`npm run audit:report` (`scripts/audit-report.ts`), legge `dist/` dopo il build e riusa gli helper di `site-quality-audit.ts`. Per URL: status, redirect, canonical, title, description, H1, lingua, hreflang, indicizzabilità, tipi di structured data, link in ingresso e in uscita (distinguendo **totali** da **contestuali**, cioè dentro `<main>`, esclusi menu, footer e sidebar), profondità di click dalla home, presenza in sitemap, immagini senza `alt`, link interrotti, orfane, duplicati di title/description/H1 e link verso pagine commerciali.

- Ogni rilievo è `errore` (meccanico) o `da rivedere` (richiede giudizio editoriale: duplicati, profondità alta, orfane tra le lezioni). Il gate in CI blocca solo gli errori e queste invarianti: landing e hub indicizzabili, in sitemap e a profondità 1 dalla home; ogni blocco di lezione ha un target che esiste.
- Output in `reports/site-audit/` (ignorato da git), allegato come artefatto dal job CI. In git resta solo `docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv`, generato dalla mappa; un test fallisce se è fuori sincrono.
- **Baseline prima di toccare altro**: eseguire il report sul build attuale e salvare i conteggi (link contestuali verso `/consulenza/clickhouse/`, profondità, orfane, lezioni con blocco = 0) per il confronto finale.

### 5. Documentazione

In `docs/clickhouse-growth/` solo ciò che questa fetta alimenta: `CURRENT_STATE.md` (stato verificato), `ANALYTICS_PLAN.md`, `INTERNAL_LINKING_MAP.csv`, `QA_REPORT.md`, voce in `CHANGELOG.md`. I file esistenti (`AUDIT.md`, `TEST_REPORT.md`, `KPI_TRACKING.md`…) non si rinominano né si duplicano. `AUDIT.md` dice «Astro 5» mentre `package.json` ha Astro 7: si corregge.

## Verifica e accettazione

- `npm run check` e `npm run build` verdi, incluso `audit:site`; budget di performance rispettati.
- Test Vitest nuovi: integrità della mappa (lezioni esistenti, target nel registro, testi tutti diversi, un blocco per lezione); lista bianca dei parametri degli eventi; `trackEvent` inerte senza consenso; CSV in sincronia con la mappa.
- Percorsi, controllati a livello di HTML in `audit:report` (tutti gli href della catena risolvono): home → consulenza → link di prenotazione; lezione → strumento → servizio.
- Verifica nel browser con il Chromium/Playwright preinstallato, a 360, 390, 768 e 1440 px: nessun overflow orizzontale, nessun errore in console, CTA visibili, aree di tocco ≥ 44 px, focus da tastiera, e click → evento nel `dataLayer` con consenso simulato. Screenshot desktop e mobile allegati al `QA_REPORT.md`. Non aggiungo Playwright alla CI in questa fetta.
- Accessibilità: struttura (un solo H1, gerarchia), contrasto e nomi dei link controllati a mano; nessun audit automatico, e il report lo dice.
- Prima/dopo: solo le metriche meccaniche del report. Traffico e lead non hanno baseline; non si inventano.

## Sequenza

Un branch (`claude/fetta-1-conversione`), commit in quest'ordine: (1) report di audit + baseline, (2) eventi + listener, (3) mappa + blocco + test, (4) home, (5) aggancio eventi alle pagine esistenti (landing, form, health check, costi), (6) QA e documenti. Una PR. Nessun merge senza approvazione: assumo che il merge su `main` pubblichi (confidenza media).

## Rischi, punto di rottura, canarino

- **Punto di rottura:** la mappa invecchia in silenzio. Mitigazione: test sul build e il report la verifica a ogni CI.
- **Rischio SEO:** cambiare la home potrebbe spostare le query di corso. Mitigazione: title e meta invariati; controllo in Search Console a 30 giorni.
- **Canarino:** rapporto `course_to_service_click` / viste delle lezioni mappate, solo utenti con consenso. Soglia da fissare dopo 30 giorni di baseline (come in `KPI_TRACKING.md`): senza baseline un numero adesso sarebbe inventato.
- **Rollback:** `git revert` della PR; per spegnere solo i blocchi basta svuotare la mappa.

## Scelte mie da controllare

1. Titolo visibile della home cambiato come nel prompt, `<title>` e meta invariati; la frase attuale diventa riga sopra il titolo.
2. Cinque card dai servizi esistenti; «Audit tecnico» non diventa pagina.
3. Niente eventi `*_view` dedicati; solo interazioni.
4. Blocco in fondo alla lezione, dopo il blog, escluso da ricerca e twin Markdown.
5. Verifica browser eseguita in sessione e documentata, non aggiunta alla CI.
6. File di documentazione esistenti non rinominati.

## Lasciato al builder

Elenco finale delle lezioni e testi (con revisione del titolare), nomi esatti degli attributi `data-track-*`, soglie di profondità per i rilievi «da rivedere», formato dei CSV.
