# Roadmap 180 giorni

Le azioni esterne (contatti, iscrizioni, pubblicazioni, acquisti) **non sono state eseguite** e richiedono l'approvazione del titolare.

## Giorni 0–30 — Fondamenta
- Merge della PR e deploy (approvazione del titolare). Verifica manuale di `/consulenza/clickhouse/` in produzione.
- Verifica proprietà in Search Console e Bing; invio sitemap; baseline (`KPI_TRACKING.md`).
- Richiedere l'indicizzazione dei 21 URL nuovi dall'Ispezione URL.
- Se esiste un badge Credly pubblico: sostituire l'URL del certificato in `src/consts.ts` e aggiungere il badge alla landing.
- Rivedere i testi della landing con dati reali: lingue di lavoro, modalità di contratto, eventuale prezzo di partenza (decisione del titolare).

## Giorni 31–90 — Autorevolezza e contenuti
- **Directory partner ClickHouse**: verificare i requisiti sul sito ufficiale e candidarsi solo se soddisfatti; non dichiarare la partnership prima dell'approvazione.
- GitHub: pubblicare i benchmark e gli script health check come repository dedicato con README in inglese (backlink naturale e riuso).
- LinkedIn: un post per articolo con il risultato misurato, non il link nudo.
- Scrivere gli articoli del backlog (`CONTENT_PLAN.md`) uno ogni due settimane, prima Kafka e dbt (hanno già lezioni da collegare).
- Community ClickHouse (Slack, GitHub Discussions): rispondere a domande tecniche, senza promozione.

## Giorni 91–180 — Leva esterna
- Meetup e conferenze Data Engineering italiani: proposta di talk su «ORDER BY e rows_read» con il benchmark come materiale.
- Webinar e guest post tecnici su siti di terzi (da proporre; non pubblicare senza accordo).
- Un caso studio **solo** con cliente consenziente e dati approvati; poi `/clickhouse/casi-studio/`.
- Valutare la versione inglese della landing (revisione umana richiesta dai gate) se arrivano lead non italiani.
- Rivedere pagine e articoli alla luce di query reali: ottimizzare title/description con CTR basso, fondere o spostare le pagine che cannibalizzano.

## Rischi
Autorità di dominio bassa e concorrenza di directory/marketplace: il tempo di risposta dei motori è di mesi. La crescita dipende da backlink e menzioni, non solo dall'on-page. Nessuna garanzia di posizionamento.
