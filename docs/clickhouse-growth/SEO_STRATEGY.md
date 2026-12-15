# Strategia SEO — ClickHouse in Italia

## Principio
Un'entità (Andrii Dyshkantiuk → GinnyTech → ClickHouse Certified Developer) e un solo polo tematico con intenti separati, senza pagine doorway.

## Architettura delle URL
| URL | Intento | Stato |
|---|---|---|
| `/consulenza/clickhouse/` | Commerciale principale | creata |
| `/clickhouse/` | Hub: servizi, strumenti, guide | creata |
| `/clickhouse/implementazione/`, `/migrazione/`, `/ottimizzazione/`, `/cloud/`, `/formazione/` | Commerciale per servizio | create |
| `/clickhouse/health-check/`, `/costi/`, `/benchmark/` | Strumenti e prove (link-worthy) | create |
| `/clickhouse/faq/` | Informativo, FAQPage | creata |
| `/blog/<slug>/` (10 articoli) | Informativo e comparativo | creati |
| `/clickhouse/casi-studio/` | — | **non creata**: non esistono casi di cliente pubblicabili e non vanno inventati |
| `/clickhouse/guide/` | — | assorbita dall'hub (elenco ordinato degli articoli) per evitare una pagina duplicata |
| Pagina personale | — | **non duplicata**: l'entità Person vive su `/about/` (`@id` stabile); la pagina è stata rafforzata con il link alla consulenza. Una seconda pagina Person dividerebbe il segnale |

Redirect: `/consulting*` e `/en/consulenza/clickhouse*` → `/consulenza/clickhouse/` (301, un hop). Nessuna URL già indicizzata è stata cambiata.

## Regole on-page
Title ≤ 60 caratteri univoci, description univoche, un solo H1, canonical self, breadcrumb visibile e in JSON-LD, data di aggiornamento visibile, scheda autore con certificato e profili, CTA coerente con l'intento, link interni verso corso, articoli, strumenti.

## Cosa non si fa
Keyword stuffing, pagine per città senza sede, testimonianze o clienti inventati, prezzi non confermati, promesse di posizionamento.

## Misura
Vedi `KPI_TRACKING.md`: nessun obiettivo numerico di ranking senza baseline da Search Console.
