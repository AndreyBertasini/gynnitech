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
