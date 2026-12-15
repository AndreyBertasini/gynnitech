# Strategia GEO / AEO

## Implementato
- **Risposta diretta in apertura** di ogni pagina e articolo (definizione o verdetto nelle prime righe, callout «In breve» sulla landing).
- **HTML statico** senza interazioni obbligatorie: FAQ visibili come testo (non accordion), tabelle in HTML, nessun contenuto solo-JS (gli strumenti sono opzionali, il testo esplicativo è statico).
- **JSON-LD** coerente con il visibile: `WebPage`, `BreadcrumbList`, `Service` (provider = `@id` Person e Organization esistenti, `areaServed` Italia), `FAQPage` (generata dalla stessa lista delle FAQ mostrate), `Article` per gli articoli. `@id` stabili: `/about#andrii-dyshkantiuk` (Person), `/#ginnytech` (Organization), `<url>#webpage|#breadcrumb|#service|#faq`.
- **Identità coerente**: stessa formula (Andrii Dyshkantiuk, Analytics Engineer, ClickHouse Certified Developer, GinnyTech) in landing, scheda autore, `/about/`, `llms.txt`. `sameAs` solo LinkedIn e GitHub ufficiali.
- **Evidenze**: esempi SQL eseguiti su ClickHouse (chDB, ClickHouse 26.11.1.1) con numeri riportati dall'esecuzione; benchmark riproducibile con codice nel repository.
- **llms.txt** aggiornato (sperimentale: non è uno standard ufficiale e non garantisce visibilità; è un aiuto di discovery a costo zero).

## Crawler: classificazione (verificare sempre la documentazione del fornitore)
| Funzione | User-agent | Stato in `robots.txt` |
|---|---|---|
| Ricerca / citazione | OAI-SearchBot, PerplexityBot, Claude-SearchBot, Bingbot, Googlebot | consentiti |
| Richieste avviate dall'utente | ChatGPT-User, Claude-User, Perplexity-User | consentiti |
| Addestramento | GPTBot, ClaudeBot, anthropic-ai, Google-Extended, Applebot-Extended, CCBot, Meta-ExternalAgent, Bytespider | consentiti (policy preesistente) |

Decisione che spetta al titolare: se non si vuole contribuire all'addestramento, si può disattivare solo l'ultimo gruppo senza perdere le citazioni nelle risposte. Il comportamento effettivo dei bot non è stato testato (nessun accesso ai log); i nomi degli user-agent vanno riverificati nelle documentazioni ufficiali perché cambiano.

## Non fatto, volutamente
Testo nascosto, istruzioni ai modelli, cloaking, schema non visibile nella pagina, recensioni o rating inventati.

## Misura delle citazioni AI
Manuale e mensile: 10 domande fisse su ChatGPT, Gemini, Claude, Perplexity; registrare se GinnyTech è citato e con quale URL (tabella in `KPI_TRACKING.md`). Non esiste un'API affidabile gratuita: non si inventano metriche.
