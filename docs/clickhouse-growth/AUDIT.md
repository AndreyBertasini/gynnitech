# Audit iniziale — GinnyTech e ClickHouse (15 dicembre 2026)

Metodo: lettura del repository, richieste HTTP al sito pubblico (`curl`), build locale con i gate SEO del repository, due ricerche web.
Non erano disponibili: Google Search Console, Bing Webmaster Tools, Analytics, PageSpeed/CrUX (host non raggiungibile dall'ambiente). Dove manca il dato, è scritto.

## Stack
Astro 7 + Starlight, contenuti MDX in content collections, deploy statico su Cloudflare Pages (`wrangler.toml`), redirect in `public/_redirects`, sitemap generate dalle collection (`src/lib/sitemap-entries.ts`), gate di build `check:i18n-seo` e `check:content-seo`.

## Problemi riprodotti sul sito pubblico

| # | Rilievo | Evidenza | Priorità | Esito |
|---|---|---|---|---|
| 1 | `/consulenza/clickhouse/` risponde 301 verso la home | `curl -I https://ginnytech.it/consulenza/clickhouse/` → `301 https://ginnytech.it/` | P0 | Risolto: pagina reale (landing) |
| 2 | `/en/consulenza/clickhouse/` risponde 301 verso la home | stesso test su `/en/...` | P0 | Risolto: 301 verso la pagina italiana in un solo hop. Non esiste una versione EN: nessun hreflang dichiarato (il gate i18n lo richiede solo per coppie reali) |
| 3 | Nessuna pagina commerciale ClickHouse indicizzabile | le pagine di consulenza erano state rimosse dall'utente (revert della precedente landing, PR #7) con redirect alla home | P0/P1 | Risolto: landing, 5 pagine servizio, FAQ |
| 4 | Nessun contenuto "consulenza" nei link interni | Navbar e Footer senza voce ClickHouse | P1 | Risolto |
| 5 | Articoli ClickHouse specifici assenti dal blog | solo lezioni del corso; nessun articolo su ClickHouse vs PostgreSQL, migrazione, MergeTree, ORDER BY | P2 | Risolto: 10 articoli verificati |
| 6 | Crawler AI: nessuna distinzione ricerca/addestramento in `robots.txt` | `robots.txt` consentiva solo bot di training; mancavano OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, Perplexity-User | P1 | Risolto (policy invariata: tutti consentiti) |

## Cosa risulta corretto
- Home: `lang="it"`, canonical self, robots `index, follow`, title e description presenti.
- `robots.txt` risponde 200 e dichiara la sitemap; `sitemap-index.xml` e `llms.txt` rispondono 200.
- Il build verifica canonical self, hreflang reciproci, presenza nelle sitemap e BreadcrumbList sulle pagine indicizzabili.

## Presenza attuale nelle ricerche
Due ricerche web (15 dicembre 2026): «consulente ClickHouse Italia consulenza ClickHouse» e «ClickHouse Certified Developer Italia ginnytech». GinnyTech non compare in nessuno dei due risultati. Compaiono: elenco partner ClickHouse, G2 (servizi di implementazione), profili Fiverr, Acosom, BigData Boutique, OVHcloud. Una ricerca su due query non è una baseline: la baseline vera si costruisce con Search Console (vedi `KPI_TRACKING.md`).

## Non verificabile qui
Core Web Vitals reali (CrUX), indicizzazione effettiva (Search Console), posizioni delle keyword, backlink. Il repository ha budget di peso per rotta (`audit:site`) che il build ha rispettato.
