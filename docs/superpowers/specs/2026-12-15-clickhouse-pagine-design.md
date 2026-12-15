# Design delle pagine del polo ClickHouse

## Intento
L'hub `/clickhouse/` ha un design curato (PR #11). Le altre pagine del polo hanno ancora la cornice a colonna con tabella. Obiettivo: stessa famiglia grafica dell'hub, con un elemento visivo proprio per pagina che spiega il servizio. Serve a farsi riconoscere e a dare fiducia a chi arriva dai motori di ricerca.

## Obiettivi / non obiettivi / anti-obiettivi
- Obiettivi: riconoscibilità, comprensione rapida del servizio, uso da mobile.
- Non obiettivi: nuovi contenuti, nuove pagine, cambi di URL, prezzi, casi studio.
- Anti-obiettivi: perdere SEO (title, description, H1, JSON-LD, canonical invariati), testo importante nascosto dietro interazioni, numeri o promesse inventati, 10 pagine che sembrano siti diversi.

## Approcci considerati
1. Stessa famiglia, un'immagine per pagina (scelto dall'utente).
2. Design del tutto distinto per pagina: scartato, polo incoerente e manutenzione più alta.

## Design
Base condivisa, estratta dall'hub: `src/styles/clickhouse.css` (token `chx-*`), componenti `ChHero` (breadcrumb, eyebrow, H1, lede, CTA, autore/data) e `ChSection`. `ChLayout` in modalità `bare` per tutte le pagine; CTA, scheda autore e link correlati restano.

Elemento proprio di ogni pagina, costruito solo con contenuti già presenti:
| Pagina | Elemento |
|---|---|
| Implementazione | Percorso PoC → Pilota → Produzione con i criteri di uscita come "cancelli" |
| Migrazione | Flusso PostgreSQL → ClickHouse con corsia di riconciliazione, cutover e rollback; rischi come schede |
| Ottimizzazione | Le 4 misure di partenza come pannelli + scala delle leve per impatto (ordine qualitativo, nessun numero) |
| Cloud o self-hosted | Selettore di 3 vincoli che mostra da che parte pende la scelta, con tabella completa sotto. Indicazione, non verdetto; nessun prezzo |
| Formazione | Percorso gratuito + mappa dei 4 moduli filtrabile per ruolo (analisti, data engineer, platform) |
| Landing consulenza | Hero e sezioni nel nuovo stile, stesso testo |
| FAQ | Accordion `<details>`, indice per argomento |
| Strumenti (health check, costi, benchmark) | Nuova cornice e pannelli; logica e risultati invariati |

## Vincoli
Astro 5, nessuna nuova dipendenza, CSS in file condiviso. Accessibilità: pulsanti con `aria-pressed`, focus visibile, `prefers-reduced-motion`, contenuto leggibile senza JavaScript. `npm run check` e `npm run build` verdi, controllo Playwright a 1280 e 390 px senza overflow né errori in console.

## Consegna
Una PR basata sul branch dell'hub (dipende dalla PR #11), un commit per gruppo di pagine. Nessun merge senza ok esplicito.

## Scelte mie (da correggere)
- Includere nel lavoro anche landing, FAQ e strumenti, non solo le 5 pagine di servizio.
- Il selettore del cloud usa solo i criteri già scritti nella pagina.
- Il filtro per ruolo in formazione parte con tutti i moduli visibili.
