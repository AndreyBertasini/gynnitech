/** Slug delle pagine degli errori: gli stessi in italiano e in inglese. Nessun import: serve anche agli script post-build. */
export const CH_ERRORS_PATH = '/clickhouse/errori/';
export const CH_ERRORS_EN_PATH = '/en/clickhouse/errors/';
export const CH_ERRORS_SOURCE = 'src/lib/clickhouse-errors.ts';

export const CH_ERROR_SLUGS = [
  'too-many-parts',
  'memory-limit-exceeded',
  'too-many-partitions',
  'timeout-exceeded',
  'too-many-simultaneous-queries',
  'not-an-aggregate',
  'unknown-identifier',
  'unknown-table',
  'cannot-parse-text',
  'illegal-type-of-argument',
  'readonly',
  'access-denied',
] as const;

export type ChErrorSlug = (typeof CH_ERROR_SLUGS)[number];

export const chErrorPath = (slug: string) => `${CH_ERRORS_PATH}${slug}/`;
export const chErrorEnPath = (slug: string) => `${CH_ERRORS_EN_PATH}${slug}/`;
