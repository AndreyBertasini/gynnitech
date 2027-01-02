/**
 * Registro delle pagine del polo ClickHouse (consulenza, servizi, strumenti, FAQ).
 * Una sola sorgente per: titoli, descrizioni, breadcrumb, navigazione interna, sitemap e FAQ
 * (le FAQ visibili e il JSON-LD FAQPage sono generati dalla stessa lista, così non divergono).
 * Il contenuto delle pagine è in src/pages/clickhouse/*.astro e src/pages/consulenza/clickhouse.astro.
 */

export type ChFaq = { q: string; a: string };

export type ChPage = {
  /** Percorso canonico con slash finale. */
  path: string;
  /** File sorgente, per il lastmod della sitemap. */
  source: string;
  /** Etichetta breve per navigazione e breadcrumb. */
  label: string;
  /** Tag <title>, ≤ 60 caratteri. */
  title: string;
  description: string;
  h1: string;
  /** Data di ultimo aggiornamento dei contenuti (ISO). */
  dateModified: string;
  kind: 'landing' | 'hub' | 'service' | 'tool' | 'faq' | 'proof';
  faq?: ChFaq[];
};

export const CH_DATE_PUBLISHED = '2026-12-15';

export const CH_HUB_PATH = '/clickhouse/';
export const CH_LANDING_PATH = '/consulenza/clickhouse/';

const faqLanding: ChFaq[] = [
  {
    q: 'Chi è Andrii Dyshkantiuk?',
    a: 'Andrii Dyshkantiuk è un Analytics Engineer, ClickHouse Certified Developer (certificazione ottenuta il 7 novembre 2026) e fondatore di GinnyTech. Lavora su pipeline di eventi, data warehouse analitici e real-time analytics con ClickHouse, Kafka e dbt. Il certificato è pubblicato in PDF su questo sito.',
  },
  {
    q: 'Di cosa si occupa la consulenza ClickHouse di GinnyTech?',
    a: 'Di quattro cose: valutare se ClickHouse è adatto al tuo carico di lavoro, progettare e implementare lo schema (MergeTree, ORDER BY, materialized view), migrare dati e query da PostgreSQL o da un altro data warehouse, e ottimizzare un cluster già in produzione. Ogni incarico parte da un perimetro scritto prima di iniziare.',
  },
  {
    q: 'Lavori solo in Italia?',
    a: 'Il servizio è pensato per aziende italiane e si svolge da remoto, in italiano o in inglese. GinnyTech non dichiara sedi fisiche aperte al pubblico: gli incontri sono in videochiamata.',
  },
  {
    q: 'Quanto costa una consulenza ClickHouse?',
    a: 'Dipende dal perimetro: numero di tabelle, volume dei dati, presenza di una migrazione e tempi richiesti. Non esiste un listino pubblicato: dopo una prima call di 15 minuti ricevi una proposta scritta con ambito, deliverable e prezzo. La pagina Costi spiega da cosa dipende la spesa infrastrutturale, che è un\'altra voce.',
  },
  {
    q: 'Avete accesso ai nostri dati?',
    a: 'Di norma no. L\'analisi diagnostica usa un utente in sola lettura sulle tabelle system.* (metadati, parti, log delle query) e non legge le righe delle tabelle di business. Se serve lavorare su dati reali, si concorda caso per caso e per iscritto, nel rispetto del GDPR.',
  },
  {
    q: 'Posso fare solo un audit tecnico senza migrare nulla?',
    a: 'Sì. L\'health check è pensato proprio per chi ha già ClickHouse in produzione e vuole sapere dove perde spazio, memoria o tempo. Lo strumento gratuito di questo sito fa una prima diagnosi in locale; l\'audit professionale la approfondisce e la traduce in un piano di interventi.',
  },
];

const faqGeneral: ChFaq[] = [
  {
    q: 'Quando conviene usare ClickHouse?',
    a: 'Quando il carico è analitico: molti dati in append, query che aggregano milioni o miliardi di righe su poche colonne, latenza richiesta in secondi o sotto il secondo. Non conviene come database transazionale con aggiornamenti puntuali frequenti.',
  },
  {
    q: 'ClickHouse sostituisce PostgreSQL?',
    a: 'Quasi mai. Nelle architetture sane PostgreSQL resta il sistema transazionale e ClickHouse riceve una copia degli eventi per l\'analisi. Sostituirlo ha senso solo se il carico era già quasi tutto analitico.',
  },
  {
    q: 'ClickHouse Cloud o self-hosted?',
    a: 'Il managed riduce il lavoro operativo (aggiornamenti, backup, scalabilità); il self-hosted dà più controllo su hardware, rete e costo a regime ma richiede competenze interne. La scelta dipende da volumi, vincoli di residenza dei dati e dal team disponibile, non da una regola generale.',
  },
  {
    q: 'Quanto tempo richiede una migrazione da PostgreSQL?',
    a: 'Dipende dal numero di tabelle, dalla qualità dei dati e dal numero di query da riscrivere. Una prova di fattibilità su un caso d\'uso ristretto si misura in settimane; una migrazione completa con doppia scrittura e confronto dei risultati richiede più tempo. Una stima seria arriva solo dopo l\'analisi dello schema.',
  },
  {
    q: 'Posso verificare le competenze prima di incaricarvi?',
    a: 'Sì: il certificato ClickHouse Certified Developer è pubblico, gli articoli tecnici contengono SQL eseguibile e il corso GinnyTech è gratuito e consultabile. Gli strumenti gratuiti (health check, calcolatore costi, benchmark) mostrano metodo e limiti.',
  },
];

export const CH_PAGES: ChPage[] = [
  {
    path: CH_LANDING_PATH,
    source: 'src/pages/consulenza/clickhouse.astro',
    label: 'Consulenza ClickHouse',
    title: 'Consulenza ClickHouse in Italia | GinnyTech',
    description:
      'Consulenza ClickHouse in Italia da un ClickHouse Certified Developer: valutazione, implementazione, migrazione e ottimizzazione. Prima call di 15 minuti.',
    h1: 'Consulenza ClickHouse in Italia — ClickHouse Certified Developer',
    dateModified: '2027-01-02',
    kind: 'landing',
    faq: faqLanding,
  },
  {
    path: CH_HUB_PATH,
    source: 'src/pages/clickhouse/index.astro',
    label: 'ClickHouse',
    title: 'ClickHouse Data Engineering per aziende | GinnyTech',
    description:
      'Progetto e costruisco sistemi di real-time analytics su ClickHouse: ingestione, modello dati, migrazione da PostgreSQL e ottimizzazione. Strumenti gratuiti per il tuo cluster.',
    h1: 'ClickHouse Data Engineering',
    dateModified: '2027-01-02',
    kind: 'hub',
  },
  {
    path: '/clickhouse/implementazione/',
    source: 'src/pages/clickhouse/implementazione.astro',
    label: 'Implementazione',
    title: 'Implementazione ClickHouse in azienda | GinnyTech',
    description:
      'Come si implementa ClickHouse in azienda: scelta del caso d\'uso, modello dati MergeTree, ingestione, sicurezza e osservabilità. Percorso in tre fasi con criteri di uscita.',
    h1: 'Implementazione ClickHouse in azienda',
    dateModified: '2026-12-15',
    kind: 'service',
  },
  {
    path: '/clickhouse/migrazione/',
    source: 'src/pages/clickhouse/migrazione.astro',
    label: 'Migrazione',
    title: 'Migrazione a ClickHouse da PostgreSQL | GinnyTech',
    description:
      'Migrazione a ClickHouse da PostgreSQL o da un altro data warehouse: doppia scrittura, riconciliazione dei risultati, cutover e rollback. Metodo e deliverable.',
    h1: 'Migrazione a ClickHouse da PostgreSQL e altri data warehouse',
    dateModified: '2026-12-15',
    kind: 'service',
  },
  {
    path: '/clickhouse/ottimizzazione/',
    source: 'src/pages/clickhouse/ottimizzazione.astro',
    label: 'Ottimizzazione',
    title: 'Ottimizzazione performance ClickHouse | GinnyTech',
    description:
      'Performance tuning ClickHouse: ORDER BY, partizioni, tipi di dato, query lente e merge. Si parte da rows_read e system.parts, non dalle impressioni.',
    h1: 'Ottimizzazione delle performance ClickHouse',
    dateModified: '2026-12-15',
    kind: 'service',
  },
  {
    path: '/clickhouse/cloud/',
    source: 'src/pages/clickhouse/cloud.astro',
    label: 'ClickHouse Cloud',
    title: 'ClickHouse Cloud o self-hosted: come scegliere',
    description:
      'ClickHouse Cloud o self-hosted? Criteri di scelta su carichi, team, vincoli di residenza dei dati e costi, con una checklist per il confronto tra le due opzioni.',
    h1: 'ClickHouse Cloud o self-hosted: criteri di scelta',
    dateModified: '2026-12-15',
    kind: 'service',
  },
  {
    path: '/clickhouse/health-check/',
    source: 'src/pages/clickhouse/health-check.astro',
    label: 'Health check',
    title: 'ClickHouse Health Check gratuito (locale)',
    description:
      'Script SQL read-only e analisi nel browser per diagnosticare un cluster ClickHouse: parti, merge, compressione, query lente. Nessun dato lascia il tuo computer.',
    h1: 'Health check ClickHouse',
    dateModified: '2026-12-17',
    kind: 'tool',
  },
  {
    path: '/clickhouse/costi/',
    source: 'src/pages/clickhouse/costi.astro',
    label: 'Costi',
    title: 'Costi ClickHouse: calcolatore con ipotesi esplicite',
    description:
      'Calcolatore dei costi ClickHouse con ipotesi esplicite e intervalli di incertezza: volume, compressione, repliche, storage e calcolo, scenari cloud e self-hosted.',
    h1: 'Calcolatore dei costi ClickHouse',
    dateModified: '2027-01-02',
    kind: 'tool',
  },
  {
    path: '/clickhouse/benchmark/',
    source: 'src/pages/clickhouse/benchmark.astro',
    label: 'Benchmark',
    title: 'Benchmark ClickHouse riproducibili | GinnyTech',
    description:
      'Benchmark ClickHouse riproducibili: dati sintetici, SQL, versione e hardware dichiarati, risultati misurati. Cosa dimostra l\'ordinamento e cosa non dimostra.',
    h1: 'Benchmark ClickHouse',
    dateModified: '2026-12-17',
    kind: 'tool',
  },
  {
    path: '/clickhouse/progetti/',
    source: 'src/components/clickhouse/ProjectsPage.astro',
    label: 'Progetti dimostrativi',
    title: 'Progetti ClickHouse dimostrativi con misure | GinnyTech',
    description:
      'Tre progetti ClickHouse dall\'inizio alla fine: report lento su PostgreSQL, eventi Kafka che non tornano, dati GA4. Codice pubblico, misure e limiti.',
    h1: 'Progetti dimostrativi, con codice e misure',
    dateModified: '2027-01-02',
    kind: 'proof',
  },
  {
    path: '/clickhouse/esempio-audit/',
    source: 'src/components/clickhouse/AuditExamplePage.astro',
    label: 'Esempio di audit',
    title: 'Esempio di audit ClickHouse: problemi, prove, piano',
    description:
      'Un audit ClickHouse completo su un database di prova: sei problemi con le prove, ordine degli interventi, tempi prima e dopo. Così sai cosa ricevi.',
    h1: 'Esempio di audit ClickHouse',
    dateModified: '2027-01-02',
    kind: 'proof',
  },
  {
    path: '/clickhouse/errori/',
    source: 'src/lib/clickhouse-errors.ts',
    label: 'Errori ClickHouse',
    title: 'Errori ClickHouse: cause e soluzioni in italiano',
    description:
      'Too many parts, Memory limit exceeded, NOT_AN_AGGREGATE e altri nove errori di ClickHouse: messaggio, causa e soluzione, provati su un server vero.',
    h1: 'Errori ClickHouse: cause e soluzioni',
    dateModified: '2027-01-02',
    kind: 'proof',
  },
  {
    path: '/clickhouse/faq/',
    source: 'src/pages/clickhouse/faq.astro',
    label: 'FAQ',
    title: 'FAQ ClickHouse: costi, migrazione, Cloud | GinnyTech',
    description:
      'Risposte dirette alle domande più frequenti su ClickHouse: quando usarlo, confronto con PostgreSQL, Cloud o self-hosted, migrazione, costi e consulenza.',
    h1: 'ClickHouse: domande frequenti',
    dateModified: '2026-12-15',
    kind: 'faq',
    faq: faqGeneral,
  },
];

export const chPage = (path: string): ChPage => {
  const page = CH_PAGES.find((p) => p.path === path);
  if (!page) throw new Error(`[clickhouse-hub] pagina non registrata: ${path}`);
  return page;
};

/** Le chiavi sono gli slug italiani. Per gli URL inglesi usiamo la traduzione pubblicata. */
export const CH_GUIDE_GROUPS = [
  {
    it: 'Valutare ClickHouse', en: 'Decide if ClickHouse fits',
    posts: [
      { slug: 'cose-clickhouse-quando-usarlo', it: 'Quando usare ClickHouse', en: 'When to use ClickHouse' },
      { slug: 'clickhouse-vs-postgresql', it: 'ClickHouse o PostgreSQL per le analisi', en: 'ClickHouse vs PostgreSQL for analytics' },
      { slug: 'quando-non-usare-clickhouse', it: 'Quando ClickHouse non serve, con le misure', en: 'When you don’t need ClickHouse, measured' },
      { slug: 'clickhouse-vs-bigquery-costi', it: 'ClickHouse o BigQuery: i costi', en: 'ClickHouse vs BigQuery: cost' },
      { slug: 'clickhouse-vs-snowflake-costi', it: 'ClickHouse o Snowflake: i costi', en: 'ClickHouse vs Snowflake: cost' },
    ],
  },
  {
    it: 'Portare i report in produzione', en: 'Move reports into production',
    posts: [
      { slug: 'implementare-clickhouse-in-azienda', it: 'Implementare ClickHouse in azienda', en: 'Roll out ClickHouse at work' },
      { slug: 'migrare-da-postgresql-a-clickhouse', it: 'Migrare i dati da PostgreSQL', en: 'Migrate data from PostgreSQL' },
      { slug: 'dbt-clickhouse-modelli-incrementali', it: 'Usare dbt senza contare due volte', en: 'Use dbt without counting twice' },
      { slug: 'errori-comuni-implementazioni-clickhouse', it: 'Evitare gli errori più comuni', en: 'Avoid common implementation mistakes' },
    ],
  },
  {
    it: 'Ridurre i tempi di risposta', en: 'Speed up slow queries',
    posts: [
      { slug: 'report-lento-postgresql-clickhouse', it: 'Un report lento, quattro cure misurate', en: 'One slow report, four measured fixes' },
      { slug: 'ottimizzare-query-clickhouse', it: 'Individuare le query lente', en: 'Find slow queries' },
      { slug: 'order-by-primary-key-partizionamento-clickhouse', it: 'Scegliere ORDER BY e chiave primaria', en: 'Choose a sort order and primary key' },
      { slug: 'mergetree-motori-tabelle-clickhouse', it: 'Scegliere il motore MergeTree', en: 'Choose a MergeTree engine' },
      { slug: 'materialized-views-clickhouse-real-time-analytics', it: 'Precalcolare i risultati con le viste materializzate', en: 'Precompute results with materialized views' },
    ],
  },
  {
    it: 'Dati di marketing', en: 'Marketing data',
    posts: [
      { slug: 'clickhouse-marketing-analytics', it: 'Funnel, coorti e sessioni', en: 'Funnels, cohorts and sessions' },
      { slug: 'ga4-clickhouse-sessioni-ricavi', it: 'GA4: sessioni e ricavi senza doppioni', en: 'GA4: sessions and revenue without duplicates' },
      { slug: 'kafka-clickhouse-duplicati-consistenza', it: 'Kafka: quando i numeri non tornano', en: 'Kafka: when numbers don’t match' },
    ],
  },
];

/** Briciole di pane di una pagina del polo (usate da ChLayout e ChHero). */
export function chCrumbs(page: ChPage): Array<{ name: string; path: string }> {
  const hub = chPage(CH_HUB_PATH);
  if (page.path === CH_HUB_PATH) return [{ name: 'Home', path: '/' }, { name: hub.label, path: hub.path }];
  if (page.path === CH_LANDING_PATH) return [{ name: 'Home', path: '/' }, { name: page.label, path: page.path }];
  return [{ name: 'Home', path: '/' }, { name: hub.label, path: hub.path }, { name: page.label, path: page.path }];
}
