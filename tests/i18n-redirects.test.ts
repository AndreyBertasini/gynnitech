import { describe, expect, it } from 'vitest';
import { buildCourseRedirects, buildI18nRedirects, orderStaticFirst } from '../scripts/lib/i18n-redirects';
import { italianSignals } from '../scripts/lib/italian-detector';

const it_ = new Set(['sql-per-marketing', 'affinity-index']);
const find = (rules: { from: string; to: string }[], from: string) => rules.find((r) => r.from === from)?.to;

describe('buildI18nRedirects', () => {
  it('manda in 301 sull’italiano gli articoli EN non rivisti, vecchio e nuovo slug', () => {
    const rules = buildI18nRedirects([{ itSlug: 'sql-per-marketing', data: { enSlug: 'sql-for-marketing' } }], [], it_);
    expect(find(rules, '/en/blog/sql-per-marketing/')).toBe('/blog/sql-per-marketing/');
    expect(find(rules, '/en/blog/sql-for-marketing/')).toBe('/blog/sql-per-marketing/');
    expect(find(rules, '/en/blog/')).toBe('/blog/');
  });

  it('per un articolo rivisto reindirizza solo il vecchio slug e non tocca la pagina EN', () => {
    const rules = buildI18nRedirects(
      [{ itSlug: 'sql-per-marketing', data: { enSlug: 'sql-for-marketing', translationReviewed: true } }], [], it_);
    expect(find(rules, '/en/blog/sql-per-marketing/')).toBe('/en/blog/sql-for-marketing/');
    expect(find(rules, '/en/blog/sql-for-marketing/')).toBeUndefined();
    expect(find(rules, '/en/blog/')).toBeUndefined();
  });

  it('reindirizza le pagine statiche EN verso l’italiano', () => {
    const rules = buildI18nRedirects([], ['about', 'glossario', 'blog', 'course'], it_);
    expect(find(rules, '/en/course/*')).toBeUndefined(); // il corso ha regole proprie
    expect(find(rules, '/en/about/')).toBeUndefined(); // ora esiste la pagina inglese vera
    expect(find(rules, '/en/glossario/')).toBe('/glossario/');
    expect(find(rules, '/en/')).toBeUndefined(); // ora esiste la home inglese vera
    expect(find(rules, '/en/blog/')).toBe('/blog/');
  });
});

describe('buildCourseRedirects', () => {
  const tree = {
    itLessons: new Map([
      ['ai-data-workflows', [{ slug: 'analisi-esplorativa-assistita', indexable: true }, { slug: 'non-tradotta', indexable: true }]],
      ['advanced-sql', [{ slug: 'funnel', indexable: true }]],
    ]),
    enLessons: [{ moduleId: 'ai-data-workflows', itSlug: 'analisi-esplorativa-assistita', enSlug: 'assisted-exploratory-analysis' }],
  };
  const rules = buildCourseRedirects(tree);

  it('non mette splat sui moduli con lezioni inglesi e non copre le pagine EN', () => {
    expect(find(rules, '/en/course/ai-data-workflows/*')).toBeUndefined();
    expect(find(rules, '/en/course/ai-data-workflows/')).toBeUndefined();
    expect(rules.some((r) => r.from.startsWith('/en/course/ai-data-workflows/assisted-exploratory-analysis'))).toBe(false);
  });

  it('manda lo slug italiano sotto /en/ alla lezione inglese e le non tradotte all’italiano', () => {
    expect(find(rules, '/en/course/ai-data-workflows/analisi-esplorativa-assistita/')).toBe('/en/course/ai-data-workflows/assisted-exploratory-analysis/');
    expect(find(rules, '/en/course/ai-data-workflows/non-tradotta/')).toBe('/course/ai-data-workflows/non-tradotta/');
  });

  it('gli altri moduli vanno in blocco all’italiano', () => {
    expect(find(rules, '/en/course/advanced-sql/*')).toBe('/course/advanced-sql/:splat');
    expect(find(rules, '/en/course/')).toBe('/en/learning-path/');
  });
});

describe('italianSignals', () => {
  it('riconosce l’italiano e ignora l’inglese tecnico', () => {
    expect(italianSignals('Questo è il modello della pipeline dei dati').strong.length).toBeGreaterThan(2);
    expect(italianSignals('The pipeline writes rows to ClickHouse per batch, not per event').strong).toEqual([]);
  });
});

describe('orderStaticFirst', () => {
  it('mette le regole dinamiche dopo tutte le statiche, senza perdere righe né cambiare l\'ordine relativo', () => {
    const out = orderStaticFirst('/a /x 301\n/c/* /y/:splat 301\n# nota\n/b /z 301\n/p/:id /q 301\n');
    const rules = out.split('\n').filter((l) => l && !l.startsWith('#'));
    expect(rules).toEqual(['/a /x 301', '/b /z 301', '/c/* /y/:splat 301', '/p/:id /q 301']);
    expect(out).toContain('# nota');
  });
});

describe('pagine inglesi vere', () => {
  it('non genera il 301 per /en/about/ (esiste la traduzione) ma lo genera per le altre pagine', () => {
    const rules = buildI18nRedirects([], ['about', 'contact', 'glossario'], new Set());
    expect(rules.some((r) => r.from.startsWith('/en/about'))).toBe(false);
    expect(rules.some((r) => r.from.startsWith('/en/contact'))).toBe(false);
    expect(rules.some((r) => r.from === '/en/glossario')).toBe(true);
  });
});
