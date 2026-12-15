# Piano di implementazione (backlog prioritizzato e stato)

| Pri | Attività | Stato |
|---|---|---|
| P0 | Audit e riproduzione del 301 su `/consulenza/clickhouse/` e `/en/...` | fatto |
| P0 | Pagina reale su `/consulenza/clickhouse/`; redirect EN → IT in un hop | fatto |
| P0 | Sitemap, canonical, nessun hreflang finto; gate `check:i18n-seo` verde | fatto |
| P1 | Landing con E-E-A-T, servizi, processo, FAQ, CTA, form senza backend | fatto |
| P1 | JSON-LD con `@id` stabili | fatto |
| P1 | Navbar/Footer/About collegati | fatto |
| P1 | `robots.txt` con distinzione bot di ricerca/addestramento, `llms.txt` | fatto |
| P2 | 5 pagine servizio, hub, FAQ | fatto |
| P2 | 10 articoli tecnici | fatto |
| P2 | Benchmark riproducibile (codice + risultati misurati) | fatto |
| P3 | Health check (script SQL + analisi nel browser + test) | fatto |
| P3 | Calcolatore costi (modello puro + test) | fatto |
| P3 | Backlog articoli (BigQuery/Snowflake/Databricks, Kafka, dbt, Python, gaming, e-commerce) | da fare |
| P3 | Pagina «casi studio» | bloccata: serve un caso reale autorizzato |
| — | Registrazione Search Console/Bing, annotazioni, baseline | richiede accessi del titolare |

## Coordinamento
Dipendenze: registro pagine (`src/lib/clickhouse-hub.ts`) → layout → pagine → sitemap. Articoli scritti in parallelo su file distinti; integrazione, build e gate da un unico punto.

## Decisioni
- Nessuna pagina EN: la clientela target è italiana; una traduzione non rivista non è consentita dai gate del repository.
- Form senza backend (`mailto:` compilato): il sito è statico e non conserva dati personali; riduce il rischio GDPR.
- Nessun prezzo pubblicato: non confermato dal titolare.
- Una sola entità Person su `/about/`.
