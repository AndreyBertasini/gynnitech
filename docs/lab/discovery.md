# Discovery (2026-12-30)

## Repository
- Astro 7 + Starlight, deploy Cloudflare Pages da `main` (il merge pubblica il sito).
- Contenuti: corso (`src/content/corso`, 21 moduli, incluso kafka-streaming), blog IT/EN, glossario, pagine ClickHouse e consulenza.
- Già presenti: benchmark chDB (`benchmarks/clickhouse-orderby`), librerie per calcolatore costi, health check e benchmark ClickHouse (`src/lib/clickhouse-*.ts`).
- Gate: `npm run check`, `npm run build` (SEO, i18n, codice renderizzato).

## Contenuti vicini (rischio cannibalizzazione)
Modulo corso Kafka (fondamenti, operations) e lezioni real-time analytics. L'articolo 06 non li ripete: misura i guasti di consistenza e rimanda al corso per le basi.

## Ambiente disponibile
4 vCPU, 15 GiB RAM, Docker, immagini ClickHouse 25.8 e Kafka 4.1.0, Python 3.13.

## Non disponibile
| Manca | Blocca |
|---|---|
| Credenziale Claude API dedicata | esecuzione del benchmark 05, parte LLM di 04 |
| Account Databricks, Snowflake, BigQuery con budget | benchmark dell'articolo 02 (resta possibile un modello su listini) |
| Oracle | esecuzione della migrazione dell'articolo 08 |
| Cluster multi-nodo | qualsiasi affermazione misurata di scalabilità orizzontale |
