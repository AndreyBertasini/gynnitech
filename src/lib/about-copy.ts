/**
 * Testi della pagina "Chi sono" in italiano e in inglese (stessa struttura, stessi dati).
 * L'inglese è una traduzione scritta a mano del testo italiano: non aggiunge né toglie affermazioni.
 * Ogni stringa con <em> è HTML statico scritto qui, mai input utente (usata con set:html).
 */
export type AboutCopy = {
  title: string;
  description: string;
  portraitAlt: string;
  eyebrow: string;
  h1: string;
  lead: string;
  ctaProject: string;
  ctaConsulting: string;
  portraitCaption: string;
  specsLabel: string;
  specs: { label: string; value: string; note: string }[];
  disciplinesTitle: string;
  disciplinesIntro: string;
  disciplines: { href: string; title: string; claim: string; text: string; tags: string }[];
  archLabel: string;
  archTitle: string;
  flow: { step: string; name: string; text: string; hl?: boolean }[];
  certLabel: string;
  certTitle: string;
  chIssuer: string;
  chDate: string;
  chName: string;
  chText: string;
  cfIssuer: string;
  cfDate: string;
  cfName: string;
  viewCertificate: string;
  otherCerts: { issuer: string; name: string; date: string }[];
  allCerts: string;
  principlesLabel: string;
  principles: { title: string; text: string }[];
  collabAriaLabel: string;
  collabBizLabel: string;
  collabBizTitle: string;
  collabBizText: string;
  collabBizCta: string;
  collabStudyLabel: string;
  collabStudyTitle: string;
  collabStudyText: string;
  collabStudyCta: string;
  ctaTitle: string;
  ctaButton: string;
  italianNote?: string;
};

const it: AboutCopy = {
  title: 'Andrii Dyshkantiuk · Analytics Engineer e Real-time Analytics | GinnyTech',
  description:
    'Andrii Dyshkantiuk, Analytics Engineer certificato ClickHouse e Confluent: data analytics, analytics engineering e real-time analytics con Kafka, ClickHouse e dbt.',
  portraitAlt: 'Ritratto di Andrii Dyshkantiuk',
  eyebrow: 'Andrii Dyshkantiuk · Analytics Engineer',
  h1: 'Dati in tempo reale. <em>Decisioni</em> senza attesa.',
  lead: 'Progetto sistemi di data analytics, analytics engineering e real-time analytics per team che non possono aspettare il report di domani. Certificato ClickHouse e Confluent.',
  ctaProject: 'Parliamo del tuo progetto',
  ctaConsulting: 'Consulenza ClickHouse',
  portraitCaption: 'ClickHouse · Confluent certified',
  specsLabel: 'In sintesi',
  specs: [
    { label: 'Esperienza', value: '15+ anni', note: 'tra dati, marketing e prodotto' },
    { label: 'Certificazione', value: 'ClickHouse · Confluent', note: 'Certified Developer · Data Streaming Engineer' },
    { label: 'Specializzazione', value: 'Real-time', note: 'streaming, OLAP, aggregazioni continue' },
    { label: 'Stack', value: 'Kafka · dbt', note: 'ClickHouse, SQL, Python, S3 / Iceberg' },
  ],
  disciplinesTitle: 'Tre discipline, <em>un solo sistema.</em>',
  disciplinesIntro: 'Analisi, ingegneria e tempo reale non sono reparti separati: sono lo stesso dato in tre momenti.',
  disciplines: [
    {
      href: '/course/significativita-statistica/',
      title: 'Data Analytics',
      claim: 'Domande giuste, metriche difendibili.',
      text: 'KPI tree, sperimentazione, attribuzione e inferenza causale. Numeri che reggono davanti a un board.',
      tags: 'A/B test · MMM · coorti →',
    },
    {
      href: '/course/analytics-engineering/',
      title: 'Analytics Engineering',
      claim: 'Il dato trattato come codice.',
      text: 'Modelli dbt testati, data contract e semantic layer. Ogni metrica ha una definizione, un proprietario, una storia.',
      tags: 'dbt · data contract · CI/CD →',
    },
    {
      href: '/course/real-time-analytics/',
      title: 'Real-time Analytics',
      claim: 'Secondi, non giorni.',
      text: 'Streaming con Kafka, ingestion ad alto throughput e materialized view su ClickHouse. Alert quando succede, non dopo.',
      tags: 'Kafka · ClickHouse · CDC →',
    },
  ],
  archLabel: 'Come costruisco',
  archTitle: "Dall'evento alla decisione.",
  flow: [
    { step: '01 · Sorgenti', name: 'Eventi', text: 'App, web, CRM, CDC dai database operativi' },
    { step: '02 · Stream', name: 'Kafka', text: 'Schemi versionati, garanzie di consegna' },
    { step: '03 · OLAP', name: 'ClickHouse', text: 'MergeTree e materialized view progettate sulle query', hl: true },
    { step: '04 · Modelli', name: 'dbt', text: 'Trasformazioni testate, semantic layer' },
    { step: '05 · Azione', name: 'Decisione', text: 'Dashboard, alert, reverse ETL verso i team' },
  ],
  certLabel: 'Certificazioni',
  certTitle: 'Verificate dai vendor <em>dello stack che uso.</em>',
  chIssuer: 'ClickHouse, Inc.',
  chDate: 'Nov 2026',
  chName: 'ClickHouse Certified Developer',
  chText: 'Esame pratico ufficiale: modellazione MergeTree, performance delle query, ingestion ad alto throughput, OLAP in tempo reale.',
  cfIssuer: 'Confluent, an IBM Company',
  cfDate: 'Gen 2026',
  cfName: 'Data Streaming Engineer',
  viewCertificate: 'Verifica ↗',
  otherCerts: [
    { issuer: 'Databricks', name: 'Azure Databricks Platform Architect', date: '2025 · valida fino 2027' },
    { issuer: 'Anthropic', name: 'Building with the Claude API', date: '2026' },
    { issuer: 'HackerRank', name: 'SQL Advanced', date: '2025' },
    { issuer: 'ClickHouse', name: 'ClickHouse Developer Course', date: '2025' },
    { issuer: 'Uplimit', name: 'Data Storytelling', date: '2025' },
  ],
  allCerts: 'Tutte le certificazioni su LinkedIn ↗',
  principlesLabel: 'Principi',
  principles: [
    { title: 'La latenza è una scelta di business.', text: 'Real-time dove cambia una decisione, batch dove basta. Il costo segue il valore.' },
    { title: 'Ogni numero è riproducibile.', text: 'Versionato, testato, documentato. Se una metrica cambia, si sa dove e perché.' },
    { title: 'Prima la domanda, poi lo stack.', text: 'Gli strumenti cambiano. Un modello dati costruito attorno alle decisioni resta.' },
  ],
  collabAriaLabel: 'Come collaborare',
  collabBizLabel: 'Per aziende e team',
  collabBizTitle: 'Architettura, audit, pipeline real-time.',
  collabBizText: 'Disegno o rimetto in ordine lo stack analytics, porto i dati in tempo reale e formo il team perché lo sappia gestire.',
  collabBizCta: 'Richiedi una call →',
  collabStudyLabel: 'Per chi studia',
  collabStudyTitle: 'Il corso, aperto e gratuito.',
  collabStudyText: "Lo stesso metodo che uso sui progetti, dal tracking all'agentic AI. Codice pubblico su GitHub.",
  collabStudyCta: 'Inizia il percorso →',
  ctaTitle: 'I tuoi dati arrivano prima <em>delle tue decisioni?</em>',
  ctaButton: 'Parliamone →',
};

const en: AboutCopy = {
  title: 'Andrii Dyshkantiuk · Analytics Engineer & Real-time Analytics | GinnyTech',
  description:
    'Andrii Dyshkantiuk, ClickHouse and Confluent certified Analytics Engineer: data analytics, analytics engineering and real-time analytics with Kafka, ClickHouse and dbt.',
  portraitAlt: 'Portrait of Andrii Dyshkantiuk',
  eyebrow: 'Andrii Dyshkantiuk · Analytics Engineer',
  h1: 'Real-time data. <em>Decisions</em> without the wait.',
  lead: "I design data analytics, analytics engineering and real-time analytics systems for teams that can't wait for tomorrow's report. ClickHouse and Confluent certified.",
  ctaProject: "Let's talk about your project",
  ctaConsulting: 'ClickHouse consulting (Italian)',
  portraitCaption: 'ClickHouse · Confluent certified',
  specsLabel: 'At a glance',
  specs: [
    { label: 'Experience', value: '15+ years', note: 'across data, marketing and product' },
    { label: 'Certifications', value: 'ClickHouse · Confluent', note: 'Certified Developer · Data Streaming Engineer' },
    { label: 'Specialisation', value: 'Real-time', note: 'streaming, OLAP, continuous aggregations' },
    { label: 'Stack', value: 'Kafka · dbt', note: 'ClickHouse, SQL, Python, S3 / Iceberg' },
  ],
  disciplinesTitle: 'Three disciplines, <em>one system.</em>',
  disciplinesIntro: 'Analysis, engineering and real time are not separate departments: they are the same data at three moments.',
  disciplines: [
    {
      href: '/course/significativita-statistica/',
      title: 'Data Analytics',
      claim: 'The right questions, defensible metrics.',
      text: 'KPI trees, experimentation, attribution and causal inference. Numbers that hold up in front of a board.',
      tags: 'A/B tests · MMM · cohorts (course in Italian) →',
    },
    {
      href: '/course/analytics-engineering/',
      title: 'Analytics Engineering',
      claim: 'Data treated as code.',
      text: 'Tested dbt models, data contracts and a semantic layer. Every metric has a definition, an owner, a history.',
      tags: 'dbt · data contracts · CI/CD (course in Italian) →',
    },
    {
      href: '/course/real-time-analytics/',
      title: 'Real-time Analytics',
      claim: 'Seconds, not days.',
      text: 'Streaming with Kafka, high-throughput ingestion and materialized views on ClickHouse. Alerts when it happens, not after.',
      tags: 'Kafka · ClickHouse · CDC (course in Italian) →',
    },
  ],
  archLabel: 'How I build',
  archTitle: 'From event to decision.',
  flow: [
    { step: '01 · Sources', name: 'Events', text: 'Apps, web, CRM, CDC from operational databases' },
    { step: '02 · Stream', name: 'Kafka', text: 'Versioned schemas, delivery guarantees' },
    { step: '03 · OLAP', name: 'ClickHouse', text: 'MergeTree and materialized views designed around the queries', hl: true },
    { step: '04 · Models', name: 'dbt', text: 'Tested transformations, semantic layer' },
    { step: '05 · Action', name: 'Decision', text: 'Dashboards, alerts, reverse ETL to the teams' },
  ],
  certLabel: 'Certifications',
  certTitle: 'From the vendors <em>of the stack I use.</em>',
  chIssuer: 'ClickHouse, Inc.',
  chDate: 'Nov 2026',
  chName: 'ClickHouse Certified Developer',
  chText: 'Official hands-on exam: MergeTree modelling, query performance, high-throughput ingestion, real-time OLAP.',
  cfIssuer: 'Confluent, an IBM Company',
  cfDate: 'Jan 2026',
  cfName: 'Data Streaming Engineer',
  viewCertificate: 'View certificate ↗',
  otherCerts: [
    { issuer: 'Databricks', name: 'Azure Databricks Platform Architect', date: '2025 · valid until 2027' },
    { issuer: 'Anthropic', name: 'Building with the Claude API', date: '2026' },
    { issuer: 'HackerRank', name: 'SQL Advanced', date: '2025' },
    { issuer: 'ClickHouse', name: 'ClickHouse Developer Course', date: '2025' },
    { issuer: 'Uplimit', name: 'Data Storytelling', date: '2025' },
  ],
  allCerts: 'All certifications on LinkedIn ↗',
  principlesLabel: 'Principles',
  principles: [
    { title: 'Latency is a business choice.', text: 'Real time where it changes a decision, batch where it is enough. Cost follows value.' },
    { title: 'Every number is reproducible.', text: 'Versioned, tested, documented. If a metric changes, you know where and why.' },
    { title: 'The question first, then the stack.', text: 'Tools change. A data model built around decisions stays.' },
  ],
  collabAriaLabel: 'How to work together',
  collabBizLabel: 'For companies and teams',
  collabBizTitle: 'Architecture, audits, real-time pipelines.',
  collabBizText: 'I design or tidy up your analytics stack, bring data to real time and train the team to run it.',
  collabBizCta: 'Book a call (Italian page) →',
  collabStudyLabel: 'For learners',
  collabStudyTitle: 'The course, open and free.',
  collabStudyText: 'The same method I use on projects, from tracking to agentic AI. Public code on GitHub. The course is in Italian.',
  collabStudyCta: 'Start the path →',
  ctaTitle: 'Does your data arrive <em>before your decisions?</em>',
  ctaButton: "Let's talk →",
};

export const aboutCopy: Record<'it' | 'en', AboutCopy> = { it, en };
