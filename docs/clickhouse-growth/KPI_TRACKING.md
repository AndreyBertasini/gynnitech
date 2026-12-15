# Misurazione e KPI

**Accessi mancanti**: Google Search Console, Bing Webmaster Tools, GA4 (esiste l'ID `G-NXL5WZC0SR` nel codice, dati non consultabili da qui). Senza questi non si calcola alcuna baseline: nessun numero è inventato.

## Setup (a cura del titolare, 1 ora)
1. Verificare `ginnytech.it` in Search Console (proprietà di dominio) e in Bing Webmaster Tools; inviare `https://ginnytech.it/sitemap-index.xml`.
2. In Search Console creare un filtro regex sulle pagine: `/(consulenza/clickhouse|clickhouse/|blog/(cose-clickhouse|clickhouse-|mergetree|order-by|ottimizzare-query|errori-comuni-impl|migrare-da|implementare-clickhouse|materialized-views-clickhouse))`.
3. Esportare la baseline il giorno del deploy (ultimi 16 mesi disponibili).
4. In GA4 marcare come evento chiave il click su prenotazione TidyCal e su `mailto:` (eventi `click` in uscita); rispettare il consenso cookie già presente nel sito.

## Metriche
| Metrica | Fonte | Frequenza |
|---|---|---|
| Impression, click, CTR, posizione media (query e pagine ClickHouse) | Search Console | settimanale |
| Pagine indicizzate (cluster ClickHouse: 21 URL attese) | Search Console → Indicizzazione | settimanale |
| Query di marca («ginnytech», «andrii dyshkantiuk») | Search Console | mensile |
| Sessioni organiche sulle pagine ClickHouse | GA4 | mensile |
| Conversioni: click prenotazione, click email | GA4 | mensile |
| Lead qualificati (richieste con volume e problema dichiarati) | casella `info@` / TidyCal | per lead |
| Backlink da domini autorevoli | Search Console → Link | mensile |
| Citazioni AI | test manuale di 10 domande fisse su ChatGPT, Gemini, Claude, Perplexity (registro: data, motore, citato sì/no, URL) | mensile |

## Cadenza
| Orizzonte | Domanda |
|---|---|
| 30 giorni | Le pagine sono indicizzate? Quali query compaiono? Ci sono errori di copertura? |
| 60 giorni | Prime posizioni sulle query di marca e di coda lunga? CTR di title/description da ottimizzare? |
| 90 giorni | Traffico organico verso `/consulenza/clickhouse/` e primi contatti; quali articoli portano lead? |
| 180 giorni | Backlink acquisiti, citazioni AI, lead qualificati per mese: decidere cosa raddoppiare. |

Obiettivi numerici vanno fissati solo dopo la baseline a 30 giorni.
