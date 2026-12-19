import { describe, expect, test } from 'vitest';
import { getArticleCoverAlt, getArticleCoverPath } from './article-covers';

describe('getArticleCoverAlt', () => {
  test('in italiano per le pagine italiane (default)', () => {
    expect(getArticleCoverAlt('Il funnel lineare')).toBe('Copertina articolo: Il funnel lineare');
  });

  test('in inglese per le pagine /en/', () => {
    expect(getArticleCoverAlt('The linear funnel', 'en')).toBe('Article cover: The linear funnel');
  });
});

describe('getArticleCoverPath', () => {
  test('preferisce l\'immagine del post, altrimenti la copertina per slug', () => {
    expect(getArticleCoverPath('funnel')).toBe('/article-covers/funnel.svg');
    expect(getArticleCoverPath('funnel', '/custom.webp')).toBe('/custom.webp');
  });
});
