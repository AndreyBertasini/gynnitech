# Test report

Ambiente: container Linux, Node del repository, Chromium/Playwright preinstallato, chDB 4.5.1 (ClickHouse 26.11.1.1).

| Verifica | Comando / metodo | Esito |
|---|---|---|
| Test unitari | `npx vitest run` | 32 file, 1357 test: tutti passati (inclusi 11 nuovi: health check e modello costi) |
| Build + gate | `npm run build` (astro build, rendered-code, redirect, pagefind, `audit:site`, `check:i18n-seo`, `check:content-seo`) | exit 0; 487 URL indicizzabili in sitemap |
| Validazione contenuti | `npm run validate:content`, `npm run check:mdx` | passati |
| SQL degli articoli | `docs/lezioni/strumenti/run-clickhouse-sql.py` per ogni articolo | tutti i blocchi sql eseguiti senza errore (blocchi non eseguibili in chDB dichiarati nel testo) |
| Script health check | eseguito su chDB (query 1-3) | funzionanti; la query 4 richiede `system.query_log`, assente in chDB: **non eseguita** |
| Benchmark | `benchmarks/clickhouse-orderby/run.py 10000000` | eseguito, risultati in `risultati.json` |
| Browser desktop 1280 e mobile 390 | Playwright sulle 5 pagine principali | nessun overflow orizzontale, nessun errore in console; health check e calcolatore interattivi (8 anomalie sull'esempio, tabella costi renderizzata) |
| Link interni | gate `audit:site` | nessun link rotto sulle pagine buildate |

## Non verificato
- Core Web Vitals reali, indicizzazione effettiva, posizioni, rich results (Rich Results Test non raggiungibile): il JSON-LD è sintatticamente valido (parsato dal gate) ma l'idoneità ai rich result non è confermata. `FAQPage` e `Service` non garantiscono rich result: Google ha limitato i FAQ rich result a pochi siti autorevoli.
- URL di documentazione esterna (clickhouse.com, postgresql.org): non raggiungibili dall'ambiente.
- Query 4 dello script health check contro un server con `query_log` reale.
- Accessibilità: verifica manuale di struttura e contrasto, nessun audit automatico (axe) eseguito.
