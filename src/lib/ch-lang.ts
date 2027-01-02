/**
 * Versione inglese delle pagine del polo ClickHouse: registro (titoli, FAQ) e testi dell'interfaccia
 * condivisa da ChLayout, ChHero e ChContactForm. Traduzione scritta a mano dell'italiano.
 * Il registro italiano (clickhouse-hub.ts) resta la fonte per sitemap e audit italiani.
 */
import { chCrumbs, chPage, type ChFaq, type ChPage } from './clickhouse-hub';

export type ChLang = 'it' | 'en';

export const CH_LANDING_EN_PATH = '/en/clickhouse-consulting/';

const faqLandingEn: ChFaq[] = [
  {
    q: 'Who is Andrii Dyshkantiuk?',
    a: 'Andrii Dyshkantiuk is an Analytics Engineer, ClickHouse Certified Developer (certified on 7 November 2026) and founder of GinnyTech. He works on event pipelines, analytical data warehouses and real-time analytics with ClickHouse, Kafka and dbt. The certificate is published as a PDF on this site.',
  },
  {
    q: 'What does GinnyTech’s ClickHouse consulting cover?',
    a: 'Four things: assessing whether ClickHouse fits your workload, designing and implementing the schema (MergeTree, ORDER BY, materialized views), migrating data and queries from PostgreSQL or another data warehouse, and tuning a cluster that is already in production. Every engagement starts from a scope written down before work begins.',
  },
  {
    q: 'Do you only work in Italy?',
    a: 'The service is aimed at Italian companies and is delivered remotely, in Italian or English. GinnyTech does not list physical offices open to the public: meetings are video calls.',
  },
  {
    q: 'How much does ClickHouse consulting cost?',
    a: 'It depends on the scope: number of tables, data volume, whether there is a migration, and the timeline. There is no published price list: after a first 15-minute call you receive a written proposal with scope, deliverables and price. The costs page explains what drives infrastructure spend, which is a separate item.',
  },
  {
    q: 'Do you get access to our data?',
    a: 'As a rule, no. The diagnostic analysis uses a read-only user on the system.* tables (metadata, parts, query logs) and does not read rows from your business tables. If real data is needed, it is agreed case by case and in writing, in line with the GDPR.',
  },
  {
    q: 'Can I get only a technical audit, without migrating anything?',
    a: 'Yes. The health check is designed for teams that already run ClickHouse in production and want to know where they lose space, memory or time. The free tool on this site gives a first local diagnosis; the professional audit goes deeper and turns it into an action plan.',
  },
];

export const CH_LANDING_EN: ChPage = {
  path: CH_LANDING_EN_PATH,
  source: 'src/pages/en/clickhouse-consulting.astro',
  label: 'ClickHouse consulting',
  title: 'ClickHouse consulting in Italy | GinnyTech',
  description:
    'ClickHouse consulting in Italy from a ClickHouse Certified Developer: assessment, implementation, migration and tuning. First 15-minute call.',
  h1: 'ClickHouse consulting in Italy: ClickHouse Certified Developer',
  dateModified: '2027-01-02',
  kind: 'landing',
  faq: faqLandingEn,
};

export const CH_HUB_EN_PATH = '/en/clickhouse/';

const faqGeneralEn: ChFaq[] = [
  {
    q: 'When does ClickHouse make sense?',
    a: 'When the workload is analytical: lots of append-only data, queries that aggregate millions or billions of rows over a few columns, and a latency target of seconds or less. It does not make sense as a transactional database with frequent single-row updates.',
  },
  {
    q: 'Does ClickHouse replace PostgreSQL?',
    a: 'Almost never. In sound architectures PostgreSQL stays the transactional system and ClickHouse receives a copy of the events for analysis. Replacing it only makes sense if the workload was already almost entirely analytical.',
  },
  {
    q: 'ClickHouse Cloud or self-hosted?',
    a: 'Managed reduces operational work (upgrades, backups, scaling); self-hosted gives more control over hardware, network and steady-state cost but needs in-house skills. The choice depends on volumes, data-residency constraints and the team you have, not on a general rule.',
  },
  {
    q: 'How long does a migration from PostgreSQL take?',
    a: 'It depends on the number of tables, the quality of the data and how many queries need rewriting. A feasibility trial on a narrow use case is measured in weeks; a full migration with dual writes and result comparison takes longer. A serious estimate only comes after reviewing the schema.',
  },
  {
    q: 'Can I check your skills before hiring you?',
    a: 'Yes: the ClickHouse Certified Developer certificate is public, the technical articles contain runnable SQL, and the GinnyTech course is free to read. The free tools (health check, cost calculator, benchmark) show method and limits.',
  },
];

const day = '2026-12-15';
const enPage = (
  path: string,
  source: string,
  label: string,
  title: string,
  description: string,
  h1: string,
  kind: ChPage['kind'],
  faq?: ChFaq[],
): ChPage => ({ path, source, label, title, description, h1, dateModified: path === CH_HUB_EN_PATH || path === '/en/clickhouse/cost-calculator/' ? '2027-01-02' : kind === 'tool' ? '2026-12-17' : day, kind, ...(faq ? { faq } : {}) });

/** Pagine inglesi del polo ClickHouse (oltre alla landing). */
export const CH_EN_PAGES: ChPage[] = [
  CH_LANDING_EN,
  enPage(
    CH_HUB_EN_PATH,
    'src/pages/en/clickhouse/index.astro',
    'ClickHouse',
    'ClickHouse Data Engineering for companies | GinnyTech',
    'I design and build real-time analytics systems on ClickHouse: ingestion, data model, migration from PostgreSQL and tuning. Free tools to check your cluster.',
    'ClickHouse Data Engineering',
    'hub',
  ),
  enPage(
    '/en/clickhouse/implementation/',
    'src/pages/en/clickhouse/implementation.astro',
    'Implementation',
    'ClickHouse implementation in your company | GinnyTech',
    'How to implement ClickHouse in a company: choosing the use case, MergeTree data model, ingestion, security and observability. A three-phase path with exit criteria.',
    'ClickHouse implementation in your company',
    'service',
  ),
  enPage(
    '/en/clickhouse/migration/',
    'src/pages/en/clickhouse/migration.astro',
    'Migration',
    'Migrating to ClickHouse from PostgreSQL | GinnyTech',
    'Migrating to ClickHouse from PostgreSQL or another data warehouse: dual writes, reconciliation of results, cutover and rollback. Method and deliverables.',
    'Migrating to ClickHouse from PostgreSQL and other data warehouses',
    'service',
  ),
  enPage(
    '/en/clickhouse/tuning/',
    'src/pages/en/clickhouse/tuning.astro',
    'Tuning',
    'ClickHouse performance tuning | GinnyTech',
    'ClickHouse performance tuning: ORDER BY, partitions, data types, slow queries and merges. We start from rows_read and system.parts, not from impressions.',
    'ClickHouse performance tuning',
    'service',
  ),
  enPage(
    '/en/clickhouse/cloud/',
    'src/pages/en/clickhouse/cloud.astro',
    'ClickHouse Cloud',
    'ClickHouse Cloud or self-hosted: how to choose',
    'ClickHouse Cloud or self-hosted? Selection criteria based on workload, team, data-residency constraints and cost, with a checklist to compare the two options.',
    'ClickHouse Cloud or self-hosted: selection criteria',
    'service',
  ),
  enPage(
    '/en/clickhouse/health-check/',
    'src/pages/en/clickhouse/health-check.astro',
    'Health check',
    'Free ClickHouse health check | GinnyTech',
    'Read-only SQL scripts and in-browser analysis to diagnose a ClickHouse cluster: parts, merges, compression, slow queries. No data leaves your computer.',
    'ClickHouse health check',
    'tool',
  ),
  enPage(
    '/en/clickhouse/cost-calculator/',
    'src/pages/en/clickhouse/cost-calculator.astro',
    'Costs',
    'ClickHouse cost calculator for cloud and self-hosted setups',
    'ClickHouse cost calculator with explicit assumptions and uncertainty ranges: volume, compression, replicas, storage and compute, Cloud and self-hosted scenarios.',
    'ClickHouse cost calculator',
    'tool',
  ),
  enPage(
    '/en/clickhouse/benchmark/',
    'src/pages/en/clickhouse/benchmark.astro',
    'Benchmark',
    'Reproducible ClickHouse benchmarks | GinnyTech',
    'Reproducible ClickHouse benchmarks: synthetic data, declared SQL, version and hardware, measured results. What the ordering proves and what it does not.',
    'ClickHouse benchmark',
    'tool',
  ),
  {
    path: '/en/clickhouse/projects/',
    source: 'src/components/clickhouse/ProjectsPage.astro',
    label: 'Demo projects',
    title: 'ClickHouse demo projects with measurements | GinnyTech',
    description:
      'Three ClickHouse projects end to end: a slow PostgreSQL report, Kafka events that do not add up, GA4 data. Public code, measurements and limits.',
    h1: 'Demo projects, with code and measurements',
    dateModified: '2027-01-02',
    kind: 'proof',
  },
  {
    path: '/en/clickhouse/audit-example/',
    source: 'src/components/clickhouse/AuditExamplePage.astro',
    label: 'Audit example',
    title: 'ClickHouse audit example: issues, evidence, plan',
    description:
      'A complete ClickHouse audit on a test database: six issues with evidence, the order of work, times before and after. So you know what you get.',
    h1: 'ClickHouse audit example',
    dateModified: '2027-01-02',
    kind: 'proof',
  },
  {
    path: '/en/clickhouse/errors/',
    source: 'src/lib/clickhouse-errors.ts',
    label: 'ClickHouse errors',
    title: 'ClickHouse errors: causes and fixes | GinnyTech',
    description:
      'Too many parts, Memory limit exceeded, NOT_AN_AGGREGATE and nine more ClickHouse errors: message, cause and fix, each run on a real server.',
    h1: 'ClickHouse errors: causes and fixes',
    dateModified: '2027-01-02',
    kind: 'proof',
  },
  enPage(
    '/en/clickhouse/faq/',
    'src/pages/en/clickhouse/faq.astro',
    'FAQ',
    'ClickHouse FAQ: costs, migration, Cloud | GinnyTech',
    'Straight answers to the most frequent ClickHouse questions: when to use it, how it compares with PostgreSQL, Cloud or self-hosted, migration, costs and consulting.',
    'ClickHouse: frequently asked questions',
    'faq',
    faqGeneralEn,
  ),
];

/** Coppie pagina italiana -> pagina inglese (solo le pagine realmente tradotte). */
export const CH_EN_PAIRS: Array<{ it: string; en: string }> = [
  { it: '/consulenza/clickhouse/', en: CH_LANDING_EN_PATH },
  { it: '/clickhouse/', en: CH_HUB_EN_PATH },
  { it: '/clickhouse/implementazione/', en: '/en/clickhouse/implementation/' },
  { it: '/clickhouse/migrazione/', en: '/en/clickhouse/migration/' },
  { it: '/clickhouse/ottimizzazione/', en: '/en/clickhouse/tuning/' },
  { it: '/clickhouse/cloud/', en: '/en/clickhouse/cloud/' },
  { it: '/clickhouse/health-check/', en: '/en/clickhouse/health-check/' },
  { it: '/clickhouse/costi/', en: '/en/clickhouse/cost-calculator/' },
  { it: '/clickhouse/benchmark/', en: '/en/clickhouse/benchmark/' },
  { it: '/clickhouse/progetti/', en: '/en/clickhouse/projects/' },
  { it: '/clickhouse/esempio-audit/', en: '/en/clickhouse/audit-example/' },
  { it: '/clickhouse/errori/', en: '/en/clickhouse/errors/' },
  { it: '/clickhouse/faq/', en: '/en/clickhouse/faq/' },
];

/** Coppia hreflang di una pagina (it o en), se esiste la traduzione. */
export const chAlternatesFor = (path: string): { it: string; en: string } | undefined =>
  CH_EN_PAIRS.find((p) => p.it === path || p.en === path);

export const chPageFor = (lang: ChLang, path: string): ChPage => {
  if (lang === 'en') {
    const page = CH_EN_PAGES.find((p) => p.path === path);
    if (page) return page;
    throw new Error(`[ch-lang] pagina inglese non registrata: ${path}`);
  }
  return chPage(path);
};

export const chCrumbsFor = (lang: ChLang, page: ChPage) => {
  if (lang === 'it') return chCrumbs(page);
  const hub = CH_EN_PAGES.find((p) => p.path === CH_HUB_EN_PATH)!;
  if (page.path === CH_HUB_EN_PATH || page.path === CH_LANDING_EN_PATH) return [{ name: 'Home', path: '/en/' }, { name: page.label, path: page.path }];
  return [{ name: 'Home', path: '/en/' }, { name: hub.label, path: hub.path }, { name: page.label, path: page.path }];
};

export const chUi = {
  it: {
    htmlLang: 'it-IT',
    dateLocale: 'it-IT',
    breadcrumbAria: 'Breadcrumb',
    metaBy: 'Di',
    metaRole: 'ClickHouse Certified Developer · aggiornato il',
    authorHref: '/about/',
    faqTitle: 'Domande frequenti',
    faqKicker: 'Domande frequenti',
    faqBareTitle: 'Risposte dirette',
    ctaTitle: 'Parliamone: 15 minuti, senza impegno',
    ctaText:
      'Raccontami il carico di lavoro e il punto in cui ti sei fermato. Ti dico onestamente se ClickHouse serve, cosa servirebbe e se ha senso lavorare insieme. Se non è il tuo caso, ti indico la strada più semplice.',
    ctaBook: 'Prenota una consulenza ClickHouse',
    ctaMailSubject: 'Richiesta consulenza ClickHouse',
    ctaMail: (email: string) => `Scrivi a ${email}`,
    ctaSmallBefore: 'Le richieste arrivano via email o sul calendario di prenotazione TidyCal: il sito non raccoglie dati in moduli. Vedi',
    privacy: 'privacy',
    privacyHref: '/privacy/',
    authorAria: 'Autore',
    authorTitle: 'Chi scrive',
    authorAbout: 'Scheda completa in',
    authorAboutLabel: 'Chi sono',
    relatedAria: 'Altre pagine ClickHouse',
    relatedTitle: 'Continua con ClickHouse',
    heroBook: 'Prenota 15 minuti',
  },
  en: {
    htmlLang: 'en-US',
    dateLocale: 'en-GB',
    breadcrumbAria: 'Breadcrumb',
    metaBy: 'By',
    metaRole: 'ClickHouse Certified Developer · updated on',
    authorHref: '/en/about/',
    faqTitle: 'Frequently asked questions',
    faqKicker: 'Frequently asked questions',
    faqBareTitle: 'Straight answers',
    ctaTitle: "Let's talk: 15 minutes, no strings attached",
    ctaText:
      "Tell me about the workload and where you got stuck. I'll tell you honestly whether ClickHouse is needed, what it would take, and whether working together makes sense. If it isn't for you, I'll point you to the simplest route.",
    ctaBook: 'Book a ClickHouse consultation',
    ctaMailSubject: 'ClickHouse consulting request',
    ctaMail: (email: string) => `Write to ${email}`,
    ctaSmallBefore: 'Requests arrive by email or through the TidyCal booking calendar: the site does not collect data in forms. See the',
    privacy: 'privacy policy',
    privacyHref: '/en/privacy/',
    authorAria: 'Author',
    authorTitle: 'Who writes',
    authorAbout: 'Full profile in',
    authorAboutLabel: 'About me',
    relatedAria: 'More ClickHouse pages',
    relatedTitle: 'Keep going with ClickHouse',
    heroBook: 'Book 15 minutes',
  },
} as const;

/** Link «Continua con ClickHouse» della versione inglese: pagine e strumenti tradotti. */
export const chRelatedEn: Array<{ path: string; label: string }> = [
  { path: CH_LANDING_EN_PATH, label: 'ClickHouse consulting' },
  { path: CH_HUB_EN_PATH, label: 'ClickHouse hub: guides and tools' },
  { path: '/en/clickhouse/implementation/', label: 'Implementation' },
  { path: '/en/clickhouse/migration/', label: 'Migration' },
  { path: '/en/clickhouse/tuning/', label: 'Tuning' },
  { path: '/en/clickhouse/cloud/', label: 'ClickHouse Cloud' },
  { path: '/en/clickhouse/health-check/', label: 'Health check' },
  { path: '/en/clickhouse/cost-calculator/', label: 'Cost calculator' },
  { path: '/en/clickhouse/benchmark/', label: 'Benchmarks' },
  { path: '/en/clickhouse/projects/', label: 'Demo projects' },
  { path: '/en/clickhouse/audit-example/', label: 'Audit example' },
  { path: '/en/clickhouse/faq/', label: 'FAQ' },
];

export const chForm = {
  it: {
    fields: {
      req: 'Di cosa hai bisogno',
      host: 'Dove gira (o girerà) ClickHouse',
      vol: 'Volume dei dati (compresso)',
      note: 'Contesto in poche righe (nessun dato personale o riservato)',
    },
    requests: [
      ['valutazione', 'Valutare se ClickHouse è adatto al mio caso'],
      ['implementazione', 'Implementare ClickHouse (nuovo progetto)'],
      ['migrazione', 'Migrare da PostgreSQL o da un altro data warehouse'],
      ['ottimizzazione', 'Ottimizzare un cluster già in produzione'],
      ['poc', "Proof of Concept su un caso d'uso"],
    ],
    hostings: [
      ['non-so', 'Non ancora deciso'],
      ['cloud', 'ClickHouse Cloud'],
      ['self-hosted', 'Self-hosted'],
      ['altro', 'Altro servizio gestito'],
    ],
    volumes: [
      ['non-so', 'Non lo so ancora'],
      ['<100gb', 'Meno di 100 GB'],
      ['100gb-1tb', '100 GB – 1 TB'],
      ['1-10tb', '1 – 10 TB'],
      ['>10tb', 'Oltre 10 TB'],
    ],
    submit: 'Prepara la richiesta via email',
    smallBefore: 'Il pulsante apre il tuo client email con il testo già compilato: nessun dato viene inviato a server terzi da questa pagina. Se preferisci,',
    smallBook: 'prenota direttamente 15 minuti',
    smallAfter: 'Trattamento dei dati:',
    privacy: 'privacy',
    mail: {
      subject: 'Richiesta consulenza ClickHouse',
      greeting: 'Ciao Andrii,',
      request: 'Richiesta',
      hosting: 'Hosting',
      volume: 'Volume dati',
      context: 'Contesto:',
      toComplete: '(da completare)',
      signature: 'Nome, azienda e ruolo:',
    },
  },
  en: {
    fields: {
      req: 'What do you need',
      host: 'Where ClickHouse runs (or will run)',
      vol: 'Data volume (compressed)',
      note: 'Context in a few lines (no personal or confidential data)',
    },
    requests: [
      ['valutazione', 'Assess whether ClickHouse fits my case'],
      ['implementazione', 'Implement ClickHouse (new project)'],
      ['migrazione', 'Migrate from PostgreSQL or another data warehouse'],
      ['ottimizzazione', 'Tune a cluster already in production'],
      ['poc', 'Proof of Concept on a use case'],
    ],
    hostings: [
      ['non-so', 'Not decided yet'],
      ['cloud', 'ClickHouse Cloud'],
      ['self-hosted', 'Self-hosted'],
      ['altro', 'Another managed service'],
    ],
    volumes: [
      ['non-so', "I don't know yet"],
      ['<100gb', 'Less than 100 GB'],
      ['100gb-1tb', '100 GB – 1 TB'],
      ['1-10tb', '1 – 10 TB'],
      ['>10tb', 'Over 10 TB'],
    ],
    submit: 'Prepare the request by email',
    smallBefore: 'The button opens your email client with the text already filled in: this page sends no data to third-party servers. If you prefer,',
    smallBook: 'book 15 minutes directly',
    smallAfter: 'Data processing:',
    privacy: 'privacy policy',
    mail: {
      subject: 'ClickHouse consulting request',
      greeting: 'Hi Andrii,',
      request: 'Request',
      hosting: 'Hosting',
      volume: 'Data volume',
      context: 'Context:',
      toComplete: '(to be completed)',
      signature: 'Name, company and role:',
    },
  },
} as const;
