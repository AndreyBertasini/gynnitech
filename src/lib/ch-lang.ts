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
    'ClickHouse consulting in Italy with Andrii Dyshkantiuk, ClickHouse Certified Developer: assessment, implementation, migration and tuning. First 15-minute call.',
  h1: 'ClickHouse consulting in Italy: ClickHouse Certified Developer',
  dateModified: '2026-12-15',
  kind: 'landing',
  faq: faqLandingEn,
};

export const chPageFor = (lang: ChLang, path: string): ChPage => {
  if (lang === 'en') {
    if (path === CH_LANDING_EN_PATH) return CH_LANDING_EN;
    throw new Error(`[ch-lang] pagina inglese non registrata: ${path}`);
  }
  return chPage(path);
};

export const chCrumbsFor = (lang: ChLang, page: ChPage) =>
  lang === 'en' ? [{ name: 'Home', path: '/en/' }, { name: page.label, path: page.path }] : chCrumbs(page);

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
    privacy: 'privacy policy (Italian)',
    privacyHref: '/privacy/',
    authorAria: 'Author',
    authorTitle: 'Who writes',
    authorAbout: 'Full profile in',
    authorAboutLabel: 'About me',
    relatedAria: 'More ClickHouse pages',
    relatedTitle: 'Keep going with ClickHouse',
    heroBook: 'Book 15 minutes',
  },
} as const;

export const chRelatedEn: Array<{ path: string; label: string }> = [
  { path: '/clickhouse/', label: 'ClickHouse hub: guides and tools (Italian)' },
  { path: '/clickhouse/implementazione/', label: 'Implementation (Italian)' },
  { path: '/clickhouse/migrazione/', label: 'Migration (Italian)' },
  { path: '/clickhouse/ottimizzazione/', label: 'Tuning (Italian)' },
  { path: '/clickhouse/cloud/', label: 'Cloud or self-hosted (Italian)' },
  { path: '/clickhouse/formazione/', label: 'Training (Italian)' },
  { path: '/clickhouse/health-check/', label: 'Health check (Italian)' },
  { path: '/clickhouse/costi/', label: 'Cost calculator (Italian)' },
  { path: '/clickhouse/benchmark/', label: 'Benchmarks (Italian)' },
  { path: '/clickhouse/faq/', label: 'FAQ (Italian)' },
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
      ['formazione', 'Formazione per il mio team'],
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
      ['formazione', 'Training for my team'],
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
    privacy: 'privacy policy (Italian)',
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
