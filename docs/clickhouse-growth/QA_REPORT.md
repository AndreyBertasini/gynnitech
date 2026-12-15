# QA report — fetta 1 (conversione P0)

Data: 15 dicembre 2026. Sito: build di produzione (`npm run build`, exit 0) servito da `npm run preview` su `http://localhost:4321`, codice a `99b893c`. Browser: Chromium 158.0.8127.88 headless con Playwright 1.63.0 (preinstallati, niente da installare). Le larghezze sono finestre di Chromium desktop ridimensionate (360, 390, 700, 768, 1024, 1440 px), non emulazione di un telefono: niente touch, niente interfaccia mobile reale.

Gli script di QA stanno fuori dal repository e non sono versionati (`qa-layout.js`, `qa-layout2.js`, `qa-events.js`, `qa-journeys.js`, `qa-timing.js`, `qa-clicks.js`, `qa-shots.js` e `qa-shots-fix1.js` (rifacimento di due screenshot) e, per l'aggiornamento dopo il merge, `qa-followup.js`, lanciati con `node <script>.js` contro `localhost:4321`). Dove sotto compare «Esito» c'è il numero misurato; dove compare un controllo «passato» è un'asserzione dello script.

## Sintesi

- Layout, tocco, focus, contrasto e percorsi: tutto passato dopo una correzione (un difetto trovato e risolto, sotto).
- Eventi con consenso simulato: 43 controlli su 43 passati; percorsi e 22 lezioni: 8 su 8.
- Una fragilità reale, documentata: un clic su un link nella stessa scheda, fatto prima che GA parta, perde l'evento. Finestra misurata in `ANALYTICS_PLAN.md`. Per i link di prenotazione la navigazione non scarta più l'evento dopo il merge, perché si aprono in una scheda nuova (vedi «Aggiornamento dopo il merge»; il comportamento con la scheda di origine in secondo piano non è verificato); resta per i link interni.
- Non verificato: accessibilità con strumenti automatici, Core Web Vitals reali, consegna reale degli eventi a GA4, browser diversi da Chromium, screen reader (elenco completo in fondo).

## Difetto trovato e corretto

**Separatore «·» delle credenziali appeso a fine riga tra 640 e 767 px** (commit `99b893c`).

- Prima, `node qa-layout2.js` sulla home, una misura ogni 10 px da 320 a 1500 (119 larghezze): il separatore resta in fondo alla prima riga e la voce «ClickHouse Certified Developer…» va a capo a 640, 650, …, 760 px (13 larghezze su 119). Causa misurata: la riga è larga 606 px, il contenitore 592 px (720 px da 768 px). Come si riconosce: lo script dichiara il separatore appeso quando il centro verticale della voce successiva sta più di 6 px sotto il suo (`getBoundingClientRect`), cioè il «·» chiude la prima riga («Andrii Dyshkantiuk ·») e la voce ClickHouse va a capo. Non c'è uno screenshot del difetto nel repo: l'evidenza è questa misura.
- Correzione: il layout in colonna, con separatore nascosto, vale fino a 767 px (prima 639 px). Una riga di CSS e un test di guardia in `tests/home-guard.test.ts` (rosso prima: «expected 639 to be greater than or equal to 767»).
- Dopo, stessa misura dopo un nuovo build: nessuna delle 119 larghezze ha il separatore appeso; da 770 px la riga sta su una riga sola con 114 px di margine.

## Verifiche

### Layout

| # | Verifica | Metodo | Esito |
|---|---|---|---|
| L1 | Nessun overflow orizzontale (`documentElement.scrollWidth <= innerWidth`) | `node qa-layout.js`: 6 larghezze × 5 pagine (`/`, `/course/real-time-analytics/dashboards/`, `/consulenza/clickhouse/`, `/clickhouse/health-check/`, `/clickhouse/costi/`) | 30 su 30 |
| L2 | Nessun overflow sulla home a tutte le larghezze | `node qa-layout2.js`: da 320 a 1500 px ogni 10 | 119 su 119 |
| L3 | Nessun errore di console, nessun `pageerror`, nessuna richiesta fallita, nessuna risposta ≥ 400 | stesso script, sui 30 caricamenti (senza consenso: GA non parte; il banner dei cookie, che compare a 1,2 s, era visibile durante le misure) | 0 segnalazioni su 30 |
| L4 | Un solo `<h1>` | stesso script | 1 su ogni pagina (30 su 30), home compresa |
| L5 | Parole lunghe italiane a 360 px nella nuova sezione della home e nel blocco delle lezioni | `qa-layout.js`: ogni parola testata con un `Range` (più righe = parola spezzata) | hero: 0 parole spezzate a tutte le larghezze; sezione aziende: 0 (a 1024 px solo «self-hosted:», che va a capo al trattino); blocco: parole sillabate dal CSS, vedi L6 |
| L6 | Le 22 lezioni mappate, a 360 e 390 px | `node qa-journeys.js`: 44 visite | tutte: risposta 200, un solo blocco con un solo `h2`, dentro `<main>`, nessun overflow, blocco dentro la viewport, nessun `pageerror`. Con la sillabazione del CSS spenta (`hyphens: manual`) nessuna parola è più larga della riga (0 rotture d'emergenza). Con la sillabazione attiva (`hyphens: auto`, regola già presente del blocco) in 40 visite su 44 almeno una parola è sillabata, per esempio «Otti-mizzazione» a 390 px |
| L7 | `<h1>` della home non tagliato a 360 px (l'hero ha `overflow-hidden`, quindi `scrollWidth` da solo non basta) | `qa-layout2.js`: ogni parola dell'hero (52) confrontata con la viewport e, per l'`<h1>`, con la sua scatola | 0 parole fuori dalla viewport a tutte le larghezze. A 360 px la scatola dell'`<h1>` va da 24 a 336 px e il testo da 58 a 302 px. `h1.scrollWidth` supera `clientWidth` (324 su 312 a 360 px) per la decorazione dello span «e ClickHouse» (`::before` con `inset: 18% -4% 32%`), non per il testo; i due span di testo non debordano |
| L8 | Nome accessibile dell'`<h1>` | `ariaSnapshot()` | «Data Engineering, Marketing Analytics e ClickHouse» (i due span sono `display: block`, lo spazio c'è) |
| L9 | Griglia dei servizi | `qa-layout.js`, larghezza del contenitore e posizione delle card | 360 e 390 px: 1 colonna; 700 e 768 px: 2 colonne con la quinta card sola nell'ultima riga; 1024 px: 5 colonne da 184 px (a 1020 px sono ancora 2); 1440 px: 5 colonne da 235 px |

### Accessibilità di base (controlli manuali programmati, non un audit automatico)

| # | Verifica | Metodo | Esito |
|---|---|---|---|
| A1 | Aree di tocco dei nuovi link ≥ 44 px | `qa-layout.js`: 14 link (home: 2 CTA, 2 credenziali, 5 card, 3 strumenti, 1 link alla landing; lezione: link del blocco) × 6 larghezze | 84 misure su 84 con altezza e larghezza ≥ 44 px; altezza minima 44 px (link delle credenziali e pillole degli strumenti), larghezza minima 85,3 px |
| A2 | Tab raggiunge i link nuovi con focus visibile | `qa-layout2.js`, a 390 e 1440 px, pagina ricaricata per ogni gruppo: Tab fino a trovare ogni link, `:focus-visible` e contorno calcolato | 32 link su 32 raggiunti, tutti `:focus-visible` con contorno. Home: 2 px pieni `#ccff00` con distanza di 3 px. CTA primaria al 9° Tab a 1440 px (11° a 390 px), secondaria al 10° (12°). Link del blocco nelle lezioni: contorno predefinito del browser (`outline: auto`), visibile nello screenshot, raggiunti dopo 69–74 Tab |
| A3 | Nessun testo di link generico («clicca qui», «leggi di più», «qui», «continua»…) | `qa-layout.js` sulle stesse 84 misure | 0 su 84 |
| A4 | Contrasto testo/sfondo ≥ 4,5:1 | `qa-layout2.js`: colore calcolato di ogni elemento di testo dei nuovi link, sfondo ricavato dai pixel dello screenshot con il testo reso trasparente (peggiore pixel del riquadro), opacità considerata; 390 e 1440 px | 54 elementi di testo (36 home, 18 lezioni). Minimo in assoluto 4,98 (etichetta «Servizio» / «Strumento gratuito» del blocco, 11,84 px in grassetto, stile già esistente). Home: minimo 8,54 (riga di testo delle card); CTA primaria 17,87; CTA secondaria almeno 12,78 (12,23 in un'esecuzione precedente: il peggiore pixel dipende dalle stelle dello sfondo); link delle credenziali almeno 12,21 |

### Percorsi

| # | Verifica | Metodo | Esito |
|---|---|---|---|
| P1 | Home → clic su «Consulenza ClickHouse» → `/consulenza/clickhouse/` con un link che inizia con `BOOKING_URL` | `qa-journeys.js`, navigazione reale a 390 e 1440 px | URL e risposta 200 corretti; 3 link `BOOKING_URL` nella pagina |
| P2 | Lezione → link dello strumento → 200 → link del servizio → 200 | `qa-journeys.js` su `clickhouse-fondamenti` (due link) | `/clickhouse/benchmark/` 200 e `/clickhouse/ottimizzazione/` 200 |
| P3 | Lezione `dashboards`: la riga della mappa non ha strumento | stesso script | un solo link, a `/clickhouse/ottimizzazione/` |
| P4 | Tutti i link dei 22 blocchi | stesso script | 33 link (22 servizi e 11 strumenti) su 8 destinazioni distinte, tutte 200; 11 lezioni con un link, 11 con due |

### Eventi (consenso simulato, GA bloccato)

`addInitScript` imposta `localStorage['cookie-consent'] = 'analytics-granted'`; le richieste a `googletagmanager.com` e `google-analytics.com` sono interrotte dal test, quindi l'unico errore di console con consenso è «Failed to load resource: net::ERR_FAILED» di quella richiesta (controllato: è l'unica richiesta fallita). Si osserva il `dataLayer` (le voci di `gtag` sono oggetti `arguments`, qui convertiti in array) e `window.__ginnytechEventQueue`. Per leggere gli eventi senza cambiare pagina, un secondo listener in fase di bubbling impedisce la navigazione dopo che il listener del sito ha già agito; nessuna mail è stata inviata (nel container non esiste un client di posta).

Comando: `node qa-events.js` → **43 controlli, 0 falliti**. In sintesi:

| # | Verifica | Esito |
|---|---|---|
| E0 | Con consenso GA parte; `dataLayer` contiene `consent default`, `consent update`, `js`, `config`; listener registrato | passato |
| E1 | Un clic sulla CTA «Consulenza ClickHouse» = esattamente 1 `home_path_click` (`path: azienda`, `target: /consulenza/clickhouse/`): nessun doppio conteggio | passato |
| E1b/c | Altri 5 link della home: 1 evento ciascuno con i parametri attesi (`studio` per la CTA primaria con `target: /#corsi`); i 2 link delle credenziali: 0 eventi | passato |
| E2 | Link del blocco in `clickhouse-fondamenti`: 1 `course_to_service_click` ciascuno con 4 parametri (`lesson`, `module`, `kind`, `target`) | passato |
| E3 | (prima del cambio a scheda nuova, build a `99b893c`) Landing: 3 link `BOOKING_URL` (stessa scheda), ciascuno 1 `booking_clicked` con `transport_type: 'beacon'` e `location` `landing`, `form`, `landing`; link `mailto:` 1 `email_prepared` (`landing`); invio del form 1 `email_prepared` con `location: form` e nulla della nota | passato |
| E4 | Health check: campo vuoto e «Analizza» nessun evento; testo con email e SQL: solo `health_check_started` (`source: input`); testo non riconosciuto: nessun `completed`; «Prova con un esempio»: `completed` (`source: esempio`) senza secondo `started`; ulteriori analisi riuscite: nessun nuovo evento (1 `started` e 1 `completed` per visita); `started` prima di `completed`; copia del report e download `.sql`: `report_downloaded` con `health-check-md` e `health-check-sql`; seconda visita con dati riconosciuti che contengono email e SQL nel campo `sample`: `started` e `completed` con il solo `source` | passato |
| E5 | Costi: nessun evento al caricamento; input validi ripetuti: 1 solo `cost_calculator_completed` senza parametri | passato |
| E6 | Senza consenso, dopo avere usato home, landing, form, health check e costi: 0 eventi, coda assente, GA non parte (attesa di 3,6 s) | passato |
| E7 | Consenso dato dal banner dopo il caricamento: il clic successivo arriva al `dataLayer` (1 evento); con avvio di GA ritardato il clic è prima in coda (1 voce) e poi consegnato; consenso rifiutato dal banner: 0 eventi, GA non parte | passato |
| E1d, E3e, E4h, E4j, A4 | Nessun valore in `dataLayer` né in coda contiene `@` o `SELECT`, e ogni evento ha solo parametri del contratto (con `transport_type` ammesso per `booking_clicked`). Il controllo non è vuoto: il testo della SQL compare nel report mostrato in pagina | passato |

Coda e svuotamento in linea di `GoogleAnalytics.astro` (non coperti dai test unitari), con `requestIdleCallback` rallentato come quando il thread è occupato (GA parte a circa 3 s):

| # | Cosa si vede nel browser | Esito |
|---|---|---|
| A1 | Prima che GA parta: `__ginnytechGaLoaded` falso, 3 eventi in `__ginnytechEventQueue` (`booking_clicked`, `email_prepared`, `email_prepared`), nessun evento in `dataLayer` (contiene solo `consent default` e `consent update`) | passato |
| A2 | Dopo l'avvio di GA: coda svuotata (`[]`), `dataLayer` nell'ordine `consent default`, `consent update`, `js`, `config`, poi i 3 eventi nell'ordine dei clic | passato |
| A3 | L'evento accodato arriva senza `transport_type`: il flag `beacon` non sopravvive alla coda | confermato |
| C1 | (prima del cambio a scheda nuova, build a `99b893c`) Clic su un link `BOOKING_URL` nella stessa scheda a 400 ms, prima che GA parta (calendario simulato da una risposta locale, nulla esce dal container): al `pagehide` `gaLoaded` falso, coda con `booking_clicked`, nessun evento in `dataLayer`; sulla pagina successiva la coda è vuota. L'evento è perso | confermato |
| C2 | Stesso clic con GA già partito: al `pagehide` `dataLayer` contiene `booking_clicked` con `location: landing` e `transport_type: beacon` | passato (consegna reale a Google non verificata) |
| C3 | Clic con modificatori sulla CTA «Consulenza ClickHouse» (`node qa-clicks.js`) | Ctrl+clic 1 evento, tasto Invio 1, clic centrale 0, clic destro 0 |

### Quando parte GA (finestra di perdita)

`node qa-timing.js "<condizione>"` (eseguito sul build precedente alla correzione del separatore: cambia solo il CSS della home, il JS è lo stesso): 10 caricamenti per pagina su `/`, `/consulenza/clickhouse/`, `/clickhouse/health-check/`, `/course/real-time-analytics/dashboards/`, con consenso e GA bloccato; i tempi sono in millisecondi dall'inizio della navigazione. `__ginnytechGaLoaded` e `__ginnytechTrackClicks` sono letti con un setter che registra `performance.now()`. I numeri variano da un'esecuzione all'altra, soprattutto con la CPU rallentata: due esecuzioni della condizione «CPU 4×» sulla home hanno dato una mediana di GA di 430 e 614 ms. Sono misure su `localhost`, ordini di grandezza e non valori per i visitatori. In tabella le mediane delle 4 pagine, nell'ordine sopra.

| Condizione | GA parte (mediane per pagina) | GA parte, min–max | GA meno primo paint, min–max |
|---|---|---|---|
| Nessuna limitazione | 136 / 127 / 113 / 213 ms | 64–244 ms | da −51 a +119 ms (10 su 38 prima del primo paint) |
| CPU 4× | 614 / 354 / 330 / 1296 ms | 256–1824 ms | da −5 a +1616 ms |
| CPU 4× e rete lenta (latenza 150 ms, 1,6 Mbit/s) | 1287 / 1186 / 1137 / 1551 ms | 1094–1714 ms | da +2 a +626 ms |
| Senza `requestIdleCallback` (`setTimeout` a 1800 ms) | 1817 / 1814 / 1815 / 1818 ms | 1812–1831 ms | da +1631 a +1745 ms |

Letture: il timeout massimo di `requestIdleCallback` è 3000 ms (dal codice); nella pratica GA parte tra 0,1 e 1,8 s. Nel ramo di riserva senza `requestIdleCallback` (`setTimeout` a 1800 ms; qui simulato togliendo la funzione in Chromium, non provato su un browser reale che non la offre) parte sempre a circa 1,8 s. Il listener dei clic parte attorno a `DOMContentLoaded`: con CPU 4× e rete lenta questo avviene 300–750 ms dopo il primo paint, e in quel tratto i clic non sono né contati né accodati. Il tratto fra l'avvio di GA e il download di `gtag.js` non è misurabile qui (host bloccato).

### Build e comandi di verifica finale

Comando: `npm run check && npm run build && npm run audit:report`, tutto con codice 0.

- `npm run check`: `validate:content` passato; `validate:v2` 252 lezioni, 0 errori, 0 avvisi; `astro check` 250 file, 0 errori, 0 avvisi, 22 hint; `vitest` 37 file, 1538 test passati.
- `npm run build`: exit 0. `Site quality audit passed: 555 HTML files, 840 local assets checked.` `max initial CSS/JS 214 KB (clickhouse/health-check/index.html)`. `check:i18n-seo` OK (532 pagine, 487 indicizzabili, 487 URL in sitemap). `check:content-seo` OK.
- `npm run audit:report`: exit 0; `errors: 0`, `to_review: 4`, `landing_inbound_contextual: 22`, `lessons_with_block: 22`. Baseline e dopo: `CURRENT_STATE.md`.

## Screenshot

`docs/clickhouse-growth/qa/`, `deviceScaleFactor: 2`, finestra 1440×900 e 390×844, movimento ridotto attivo, consenso «rifiutato» per non mostrare il banner dei cookie. Catture della finestra o di un elemento, non pagine intere; i PNG sono ridotti a tavolozza di 256 colori per pesare poco, quindi non sono identici pixel per pixel al rendering.

| File | Cattura | Byte |
|---|---|---:|
| `home-hero-1440.png` | finestra, prima schermata della home | 282.855 |
| `home-hero-390.png` | finestra, prima schermata della home | 105.755 |
| `home-aziende-1440.png` | elemento `#aziende` (più basso della finestra) | 72.270 |
| `home-aziende-390.png` | elemento `#aziende` (1379 px, più alto della finestra), barra superiore fissa nascosta | 75.366 |
| `lezione-blocco-1440.png` | finestra, `/course/real-time-analytics/dashboards/` con il blocco al centro | 139.703 |
| `lezione-blocco-390.png` | finestra, stessa pagina, pulsante fisso del menu del corso nascosto | 36.462 |
| `landing-1440.png` | finestra, `/consulenza/clickhouse/` | 176.710 |
| `landing-390.png` | finestra, `/consulenza/clickhouse/` | 98.870 |
| Totale | | 987.991 |

Controlli fissi che si sovrappongono alle catture. Il sito ha due controlli a posizione fissa che non fanno parte di questa fetta: la barra superiore (`Navbar.tsx`, 65 px di altezza a 390 px) e, nelle lezioni a 390 px, il pulsante del menu del corso (`#mobile-menu-btn`, in alto a sinistra sotto la barra). In una cattura della finestra restano dove sono e possono coprire un po' di contenuto, come per chi legge; in una cattura di un elemento più alto della finestra compaiono invece a metà immagine, perché la cattura è composta oltre la finestra. Questo ha interessato due catture:

- `home-aziende-390.png`: la barra fissa si sovrapponeva a metà immagine, sopra la prima card, perché l'elemento (1379 px) è più alto della finestra. È un artefatto della cattura, non un difetto del prodotto. Il PNG committato è stato rifatto con la barra nascosta (`visibility: hidden` iniettato nella pagina durante la cattura): ora l'intera sezione si legge.
- `lezione-blocco-390.png`: il pulsante fisso del menu del corso si sovrapponeva all'angolo in alto a sinistra della prima scheda «Articolo». Il PNG committato è stato rifatto con quel pulsante nascosto. La barra superiore resta in cima alla finestra, come in un uso reale; la scheda «Articolo» sotto la barra appartiene alla sezione precedente («Approfondisci sul blog»), il blocco «Per le aziende» è interamente visibile.

Gli altri sei PNG sono stati riguardati uno a uno: sono catture della finestra a scorrimento zero o con il blocco al centro (nessun controllo fisso copre contenuto oltre alla barra in cima) oppure di un elemento che sta nella finestra (`home-aziende-1440.png`). La barra in cima alle catture di finestra è la barra vera del sito.

## Osservazioni (non difetti, non corretti)

- A 640–1023 px la griglia dei servizi ha 2 colonne e la quinta card resta sola nell'ultima riga, a sinistra. Da 1024 px sono 5 colonne.
- A 390 px la data nelle credenziali va a capo dopo «(7» («… Developer (7 / novembre 2026) certificato PDF», visibile in `home-hero-390.png`). Un'etichetta con spazi non separabili lo eviterebbe, ma i test di guardia cercano l'etichetta esatta con spazi normali.
- A 390 px la prima riga dell'`<h1>` («Data Engineering,») riempie la scatola quasi per intero (testo da 25 a 365 px su una scatola da 24 a 366): non taglia, ma non ha margine.
- Il blocco delle lezioni eredita la sillabazione automatica del corso: «Otti-mizzazione», «ri-ghe» a 390 px.
- Nelle lezioni a 390 px il pulsante fisso del menu del corso (`#mobile-menu-btn`, preesistente) resta sopra il contenuto che scorre sotto la barra e può coprire l'angolo di una scheda, come quella «Articolo». Non è del blocco commerciale e non è stato toccato.
- Fuori da questa fetta: `rows_read` (registro `src/lib/clickhouse-hub.ts:134` e `src/pages/consulenza/clickhouse.astro:66`) e `read_rows` (pagina Ottimizzazione e card della home, nome reale della colonna di `system.query_log`) sono incoerenti.

## Non verificato

- **Accessibilità con strumenti automatici**: nessun audit axe o Lighthouse. Fatti solo i controlli sopra (un `<h1>`, nome accessibile dell'`<h1>`, tocco, focus, contrasto, testo dei link).
- **Screen reader**: nessuna prova con VoiceOver, NVDA o TalkBack; solo l'albero di accessibilità dell'`<h1>`.
- **Core Web Vitals reali** (LCP, INP, CLS, CrUX, PageSpeed): non misurati. Il budget di JS iniziale per rotta è rispettato (gate `audit:site`), ma non è una misura dell'esperienza reale.
- **Consegna reale degli eventi a GA4**: gli host Google non sono raggiungibili da qui. Non verificati il download di `gtag.js`, l'arrivo degli eventi in DebugView o nei report, l'invio con `transport_type: 'beacon'`, i parametri come dimensioni personalizzate. Va fatto in DebugView sull'anteprima di Cloudflare (`ANALYTICS_PLAN.md`).
- **Browser diversi da Chromium 158**: Safari e iOS (WebKit), Firefox, Edge. Il ramo senza `requestIdleCallback` è simulato togliendo la funzione in Chromium.
- **Dispositivi reali e touch**: solo finestre ridimensionate di Chromium desktop, nessun profilo telefono (niente area sicura, tastiera virtuale, zoom del testo).
- **Rete reale**: la rete lenta è simulata dal protocollo di Chromium su `localhost`.
- **Apertura del client di posta** dal form: non osservabile nel container; si è controllato solo l'evento prima del passaggio a `mailto:`.
- **Il resto del sito**: oltre alle pagine citate sopra (le 5 del controllo di layout, le 22 lezioni mappate e le 8 destinazioni dei link) nessuna pagina è stata aperta nel browser; per le altre valgono i gate di build e il report di audit.

## Aggiornamento dopo il merge

Dopo il merge della PR della fetta 1 (15 dicembre 2026) il revisore automatico della PR ha segnalato sei punti; sono stati verificati nel codice uno per uno. Il registro è nel `CHANGELOG.md` (voce «Correzioni dopo il merge»). Questa sezione descrive solo ciò che è stato provato e come.

| Controllo | Comando o prova | Esito |
|---|---|---|
| Cinque link `BOOKING_URL` (i quattro cambiati più `contact.astro`) si aprono in una scheda nuova, con `rel` sicuro; nessun indirizzo del calendario scritto a mano fuori da `src/consts.ts` | `npx vitest run tests/booking-links.test.ts` (legge ogni `<a>` che nomina `BOOKING_URL` in `src/`) | passato |
| Coda e consenso revocato (nessun invio dopo la revoca, nessuna coda con `localStorage` ancora «granted», `beacon` conservato nella coda) | `npx vitest run tests/tracking.test.ts` | passato |
| Gestione della revoca in `GoogleAnalytics.astro` e `head-tags.mjs` | `npx vitest run tests/tracking-wiring.test.ts` (verifica del testo sorgente, non del comportamento nel browser) | passato |
| Nota del form tagliata a metà di un'emoji | `npx vitest run tests/shorten-note.test.ts`; con il vecchio `slice` per unità UTF-16 `encodeURIComponent` lanciava `URIError` con un numero dispari di caratteri semplici dopo le emoji (provato con uno script) | passato |

Prova nel browser sul build di produzione del branch di questa correzione, a un passo dal commit finale (dopo la prova si è aggiunta solo una guardia a `shortenNoteToFit` per un passo nullo, che il form non usa, più test e documenti) (Chromium, script fuori dal repo `qa-followup.js`, consenso simulato in `localStorage`, rete verso Google e verso `tidycal.com` bloccata o simulata): 12 controlli su 12 passati, su `/consulenza/clickhouse/`.

| Prova | Esito |
|---|---|
| Tutti e tre i link di prenotazione della landing hanno `target="_blank"` e `rel="noopener"`; il clic apre una scheda nuova, la landing resta sulla stessa URL e produce 1 `booking_clicked` (`location: landing`, `transport_type: beacon`) | passato |
| Dopo `ginnytech:analytics-consent-denied` un clic su prenotazione non aggiunge eventi; dopo `ginnytech:analytics-consent-granted` torna 1 evento | passato |
| Senza `requestIdleCallback` (GA parte dopo 1800 ms), clic prima dell'avvio: coda con 1 `booking_clicked` che ha già `transport_type: beacon`; dopo l'avvio di GA la coda è svuotata e l'evento nel `dataLayer` lo ha | passato |
| Come sopra, ma consenso negato prima dell'avvio: nessuna richiesta a `gtag.js`, GA non si carica, coda vuota, nessun evento | passato |
| Invio del form con una nota di 400 emoji più un carattere semplice (caso che con il vecchio taglio lanciava `URIError` nel test): nessun errore di pagina, 1 `email_prepared` con `location: form` | passato |

Non verificato: la consegna a GA4 (host Google non raggiungibili), altri browser oltre Chromium, l'apertura del client di posta dal form (la prova controlla l'assenza di errori, non il `mailto:`) e il comportamento con la scheda di origine in secondo piano o chiusa subito (in Chromium sotto Playwright le schede risultano visibili; timer rallentati e sospensione sui telefoni non osservati).
