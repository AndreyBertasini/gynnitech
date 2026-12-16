import terms from '../data/glossary-en/terms.en.json';
import { bodiesEn } from '../data/glossary-en/bodies';
import type { TermBody } from './glossary';
import { SITE } from './glossary-constants';
import { glossaryEnPath } from './glossary-en-slugs';

export type GlossaryEnTerm = {
  slug: string;
  itSlug: string;
  name: string;
  short: string;
  definition: string;
  body: TermBody;
};

export const glossaryEnTerms: GlossaryEnTerm[] = terms
  .filter((t) => Boolean(bodiesEn[t.slug]))
  .map((t) => ({ ...t, body: bodiesEn[t.slug] }))
  .sort((a, b) => a.short.localeCompare(b.short, 'en', { sensitivity: 'base' }));

export const termEnUrl = (slug: string) => `${SITE}${glossaryEnPath(slug)}`;
export const termEnTitle = (t: { short: string }) => `${t.short}: definition and examples | GinnyTech`;
