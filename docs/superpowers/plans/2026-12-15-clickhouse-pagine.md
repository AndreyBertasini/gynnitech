# Design delle pagine ClickHouse: piano

> Esecuzione nativa in sessione, su richiesta dell'utente ("realizza e pubblica"). Spec: `docs/superpowers/specs/2026-12-15-clickhouse-pagine-design.md`.

**Goal:** stessa famiglia grafica dell'hub su tutte le pagine del polo, con un elemento visivo proprio per pagina.
**Architecture:** CSS condiviso `src/styles/clickhouse.css`, componente `ChHero`, helper `chCrumbs`; `ChLayout` in modalità `bare` per tutte le pagine.
**Tech Stack:** Astro 5, CSS, script inline TypeScript. Nessuna nuova dipendenza.

## Vincoli globali
Title, description, H1, JSON-LD, canonical e testi invariati. Nessun numero, prezzo o promessa nuovi. `aria-pressed`, focus visibile, `prefers-reduced-motion`, contenuto leggibile senza JS.

## Review Focus
- Senza JS ogni pagina mostra tutti i contenuti (filtri e selettori non nascondono testo).
- Mobile 390 px senza overflow orizzontale.
- Gli strumenti (health check, costi) funzionano come prima: `npm test` e prova nel browser.
- Il JSON-LD delle pagine non cambia (confronto prima/dopo del build).

## Task
1. Infrastruttura: estrarre il CSS dell'hub, `ChHero`, `chCrumbs`; verifica build e hub invariato.
2. Pagine di servizio: implementazione, migrazione, ottimizzazione, cloud, formazione, ognuna con il suo elemento.
3. Landing, FAQ e strumenti con `ChHero` e contenuto nel nuovo stile.
4. Verifica: `npm run check`, `npm run build`, confronto JSON-LD, Playwright 1280/390, PR, merge.
