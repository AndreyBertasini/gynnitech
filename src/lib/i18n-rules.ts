/**
 * Regole i18n condivise tra le pagine Astro e gli script post-build (nessun import astro:*).
 *
 * Politica: una pagina /en/ esiste solo se è una traduzione rivista da una persona.
 * Oggi l'unico contenuto inglese è la collection `blogEn`; un articolo viene pubblicato
 * quando il frontmatter ha `translationReviewed: true`. Tutto il resto sotto /en/ risponde
 * 301 verso la versione italiana (vedi scripts/write-i18n-redirects.ts).
 */
import { CH_ERRORS_EN_PATH, CH_ERRORS_PATH, CH_ERRORS_SOURCE, CH_ERROR_SLUGS, chErrorEnPath, chErrorPath } from './clickhouse-error-slugs';
import { GLOSSARY_EN_PAIRS, GLOSSARY_EN_INDEX, GLOSSARY_IT_INDEX, glossaryEnPath, glossaryItPath } from './glossary-en-slugs';

export type EnBlogData = { enSlug?: string; translationReviewed?: boolean };

export const stripExtension = (id: string) => id.replace(/\.[^/.]+$/, '');

export const enBlogSlug = (itSlug: string, data: EnBlogData) => data.enSlug ?? itSlug;

export const isEnPublished = (data: EnBlogData) => data.translationReviewed === true;

export const itBlogPath = (itSlug: string) => `/blog/${itSlug}/`;

export const enBlogPath = (itSlug: string, data: EnBlogData) => `/en/blog/${enBlogSlug(itSlug, data)}/`;

export type Alternates = { it: string; en: string };

/**
 * Pagine statiche con una vera traduzione inglese scritta a mano: pagina IT -> pagina EN.
 * Una pagina entra qui solo insieme al suo file in src/pages/en/. Sitemap, selettore lingua e
 * 301 (che non devono coprirla) leggono questa lista.
 */
export const EN_STATIC_PAGES: ReadonlyArray<{ it: string; en: string; source: string }> = [
  { it: '/', en: '/en/', source: 'src/pages/en/index.astro' },
  { it: '/about/', en: '/en/about/', source: 'src/pages/en/about.astro' },
  { it: '/lab/', en: '/en/lab/', source: 'src/pages/en/lab.astro' },
  { it: '/lab/ai-analyst-benchmark/', en: '/en/lab/ai-analyst-benchmark/', source: 'src/pages/en/lab/ai-analyst-benchmark.astro' },
  { it: '/contact/', en: '/en/contact/', source: 'src/pages/en/contact.astro' },
  { it: '/consulenza/clickhouse/', en: '/en/clickhouse-consulting/', source: 'src/pages/en/clickhouse-consulting.astro' },
  { it: '/clickhouse/', en: '/en/clickhouse/', source: 'src/pages/en/clickhouse/index.astro' },
  { it: '/clickhouse/implementazione/', en: '/en/clickhouse/implementation/', source: 'src/pages/en/clickhouse/implementation.astro' },
  { it: '/clickhouse/migrazione/', en: '/en/clickhouse/migration/', source: 'src/pages/en/clickhouse/migration.astro' },
  { it: '/clickhouse/ottimizzazione/', en: '/en/clickhouse/tuning/', source: 'src/pages/en/clickhouse/tuning.astro' },
  { it: '/clickhouse/cloud/', en: '/en/clickhouse/cloud/', source: 'src/pages/en/clickhouse/cloud.astro' },
  { it: '/clickhouse/health-check/', en: '/en/clickhouse/health-check/', source: 'src/pages/en/clickhouse/health-check.astro' },
  { it: '/clickhouse/costi/', en: '/en/clickhouse/cost-calculator/', source: 'src/pages/en/clickhouse/cost-calculator.astro' },
  { it: '/clickhouse/benchmark/', en: '/en/clickhouse/benchmark/', source: 'src/pages/en/clickhouse/benchmark.astro' },
  { it: '/clickhouse/progetti/', en: '/en/clickhouse/projects/', source: 'src/pages/en/clickhouse/projects.astro' },
  { it: '/clickhouse/esempio-audit/', en: '/en/clickhouse/audit-example/', source: 'src/pages/en/clickhouse/audit-example.astro' },
  { it: '/clickhouse/faq/', en: '/en/clickhouse/faq/', source: 'src/pages/en/clickhouse/faq.astro' },
  { it: CH_ERRORS_PATH, en: CH_ERRORS_EN_PATH, source: CH_ERRORS_SOURCE }, // indice e dodici errori
  ...CH_ERROR_SLUGS.map((slug) => ({ it: chErrorPath(slug), en: chErrorEnPath(slug), source: CH_ERRORS_SOURCE })),
  { it: '/privacy/', en: '/en/privacy/', source: 'src/pages/en/privacy.astro' },
  { it: '/cookie-policy/', en: '/en/cookie-policy/', source: 'src/pages/en/cookie-policy.astro' },
  { it: '/gdpr/', en: '/en/gdpr/', source: 'src/pages/en/gdpr.astro' },
  { it: '/course/learning-path/', en: '/en/learning-path/', source: 'src/pages/en/learning-path.astro' },
  { it: '/progress/', en: '/en/progress/', source: 'src/pages/en/progress.astro' },
  { it: '/perche-questo-corso/', en: '/en/why-this-course/', source: 'src/pages/en/why-this-course.astro' },
  // Glossary: only the terms that have an English text (src/data/glossary-en/).
  { it: GLOSSARY_IT_INDEX, en: GLOSSARY_EN_INDEX, source: 'src/pages/en/glossary/index.astro' },
  ...GLOSSARY_EN_PAIRS.map((p) => ({ it: glossaryItPath(p.itSlug), en: glossaryEnPath(p.slug), source: 'src/data/glossary-en/terms.en.json' })),
];

// --- Corso in inglese (collection `corsoEn`, src/content/corso-en/<modulo>/<slug-italiano>.mdx) ---

export type EnLessonData = { enSlug: string; translationReviewed?: boolean };

export const enCourseModulePath = (moduleId: string) => `/en/course/${moduleId}/`;

export const enLessonPath = (moduleId: string, enSlug: string) => `/en/course/${moduleId}/${enSlug}/`;

export const itLessonPath = (lessonId: string) => `/course/${stripExtension(lessonId)}/`;
