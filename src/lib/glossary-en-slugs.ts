/**
 * English glossary slugs with their Italian counterpart (no astro:* imports, so the i18n
 * registry and the build scripts can read it). The page list is derived from the JSON file.
 */
import terms from '../data/glossary-en/terms.en.json';

export type GlossaryEnPair = { slug: string; itSlug: string };

export const GLOSSARY_EN_PAIRS: ReadonlyArray<GlossaryEnPair> = terms.map((t) => ({ slug: t.slug, itSlug: t.itSlug }));

export const glossaryEnPath = (slug: string) => `/en/glossary/${slug}/`;
export const glossaryItPath = (itSlug: string) => `/glossario/${itSlug}/`;
export const GLOSSARY_EN_INDEX = '/en/glossary/';
export const GLOSSARY_IT_INDEX = '/glossario/';

export const glossaryEnPathForIt = (itSlug: string) => {
  const pair = GLOSSARY_EN_PAIRS.find((p) => p.itSlug === itSlug);
  return pair ? glossaryEnPath(pair.slug) : undefined;
};
