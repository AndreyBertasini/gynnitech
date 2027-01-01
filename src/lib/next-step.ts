/**
 * Blocco «passo successivo» in fondo ad articoli e lezioni che parlano davvero di ClickHouse.
 * La scelta è automatica (numero di citazioni nel testo), così un articolo nuovo non resta senza uscita.
 */
export const MIN_MENTIONS = 5;

export const isAboutClickHouse = (body: string | undefined, slug = ''): boolean =>
  slug.includes('clickhouse') || (body?.match(/ClickHouse/g)?.length ?? 0) >= MIN_MENTIONS;

/** Chi sta ancora scegliendo non ha un cluster da controllare: per lui il primo passo è il conto dei costi. */
export const nextStepTool = (slug: string): 'costi' | 'health-check' =>
  /bigquery|snowflake|postgresql|quando-|implementare|ga4|marketing-analytics/.test(slug) ? 'costi' : 'health-check';
