# Piano analytics — fetta 1 (conversione P0)

Aggiornato il 15 dicembre 2026. Il codice è la fonte di verità: `src/lib/tracking.ts` (eventi e parametri), `src/scripts/track-clicks.ts` (listener), `src/utils/analytics.ts` (consenso e coda), `src/components/GoogleAnalytics.astro` (avvio di GA4 e svuotamento della coda). Quello che segue descrive ciò che il browser ha mostrato nel QA (vedi `QA_REPORT.md`) e dice con chiarezza ciò che non si può verificare da qui.

## Principi

- Solo GA4 (`G-NXL5WZC0SR`) e solo con consenso: `localStorage['cookie-consent']` vale `analytics-granted` o `granted`. Senza consenso `trackEvent` non fa nulla: nessun evento, nessuna coda (verificato: nessun evento in `dataLayer`, coda assente e GA non parte dopo 3,6 s di attesa).
- Parametri solo enumerati o percorsi interni. Mai SQL, input degli strumenti, email o testo libero: `sanitizeParams` scarta ogni chiave non prevista e ogni valore fuori regola, e i test vietano qualunque altro parametro. Nel browser, con email e SQL digitati nel campo del health check e nel form della landing, nessun valore del `dataLayer` né della coda contiene `@` o `SELECT`.
- Un solo listener di click delegato su `document` (fase di cattura), registrato una sola volta (`window.__ginnytechTrackClicks`). Un click produce un evento (verificato).

## Eventi

| Evento | Quando scatta | Parametri (esatti) | Dove |
|---|---|---|---|
| `home_path_click` | Click su uno degli 11 link della home con `data-track-event`: 2 CTA dell'hero, 5 card dei servizi, 3 strumenti, link finale alla landing. Le due credenziali non sono tracciate. | `path`: `studio` o `azienda`; `target`: percorso interno (`/#corsi`, `/consulenza/clickhouse/`, `/clickhouse/<pagina>/`) | `src/pages/index.astro`, `src/components/home/BusinessSection.astro` |
| `course_to_service_click` | Click su un link del blocco in fondo a una lezione mappata | `lesson` (`<modulo>/<slug>`), `module`, `kind`: `strumento` o `servizio`, `target`: percorso interno | `src/components/CommercialBlock.astro` |
| `booking_clicked` | Click su qualunque link che inizia con `BOOKING_URL` | `location` (valori sotto) e `transport_type: 'beacon'` se l'evento è inviato subito | listener, nessun attributo necessario |
| `email_prepared` | Click su un link `mailto:` oppure invio del form della landing | `location`; per il form è `form` | listener; `src/components/clickhouse/ChContactForm.astro` |
| `health_check_started` | Primo input nel campo, o primo clic su «Prova con un esempio»; una volta per visita | `source`: `input` o `esempio` | `src/pages/clickhouse/health-check.astro` |
| `health_check_completed` | Prima analisi che ha riconosciuto dati (`hasRecognisedData`); una volta per visita, mai prima di `health_check_started`. Un campo vuoto o testo non riconosciuto non lo fa scattare. | `source`: `input` o `esempio` (l'origine al momento dell'analisi) | `src/pages/clickhouse/health-check.astro` |
| `cost_calculator_completed` | Primo input dopo cui tutti i campi sono validi; una volta per visita. Il calcolo iniziale al caricamento non conta. | nessuno | `src/pages/clickhouse/costi.astro` |
| `report_downloaded` | Clic sul download dello script `.sql`, o copia riuscita del report in Markdown | `file`: `health-check-sql` o `health-check-md` | `src/pages/clickhouse/health-check.astro` |

Valori di `location`: `home-hero`, `home-aziende`, `lezione`, `landing`, `servizio`, `strumento`, `form`, `footer`, `altro`. Come si assegnano: dalla sezione `data-track-location` più vicina al link; `landing` per `/consulenza/clickhouse/`, `servizio` per le cinque pagine servizio, `strumento` per Health check, Costi e Benchmark, `form` per il form della landing (anche per il suo link «prenota direttamente 15 minuti»), `footer`, e `altro` per tutto il resto. `home-hero`, `home-aziende` e `lezione` oggi non compaiono in nessun evento: la home e il blocco delle lezioni non hanno link di prenotazione né `mailto:`, e `home_path_click` e `course_to_service_click` non portano `location`.

Controllato nel browser: i tre link `BOOKING_URL` della landing producono `booking_clicked` con `location: landing` (hero e CTA finale) e `location: form` (link nel form), tutti con `transport_type: 'beacon'`.

## Viste: filtri su `page_view`, non eventi

GA4 registra già `page_view` con il percorso. Non si duplicano come eventi; si definiscono come filtri (in Esplora, «forma libera», evento `page_view`, dimensione «Percorso pagina», con il `/` finale dell'URL canonico). I nomi delle voci sono quelli dell'interfaccia di GA4 come li conosco al momento della scrittura: non verificati qui, perché gli host Google non sono raggiungibili, e da confermare dal titolare.

| Vista | Filtro sul percorso |
|---|---|
| `clickhouse_hub_view` | uguale a `/clickhouse/` |
| `consulting_view` | uguale a `/consulenza/clickhouse/` |
| `service_view` | uno tra `/clickhouse/implementazione/`, `/clickhouse/ottimizzazione/`, `/clickhouse/migrazione/`, `/clickhouse/cloud/`, `/clickhouse/formazione/` (le pagine `kind: 'service'` del registro). Health check, Costi, Benchmark e FAQ restano fuori: si leggono a parte per percorso. |

Il canarino indicato nel design è il rapporto `course_to_service_click` / viste delle lezioni mappate, solo per utenti con consenso. Nessuna soglia adesso: si fissa dopo 30 giorni di baseline, come in `KPI_TRACKING.md`.

## Non implementati, e perché

| Evento | Motivo |
|---|---|
| `booking_confirmed` | La prenotazione si completa su TidyCal, fuori dal sito: da qui non è osservabile. |
| `contact_submitted` | Il form prepara un `mailto:` nel client di posta di chi scrive, senza backend: non si sa se la mail parte. Si conta `email_prepared`. |
| `benchmark_interaction`, `decision_engine_completed` | Le pagine o gli strumenti non esistono ancora (fette successive). |
| `clickhouse_hub_view`, `consulting_view`, `service_view` come eventi | Duplicherebbero `page_view`; sono filtri (sopra). |

## A cura del titolare (in GA4, non fattibile dal repository)

1. In GA4, dopo che i primi eventi sono arrivati, contrassegnare `booking_clicked` e `email_prepared` come eventi chiave.
2. Per vedere i parametri (`path`, `target`, `lesson`, `module`, `kind`, `location`, `source`, `file`) nei report e nelle esplorazioni, registrarli come dimensioni personalizzate con ambito evento. È il comportamento ordinario di GA4 e non è stato verificato qui; in DebugView i parametri si vedono comunque.
3. Verificare la consegna in DebugView sull'anteprima di Cloudflare, con il consenso dato dal banner: un clic su ciascun tipo di link e sugli strumenti, e in particolare un clic su un link di prenotazione che apre il calendario nella **stessa scheda** (la pagina si scarica subito: è il caso per cui `booking_clicked` parte con `transport_type: 'beacon'`). Da qui si è potuto vedere solo che l'evento arriva al `dataLayer` prima dello scaricamento della pagina, non che Google lo riceva.

## Limiti noti

- **Solo utenti con consenso.** I numeri sono un minimo: chi rifiuta o non risponde al banner non compare mai.
- **`booking_confirmed` e `contact_submitted` non sono osservabili** (vedi sopra).
- **Consegna reale non verificata.** Gli host Google non sono raggiungibili da qui: nel QA le richieste a `googletagmanager.com` e `google-analytics.com` sono state bloccate e si è osservato solo ciò che il sito mette in `dataLayer` e in coda. Né il caricamento di `gtag.js` né l'invio con `transport_type: 'beacon'` sono verificati: va fatto in DebugView sull'anteprima.
- **Un clic su un link nella stessa scheda può perdere l'evento se parte prima di GA.** I link `BOOKING_URL` della landing, dell'hub `/clickhouse/`, delle pagine servizio e strumento e del form aprono il calendario nella stessa scheda (solo `src/pages/contact.astro` apre una scheda nuova). Se il consenso è già salvato ma GA non è ancora partito, `booking_clicked` finisce solo nella coda in memoria e la pagina si scarica prima che venga svuotata. Mostrato nel browser: allo scaricamento la coda conteneva `booking_clicked` e `dataLayer` non conteneva alcun evento. Quanto è larga la finestra, misurato (Chromium, 10 caricamenti per pagina e condizione su quattro pagine, tempi da inizio navigazione):
  - GA parte con `requestIdleCallback`, con timeout massimo di 3000 ms dal codice. Nessuna limitazione: tra −51 e +119 ms rispetto al primo paint (in 10 caricamenti su 38 con primo paint misurato, GA parte prima del primo paint); mediane di GA 113–213 ms.
  - CPU rallentata 4×: tra −5 e +1616 ms dopo il primo paint; mediane per pagina 120, 129, 371 e 1120 ms, la più alta sulla pagina della lezione (1120 ms); non si è indagato perché; GA parte tra 256 e 1824 ms.
  - CPU 4× e rete lenta (latenza 150 ms, 1,6 Mbit/s): tra +2 e +626 ms dopo il primo paint; GA parte tra 1094 e 1714 ms.
  - Senza `requestIdleCallback` (percorso previsto dal codice per i browser che non lo hanno, `setTimeout` a 1800 ms; ottenuto qui togliendo la funzione in Chromium, non provato su Safari reale): GA parte a 1812–1831 ms, cioè 1631–1745 ms dopo il primo paint, ogni volta.
  - Si somma un tratto che qui non si può misurare: `__ginnytechGaLoaded` diventa vero appena si inserisce lo script, ma `gtag.js` va ancora scaricato prima di inviare qualunque cosa.
  - Misure su `localhost`, senza latenza di rete reale se non quella simulata: sono un ordine di grandezza, non un valore per i visitatori. Non si è modificato alcun link. Se il titolare vuole chiudere la finestra, le opzioni sono aprire il calendario in una scheda nuova (come fa `contact.astro`) o far partire GA subito sulle pagine con prenotazione; sono scelte sue.
- **Clic prima che il listener sia registrato.** Il listener è un modulo che parte attorno a `DOMContentLoaded`: un clic tra il primo paint e quel momento non viene contato né accodato (differenza tra le mediane di registrazione del listener e di primo paint: senza limitazioni da −25 a +12 ms, cioè già registrato; con CPU 4× circa 90–410 ms; con CPU 4× e rete lenta circa 300–750 ms).
- **Il flag `beacon` non sopravvive alla coda.** Un `booking_clicked` accodato e poi svuotato arriva senza `transport_type` (visto nel browser).
- **Solo `click`.** Clic centrale (`auxclick`) e «apri in una nuova scheda» dal menu contestuale non sono contati. Provato nel browser sulla CTA «Consulenza ClickHouse» della home: Ctrl+clic 1 evento, tasto Invio sul link 1 evento, clic centrale 0, clic destro 0.
- **`home_path_click` non porta `location`.** La CTA dell'hero verso la landing e il link finale della sezione aziende producono lo stesso evento (`path: azienda`, `target: /consulenza/clickhouse/`): non si distinguono per parametri, differiscono solo per la posizione nella pagina.
- **`location: altro` è condiviso** tra hub `/clickhouse/`, FAQ, barra di navigazione e pagine fuori da una sezione tracciata, come `/contact`.
- **`health_check_completed` significa «analisi che ha riconosciuto dati»**, una volta per visita; non misura la qualità dell'esito (nessun valore derivato dall'input) né le analisi successive alla prima.
- **Coda di 20 eventi.** Oltre il ventesimo evento prima dell'avvio di GA, i nuovi si scartano.
