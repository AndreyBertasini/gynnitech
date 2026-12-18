/**
 * Titoli e descrizioni inglesi dei moduli che hanno lezioni tradotte (src/content/corso-en/).
 * Un modulo senza voce qui non ha pagina /en/course/<modulo>/.
 */
export type EnCourseModule = { title: string; description: string; seoTitle: string; seoDescription: string };

export const EN_COURSE_MODULES: Record<string, EnCourseModule> = {
  'ai-data-workflows': {
    title: 'AI-assisted data work',
    description:
      'Use generative AI and AutoML to speed up analysis, pipelines, features and decision memos without losing control, quality or ownership.',
    seoTitle: 'AI-assisted data work | GinnyTech course',
    seoDescription:
      'GinnyTech module on AI for data work: analytical prompting, assisted EDA, SQL, data quality, data engineering, AutoML, leakage, drift, and ClickHouse with AI.',
  },
  'agentic-ai-data-workflows': {
    title: 'Agentic AI for data work',
    description:
      'Design agentic workflows for analytics and data engineering with tools, state, human approvals, guardrails, evals and cost control.',
    seoTitle: 'Agentic AI for data work | GinnyTech course',
    seoDescription:
      'GinnyTech module on agentic AI for data work: tools, memory, handoff, agentic SQL and analysis, multi-agent design, observability, security and cost control.',
  },
  'advanced-sql': {
    title: 'Advanced SQL for analysis',
    description:
      'Use SQL as a language of reasoning, not just extraction, with patterns for window functions, cohorts, funnels, sessions, reporting tables and tests.',
    seoTitle: 'Advanced SQL for analysis | GinnyTech course',
    seoDescription:
      'GinnyTech module on advanced SQL for analysis: execution order, joins, window functions, cohorts, funnels, date spines, pivots, anomalies, tests and a case study.',
  },
  'analytics-engineering': {
    title: 'Analytics engineering with dbt',
    description:
      'Turn raw data into reliable, reusable and governed models with layering, tests, contracts, materializations, release discipline and activation.',
    seoTitle: 'Analytics engineering with dbt | GinnyTech course',
    seoDescription:
      'GinnyTech module on analytics engineering with dbt: staging, marts, tests, contracts, incremental models, Git workflow, deployment, performance and Reverse ETL.',
  },
  'real-time-analytics': {
    title: 'Real-time analytics with ClickHouse',
    description:
      'Turn real-time from a slogan into a robust system with ClickHouse: ingestion, MergeTree, materialized views and dashboards, with preparation for the ClickHouse Certified Developer exam.',
    seoTitle: 'Real-time analytics with ClickHouse | GinnyTech course',
    seoDescription:
      'GinnyTech module on real-time analytics with ClickHouse: streams, MergeTree, ingestion, aggregations, dictionaries, materialized views, CDC, dashboards and alerting.',
  },
  'analisi-prodotto': {
    title: 'Product analytics and growth diagnostics',
    description:
      'The product analyst craft in 23 lessons: North Star, tracking, funnels, activation, retention, engagement, monetization, user research, experiments, causal inference, diagnosis and the interview.',
    seoTitle: 'Product analytics and growth diagnostics | GinnyTech',
    seoDescription:
      'GinnyTech course on product analytics: North Star, tracking plan, funnels, activation, retention, engagement, monetization, A/B tests, causal inference and diagnosis.',
  },
  'analisi-marketing': {
    title: 'Marketing analytics and martech',
    description:
      'Take marketing from reporting to a serious quantitative discipline with incrementality, unit economics and decision reviews.',
    seoTitle: 'Marketing analytics and martech | GinnyTech',
    seoDescription:
      'GinnyTech module on marketing measurement architecture, attribution, incrementality, MMM, unit economics and executive reviews for modern marketing teams.',
  },
  'filosofia-analisi-dati': {
    title: 'Philosophical foundations of data analysis',
    description:
      'From epistemology to causal and critical depth in data work, linking evidence, models, risk and responsibility.',
    seoTitle: 'Philosophical foundations of data analysis | GinnyTech',
    seoDescription:
      'Evidence, explanation, counterfactuals, misspecification, measurement theory, Goodhart, ethics and the critical reading of experiments and dashboards.',
  },
  'marketing-data-science': {
    title: 'Marketing data science and predictive models',
    description:
      'Introduces business-useful models, distinguishing prediction, causation, scenario planning and model risk.',
    seoTitle: 'Marketing data science and predictive models | GinnyTech',
    seoDescription:
      'Forecasting, uplift, churn propensity, bandits, Bayesian updating and model evaluation for more mature marketing decisions.',
  },
  'direzioni-analitica': {
    title: 'Analytics directions: roles and career',
    description:
      'Connects the technical modules to real roles, economic responsibilities and professional specialization choices.',
    seoTitle: 'Analytics directions: roles and career | GinnyTech',
    seoDescription:
      'Analytics roles, function operating models, KPI trees, budgeting, executive storytelling and skill ladders for modern analytics.',
  },
  's3-data-lake': {
    title: 'Data lake and lakehouse on S3',
    description:
      'Moves from buckets with files to a readable, governed data lake compatible with modern lakehouse patterns.',
    seoTitle: 'Data lake and lakehouse on S3 | GinnyTech',
    seoDescription:
      'Object storage, Parquet, schema evolution, modern table formats, governance and cost optimization for professional lakehouses.',
  },
  'matematica-analisi-dati': {
    title: 'Mathematics for data analysis',
    description:
      'Adds the mathematical rigor that makes models, inference, forecasting and applied regression easier to read.',
    seoTitle: 'Mathematics for data analysis | GinnyTech',
    seoDescription:
      'Vectors, matrices, probability, CLT, Bayes, estimation, hypothesis tests and intuitive regression for rigorous analysts.',
  },
  'significativita-statistica': {
    title: 'Statistical significance and A/B testing',
    description:
      'Takes experimentation to a serious level with causal design, power planning, variance reduction and governance.',
    seoTitle: 'Statistical significance and A/B testing | GinnyTech',
    seoDescription:
      'Experimental design, randomization, A/A, power, CUPED, peeking, Bayesian A/B, switchback tests and governance.',
  },
  'kafka-streaming': {
    title: 'Kafka and event streaming',
    description:
      'Teaches the logic of data as a flow, with schema contracts, stream processing and realistic failure handling.',
    seoTitle: 'Kafka and event streaming | GinnyTech',
    seoDescription:
      'Streaming mental model, topics, partitions, Schema Registry, CDC, stream processing and failure handling in Kafka.',
  },
  'gestione-data-driven': {
    title: 'Data-driven management and decision processes',
    description:
      'Brings data into the everyday way of deciding, with cadence, governance, decision memos and alignment across functions.',
    seoTitle: 'Data-driven management and decisions | GinnyTech',
    seoDescription:
      'PDCA, OODA, HADI, decision memos, research ops, operating cadence and experimentation governance for data-driven organizations.',
  },
  'data-collection': {
    title: 'Data collection and tracking systems',
    description:
      'Moves from isolated tags and tools to reliable, governed and observable measurement systems.',
    seoTitle: 'Data collection and tracking systems | GinnyTech',
    seoDescription:
      'Measurement architecture, taxonomy, identity resolution, privacy, data contracts and QA for professional tracking systems.',
  },
  'panoramica': {
    title: 'Overview and study method',
    description:
      'Turns the course from a catalog into a cognitive system, with study method, technical memory and a plan of professional outputs.',
    seoTitle: 'Overview and study method | GinnyTech',
    seoDescription:
      'GinnyTech introductory module on study method, first principles, reproducibility and learning plan for data work.',
  },
  'dashboard-visualizzazione': {
    title: 'Dashboards and data visualization',
    description:
      'Build dashboards that drive decisions, with visual hierarchy, semantic consistency, alerting and operational context.',
    seoTitle: 'Data visualization: dashboards, SQL, stories | GinnyTech',
    seoDescription:
      'Free data visualization course: visual perception, SQL and Python for data, executive dashboards and storytelling, with a complete case study.',
  },
  'data-warehousing': {
    title: 'Data warehouse and analytical modeling',
    description:
      'Learn how to design a scalable analytical system with the correct grain, historization and architectural trade-offs.',
    seoTitle: 'Data warehouse: dimensional modeling, SCD | GinnyTech',
    seoDescription:
      'Design a data warehouse: OLTP vs OLAP, star schema, SCD, snapshots and architecture trade-offs. Free lessons with examples and a case study.',
  },
  'infrastructure-ops': {
    title: 'Data infrastructure and operations',
    description:
      'Bring serious engineering discipline to data workloads, deploys, observability, security and incident response.',
    seoTitle: 'Data infrastructure and operations | GinnyTech',
    seoDescription:
      'IaC, Docker, CI/CD for SQL and dbt, observability, incident response, secrets and cost governance for data systems.',
  },
  'metriche-fondamenti': {
    title: 'Metrics, KPI trees and analytical fundamentals',
    description:
      'Learn to read numbers as systems, with KPI trees, unit economics, correct baselines and causal reading of signals.',
    seoTitle: 'Metrics, KPI trees and analytical fundamentals | GinnyTech',
    seoDescription:
      'North star metric, KPI tree, guardrail metrics, unit economics, baselines and causal reading of KPIs for more rigorous decisions.',
  },
};
