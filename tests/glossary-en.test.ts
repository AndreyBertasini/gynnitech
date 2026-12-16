import { describe, expect, it } from 'vitest';
import terms from '../src/data/glossary-en/terms.en.json';
import { bodiesEn } from '../src/data/glossary-en/bodies';
import { glossaryEnTerms } from '../src/lib/glossary-en';
import { baseTerms, wordCount } from '../src/lib/glossary';
import { EN_STATIC_PAGES } from '../src/lib/i18n-rules';
import { italianSignals } from '../scripts/lib/italian-detector';

describe('English glossary', () => {
  it('every term has a body, an existing Italian counterpart and no orphan body', () => {
    const itSlugs = new Set(baseTerms.map((t) => t.slug));
    expect(terms.filter((t) => !bodiesEn[t.slug]).map((t) => t.slug)).toEqual([]);
    expect(Object.keys(bodiesEn).filter((s) => !terms.some((t) => t.slug === s))).toEqual([]);
    expect(terms.filter((t) => !itSlugs.has(t.itSlug)).map((t) => t.slug)).toEqual([]);
    expect(new Set(terms.map((t) => t.slug)).size).toBe(terms.length);
  });

  it('keeps at least 300 words per term and 2 related links', () => {
    for (const t of glossaryEnTerms) {
      const words = wordCount([t.definition, t.body.why, t.body.how, t.body.example, t.body.pitfalls, t.body.formula ?? ''].join(' '));
      expect(words, t.slug).toBeGreaterThanOrEqual(300);
      expect(t.body.related.length, t.slug).toBeGreaterThanOrEqual(2);
    }
  });

  it('is registered with the Italian page for every term and for the index', () => {
    for (const t of terms) {
      expect(EN_STATIC_PAGES.some((p) => p.it === `/glossario/${t.itSlug}/` && p.en === `/en/glossary/${t.slug}/`), t.slug).toBe(true);
    }
    expect(EN_STATIC_PAGES.some((p) => p.it === '/glossario/' && p.en === '/en/glossary/')).toBe(true);
  });

  it('has no Italian text', () => {
    for (const t of glossaryEnTerms) {
      const text = [t.name, t.definition, t.body.why, t.body.how, t.body.example, t.body.pitfalls].join(' ');
      expect(italianSignals(text).strong, t.slug).toEqual([]);
    }
  });
});
